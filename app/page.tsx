"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import DecodeResults, { DecodeData } from "../components/DecodeResults";
import Logo from "../components/Logo";
import ToneSliderResults, { ToneLevel } from "../components/ToneSliderResults";
import { speakText } from "../components/speak";
import {
  formatSavedCount,
  formatSavedDate,
  getLanguageByCode,
  getUiStrings,
  GLOBAL_LANGUAGES,
  GlobalLanguage,
  SavedPhrase,
  UiStrings,
} from "../lib/languages";

type ApiResult = DecodeData | { levels: ToneLevel[] } | null;

type SenderKey = "general" | "boss" | "friend" | "seller" | "dialect";

const SENDER_ITEMS: { key: SenderKey; uiKey: keyof UiStrings; apiLabel: string }[] = [
  { key: "general", uiKey: "senderGeneral", apiLabel: "General" },
  { key: "boss", uiKey: "senderBoss", apiLabel: "Lecturer / Boss" },
  { key: "friend", uiKey: "senderFriend", apiLabel: "Mamak / Friend" },
  { key: "seller", uiKey: "senderSeller", apiLabel: "Carousell / Seller" },
  { key: "dialect", uiKey: "senderDialect", apiLabel: "Regional Dialect" },
];

const DECODE_EXAMPLES = [
  "Boss, boleh kawtim sikit tak? Jangan buat dek je.",
  "Gano gamok demo? Lama tak dengar berita.",
  "Bah, ndak apa bah tu, rilek jak.",
  "Noted with thanks, let's revisit this next week.",
];

const STORAGE_PHRASES_KEY = "apacakap_saved_phrases_v1";
const STORAGE_LANG_KEY = "apacakap_output_lang_v1";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function Home() {
  const [mode, setMode] = useState<"decode" | "slider">("decode");
  const [text, setText] = useState("");
  const [senderKey, setSenderKey] = useState<SenderKey>("general");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ApiResult>(null);

  // Global App + Output Language State
  const [outputLangCode, setOutputLangCode] = useState("en");
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [langSearch, setLangSearch] = useState("");

  // Saved Phrasebook State (Screen 4)
  const [phrasebookOpen, setPhrasebookOpen] = useState(false);
  const [savedPhrases, setSavedPhrases] = useState<SavedPhrase[]>([]);
  const [copiedSavedId, setCopiedSavedId] = useState<string | null>(null);

  // Voice Input State
  const [speechSupported, setSpeechSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakSpeechLang, setSpeakSpeechLang] = useState("en-MY");
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const userStoppedRef = useRef(false);
  const baseTextBeforeSpeechRef = useRef("");
  const abortControllerRef = useRef<AbortController | null>(null);
  const langPopoverRef = useRef<HTMLDivElement>(null);

  const selectedLang = useMemo(() => getLanguageByCode(outputLangCode), [outputLangCode]);
  const ui = useMemo(() => getUiStrings(outputLangCode), [outputLangCode]);

  const quickScenarios = useMemo(
    () => [
      { chip: ui.scenarioLateChip, prompt: ui.scenarioLatePrompt },
      { chip: ui.scenarioDiscountChip, prompt: ui.scenarioDiscountPrompt },
      { chip: ui.scenarioFollowUpChip, prompt: ui.scenarioFollowUpPrompt },
    ],
    [ui]
  );

  const stopListening = () => {
    userStoppedRef.current = true;
    if (recognitionRef.current) {
      const oldRec = recognitionRef.current;
      recognitionRef.current = null;
      oldRec.onresult = null;
      oldRec.onerror = null;
      oldRec.onend = null;
      try {
        oldRec.stop();
      } catch {
        // Ignore stop errors
      }
    }
    setIsListening(false);
  };

  useEffect(() => {
    try {
      const rawPhrases = localStorage.getItem(STORAGE_PHRASES_KEY);
      if (rawPhrases) {
        const parsed = JSON.parse(rawPhrases);
        if (Array.isArray(parsed)) setSavedPhrases(parsed);
      }
      const savedLang = localStorage.getItem(STORAGE_LANG_KEY);
      if (savedLang) {
        setOutputLangCode(savedLang);
        const langObj = getLanguageByCode(savedLang);
        setSpeakSpeechLang(langObj.speechLang);
      }
    } catch {
      // Ignore storage errors
    }

    if (typeof window !== "undefined") {
      const win = window as unknown as {
        SpeechRecognition?: unknown;
        webkitSpeechRecognition?: unknown;
      };
      if (win.SpeechRecognition || win.webkitSpeechRecognition) {
        setSpeechSupported(true);
      }
    }

    return () => {
      stopListening();
      abortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!langMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (langPopoverRef.current && !langPopoverRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
        setLangSearch("");
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [langMenuOpen]);

  const startListeningChain = (langQueue: string[]) => {
    if (typeof window === "undefined" || langQueue.length === 0) return;

    if (recognitionRef.current) {
      const oldRec = recognitionRef.current;
      recognitionRef.current = null;
      oldRec.onresult = null;
      oldRec.onerror = null;
      oldRec.onend = null;
      try {
        oldRec.stop();
      } catch {
        // Ignore stop errors
      }
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    const currentLang = langQueue[0];
    const recognition = new SpeechRec();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = currentLang;

    userStoppedRef.current = false;
    baseTextBeforeSpeechRef.current = text.trim();
    const startedAt = Date.now();
    let gotAnyResult = false;
    let retriedFallback = false;

    const retryNextInQueue = () => {
      if (retriedFallback || userStoppedRef.current || langQueue.length <= 1) return false;
      retriedFallback = true;
      const nextLang = langQueue[1];
      if (mode === "slider") {
        setSpeakSpeechLang(nextLang);
      }
      startListeningChain(langQueue.slice(1));
      return true;
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      gotAnyResult = true;
      let transcriptChunk = "";
      for (let i = 0; i < event.results.length; i++) {
        transcriptChunk += event.results[i][0].transcript;
      }
      const prefix = baseTextBeforeSpeechRef.current;
      const combined = prefix ? `${prefix} ${transcriptChunk.trim()}` : transcriptChunk.trim();
      setText(combined.slice(0, 800));
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (recognitionRef.current !== recognition) return;
      const errCode = event?.error || "";

      if (errCode === "not-allowed" || errCode === "service-not-allowed") {
        recognitionRef.current = null;
        setIsListening(false);
        setError("Microphone access was blocked. Please allow microphone permission in your browser.");
        return;
      }

      if (retryNextInQueue()) return;

      recognitionRef.current = null;
      setIsListening(false);
    };

    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;

      if (!gotAnyResult && Date.now() - startedAt < 450 && retryNextInQueue()) {
        return;
      }

      recognitionRef.current = null;
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    try {
      recognition.start();
    } catch {
      if (!retryNextInQueue()) {
        recognitionRef.current = null;
        setIsListening(false);
      }
    }
  };

  const handleMicToggle = () => {
    if (isListening) {
      stopListening();
    } else {
      setError("");
      if (mode === "decode") {
        startListeningChain(["en-MY", "ms-MY", "en-SG", "en-US"]);
      } else {
        const uniqueChain = Array.from(new Set([speakSpeechLang, "en-MY", "en-US"]));
        startListeningChain(uniqueChain);
      }
    }
  };

  const handleAnalyze = async (presetText?: string, overrideLang?: GlobalLanguage) => {
    const queryText = (typeof presetText === "string" ? presetText : text).trim();
    if (!queryText) return;

    stopListening();
    if (typeof presetText === "string") {
      setText(presetText);
    }

    const activeLang = overrideLang || selectedLang;
    const outputLangParam =
      activeLang.code === "en"
        ? "English"
        : `${activeLang.label} (${activeLang.nativeLabel})`;

    const senderApiLabel =
      SENDER_ITEMS.find((item) => item.key === senderKey)?.apiLabel || "General";

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch("/api/decode", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          text: queryText,
          sender: mode === "decode" ? senderApiLabel : undefined,
          outputLang: outputLangParam,
        }),
      });

      const rawText = await response.text();
      let data: unknown;
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error("Backend API returned an invalid response.");
      }

      if (!response.ok) {
        const errObj = data as { error?: string };
        throw new Error(errObj.error || `Request failed (${response.status})`);
      }

      setResult(data as ApiResult);
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") return;
      const message =
        err instanceof Error ? err.message : "Something went wrong while connecting to ILMU.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectGlobalLanguage = (code: string) => {
    setOutputLangCode(code);
    setLangMenuOpen(false);
    setLangSearch("");
    const langObj = getLanguageByCode(code);
    setSpeakSpeechLang(langObj.speechLang);
    try {
      localStorage.setItem(STORAGE_LANG_KEY, code);
    } catch {
      // Ignore storage errors
    }

    if (!phrasebookOpen && result && text.trim()) {
      handleAnalyze(undefined, langObj);
    }
  };

  const persistPhrases = (next: SavedPhrase[]) => {
    setSavedPhrases(next);
    try {
      localStorage.setItem(STORAGE_PHRASES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const toggleSavePhrase = (variety: string, phrase: string, meaning: string) => {
    const cleanPhrase = phrase.trim();
    if (!cleanPhrase) return;
    const exists = savedPhrases.some(
      (item) => item.phrase.toLowerCase() === cleanPhrase.toLowerCase()
    );
    if (exists) {
      persistPhrases(
        savedPhrases.filter((item) => item.phrase.toLowerCase() !== cleanPhrase.toLowerCase())
      );
    } else {
      const newEntry: SavedPhrase = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        variety: variety || "Malaysian",
        phrase: cleanPhrase,
        meaning: meaning.trim(),
        savedAt: Date.now(),
      };
      persistPhrases([newEntry, ...savedPhrases]);
    }
  };

  const handleTabSwitch = (newMode: "decode" | "slider") => {
    if (newMode === mode) return;
    stopListening();
    abortControllerRef.current?.abort();
    setLoading(false);
    setMode(newMode);
    setText("");
    setResult(null);
    setError("");
  };

  const filteredLanguages = useMemo(() => {
    const q = langSearch.trim().toLowerCase();
    if (!q) return GLOBAL_LANGUAGES;
    return GLOBAL_LANGUAGES.filter(
      (l) =>
        l.label.toLowerCase().includes(q) ||
        l.nativeLabel.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    );
  }, [langSearch]);

  const currentDecodeBookmarked = useMemo(() => {
    if (!text.trim()) return false;
    return savedPhrases.some(
      (item) => item.phrase.toLowerCase() === text.trim().toLowerCase()
    );
  }, [savedPhrases, text]);

  const decodeInputHeader =
    mode === "decode" && result && "plain_meaning" in result && result.variety
      ? `Input · ${result.variety}`
      : ui.pasteLabel;

  return (
    <main className="min-h-screen bg-[#FAF8F5] text-[#1F1A17] px-4 py-6 sm:py-8">
      <div className="max-w-md mx-auto space-y-4">
        {/* Top App Bar with Brand Logo */}
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Logo className="w-8 h-8 shrink-0 shadow-2xs rounded-[10px]" />
            <h1 className="text-xl font-extrabold tracking-tight text-[#1F1A17]">
              ApaCakap
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {/* Global Language Switcher */}
            <div className="relative" ref={langPopoverRef}>
              <button
                type="button"
                onClick={() => {
                  setLangMenuOpen((prev) => {
                    if (prev) setLangSearch("");
                    return !prev;
                  });
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white border border-[#E8E2DA] hover:border-[#8B1E1E] text-xs font-semibold text-[#1F1A17] transition cursor-pointer"
                title="Change output & app language"
              >
                <span>🌐</span>
                <span>{selectedLang.code.split("-")[0].toUpperCase()}</span>
                <span className="text-[10px] text-[#8C827A]">▾</span>
              </button>

              {langMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-[#E8E2DA] shadow-lg p-2.5 z-50 space-y-2">
                  <input
                    type="text"
                    value={langSearch}
                    onChange={(e) => setLangSearch(e.target.value)}
                    placeholder="Search language..."
                    className="w-full px-3 py-1.5 text-xs rounded-xl bg-[#FAF8F5] border border-[#E8E2DA] focus:outline-none focus:border-[#8B1E1E]"
                  />
                  <div className="max-h-56 overflow-y-auto space-y-0.5">
                    {filteredLanguages.map((lang) => {
                      const active = lang.code === outputLangCode;
                      return (
                        <button
                          key={lang.code}
                          type="button"
                          onClick={() => handleSelectGlobalLanguage(lang.code)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between transition cursor-pointer ${
                            active
                              ? "bg-[#8B1E1E] text-white font-semibold"
                              : "hover:bg-[#FAF8F5] text-[#1F1A17]"
                          }`}
                        >
                          <span>{lang.nativeLabel}</span>
                          <span
                            className={`text-[11px] ${
                              active ? "text-white/80" : "text-[#8C827A]"
                            }`}
                          >
                            {lang.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Saved Phrasebook Button */}
            <button
              type="button"
              onClick={() => {
                stopListening();
                setPhrasebookOpen((prev) => !prev);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#E8E2DA] hover:border-[#8B1E1E] text-xs font-semibold text-[#1F1A17] transition cursor-pointer"
            >
              <svg
                className="w-3.5 h-3.5 text-[#6E655F]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
              </svg>
              <span>{ui.saved}</span>
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#8B1E1E] text-white text-[10px] font-bold flex items-center justify-center">
                {savedPhrases.length}
              </span>
            </button>
          </div>
        </header>

        {/* SCREEN 4: SAVED PHRASEBOOK DRAWER */}
        {phrasebookOpen ? (
          <section className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E8E2DA] shadow-2xs space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#1F1A17]">{ui.savedPhrasebook}</h2>
                <p className="text-xs text-[#8C827A]">
                  {formatSavedCount(ui, savedPhrases.length, outputLangCode)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPhrasebookOpen(false)}
                className="px-3 py-1 rounded-full bg-[#FAF8F5] border border-[#E8E2DA] text-xs font-medium text-[#5C534D] hover:border-[#8B1E1E] hover:text-[#8B1E1E] transition cursor-pointer"
              >
                × {ui.close}
              </button>
            </div>

            {savedPhrases.length === 0 ? (
              <div className="p-6 text-center rounded-xl bg-[#FAF8F5] border border-dashed border-[#DFD8CE] text-xs text-[#8C827A]">
                {ui.emptyPhrasebook}
              </div>
            ) : (
              <div className="space-y-3">
                {savedPhrases.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E8E2DA] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold bg-[#EBF3FA] text-[#2B6CB0] px-2.5 py-0.5 rounded-full">
                        {item.variety}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-[#8C827A]">
                          {formatSavedDate(item.savedAt)}
                        </span>
                        <button
                          type="button"
                          title="Delete saved phrase"
                          onClick={() =>
                            persistPhrases(savedPhrases.filter((p) => p.id !== item.id))
                          }
                          className="text-[#8C827A] hover:text-[#8B1E1E] transition cursor-pointer"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>

                    <p className="text-sm font-bold text-[#1F1A17]">
                      &ldquo;{item.phrase}&rdquo;
                    </p>
                    <p className="text-xs text-[#5C534D] leading-relaxed">{item.meaning}</p>

                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(item.phrase);
                          setCopiedSavedId(item.id);
                          setTimeout(() => setCopiedSavedId(null), 2000);
                        }}
                        className={`px-3 py-1 rounded-lg border text-xs font-medium transition cursor-pointer ${
                          copiedSavedId === item.id
                            ? "bg-[#8B1E1E] text-white border-[#8B1E1E]"
                            : "bg-white border-[#E8E2DA] text-[#5C534D] hover:border-[#8B1E1E] hover:text-[#8B1E1E]"
                        }`}
                      >
                        {copiedSavedId === item.id ? `✓ ${ui.copied}` : `📋 ${ui.copy}`}
                      </button>
                      <button
                        type="button"
                        onClick={() => speakText(item.phrase)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-[#E8E2DA] text-xs text-[#5C534D] hover:border-[#8B1E1E] hover:text-[#8B1E1E] transition cursor-pointer"
                      >
                        🔊
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : (
          <>
            {/* Two-Tab Switcher: Decode Local & Speak Local */}
            <div className="grid grid-cols-2 gap-2 bg-[#EFECE6] p-1 rounded-xl">
              <button
                type="button"
                onClick={() => handleTabSwitch("decode")}
                className={`py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  mode === "decode"
                    ? "bg-[#8B1E1E] text-white"
                    : "text-[#5C534D] hover:text-[#1F1A17]"
                }`}
              >
                <span>文A</span>
                <span>{ui.decodeTab}</span>
              </button>
              <button
                type="button"
                onClick={() => handleTabSwitch("slider")}
                className={`py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  mode === "slider"
                    ? "bg-[#8B1E1E] text-white"
                    : "text-[#5C534D] hover:text-[#1F1A17]"
                }`}
              >
                <span>🎚️</span>
                <span>{ui.speakTab}</span>
              </button>
            </div>

            {/* Main Input Card */}
            <section className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E8E2DA] shadow-2xs space-y-4">
              {/* Textarea with Embedded Round Voice Button & Counter */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="user-input"
                    className="text-xs font-semibold text-[#5C534D]"
                  >
                    {mode === "decode" ? decodeInputHeader : ui.yourMsgLabel}
                  </label>
                  {text && (
                    <button
                      type="button"
                      onClick={() => {
                        stopListening();
                        setText("");
                        setResult(null);
                        setError("");
                      }}
                      className="text-xs text-[#8C827A] hover:text-[#8B1E1E] transition cursor-pointer"
                    >
                      × {ui.clear}
                    </button>
                  )}
                </div>

                <div className="relative rounded-xl border border-[#E8E2DA] bg-[#FAF8F5] focus-within:border-[#8B1E1E] focus-within:bg-white transition">
                  <textarea
                    id="user-input"
                    rows={3}
                    maxLength={800}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !loading && text.trim()) {
                        e.preventDefault();
                        handleAnalyze();
                      }
                    }}
                    placeholder={
                      mode === "decode" ? ui.pastePlaceholder : ui.yourMsgPlaceholder
                    }
                    className="w-full resize-none bg-transparent px-3.5 pt-3 pb-11 text-sm text-[#1F1A17] placeholder:text-[#A39A92] focus:outline-none"
                  />

                  {/* Bottom-Left Round Mic & Bottom-Right Counter */}
                  <div className="absolute bottom-2 left-2.5 right-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                      {speechSupported && (
                        <button
                          type="button"
                          onClick={handleMicToggle}
                          title={isListening ? "Stop voice input" : "Voice input"}
                          className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center transition cursor-pointer ${
                            isListening
                              ? "bg-[#8B1E1E] text-white animate-pulse"
                              : "bg-white border border-[#DFD8CE] text-[#6E655F] hover:border-[#8B1E1E] hover:text-[#8B1E1E]"
                          }`}
                        >
                          <svg
                            className="w-3.5 h-3.5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                          >
                            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                            <line x1="12" y1="19" x2="12" y2="23" />
                            <line x1="8" y1="23" x2="16" y2="23" />
                          </svg>
                        </button>
                      )}

                      {/* Speak Local Active Language Pill (only appears while listening on Speak Local) */}
                      {isListening && mode === "slider" && (
                        <div className="flex items-center gap-1 bg-white border border-[#E5C5C5] rounded-full px-2 py-0.5">
                          <span className="text-[10px] font-semibold text-[#8B1E1E]">
                            {ui.listening}
                          </span>
                          <select
                            aria-label="Spoken language"
                            value={speakSpeechLang}
                            onChange={(e) => {
                              setSpeakSpeechLang(e.target.value);
                              startListeningChain([e.target.value, "en-US"]);
                            }}
                            className="text-[10px] font-semibold text-[#1F1A17] bg-transparent focus:outline-none cursor-pointer"
                          >
                            {GLOBAL_LANGUAGES.map((l) => (
                              <option key={l.code} value={l.speechLang}>
                                {l.nativeLabel}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    <span className="shrink-0 text-[11px] text-[#A39A92]">
                      {text.length}/800
                    </span>
                  </div>
                </div>
              </div>

              {/* DECODE LOCAL INITIAL CONTROLS: "Who sent this?" + 4 Examples */}
              {mode === "decode" && !result && (
                <>
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#5C534D]">{ui.whoSentThis}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {SENDER_ITEMS.map((item) => {
                        const active = senderKey === item.key;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => setSenderKey(item.key)}
                            className={`text-xs px-3 py-1.5 rounded-full border transition cursor-pointer ${
                              active
                                ? "bg-[#8B1E1E] text-white border-[#8B1E1E] font-semibold"
                                : "bg-[#FAF8F5] text-[#5C534D] border-[#E8E2DA] hover:border-[#8B1E1E]"
                            }`}
                          >
                            {ui[item.uiKey]}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#5C534D]">{ui.tryExample}</p>
                    <div className="flex flex-col gap-2">
                      {DECODE_EXAMPLES.map((sample, idx) => (
                        <button
                          key={idx}
                          type="button"
                          disabled={loading}
                          onClick={() => handleAnalyze(sample)}
                          className="text-left text-xs bg-[#FAF8F5] hover:bg-[#FDF3F3] text-[#2C2521] border border-[#E8E2DA] hover:border-[#D4A5A5] px-3.5 py-2.5 rounded-xl transition disabled:opacity-50 cursor-pointer"
                        >
                          &ldquo;{sample}&rdquo;
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* SPEAK LOCAL CONTROLS: Quick Scenarios */}
              {mode === "slider" && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#5C534D]">{ui.quickScenarios}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {quickScenarios.map((sc, idx) => {
                      const active = text.trim() === sc.prompt;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={loading}
                          onClick={() => handleAnalyze(sc.prompt)}
                          className={`text-xs px-3 py-1.5 rounded-full border transition disabled:opacity-50 cursor-pointer ${
                            active
                              ? "bg-[#8B1E1E] text-white border-[#8B1E1E] font-semibold"
                              : "bg-[#FAF8F5] text-[#5C534D] border-[#E8E2DA] hover:border-[#8B1E1E]"
                          }`}
                        >
                          {sc.chip}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Submit CTA Button */}
              <button
                type="button"
                disabled={loading || !text.trim()}
                onClick={() => handleAnalyze()}
                className="w-full py-3 rounded-xl bg-[#8B1E1E] hover:bg-[#731717] disabled:bg-[#D6CEC5] text-white font-semibold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>{ui.analyzing}</span>
                  </>
                ) : mode === "decode" ? (
                  <>
                    <span>✦</span>
                    <span>{ui.decodeBtn}</span>
                  </>
                ) : (
                  <>
                    <span>🎚️</span>
                    <span>{ui.generateTonesBtn}</span>
                  </>
                )}
              </button>
            </section>

            {/* Error Alert */}
            {error && (
              <div className="p-3.5 rounded-xl bg-[#FDF3F3] border border-[#E5C5C5] text-[#8B1E1E] text-xs">
                <strong>Notice:</strong> {error}
              </div>
            )}

            {/* Results Area */}
            {result && (
              <section>
                {mode === "decode" && "plain_meaning" in result ? (
                  <DecodeResults
                    data={result}
                    originalText={text}
                    outputLangCode={outputLangCode}
                    ui={ui}
                    isBookmarked={currentDecodeBookmarked}
                    onToggleBookmark={() =>
                      toggleSavePhrase(
                        result.variety || "Malaysian",
                        text,
                        result.plain_meaning
                      )
                    }
                  />
                ) : mode === "slider" && "levels" in result ? (
                  <ToneSliderResults
                    levels={result.levels}
                    ui={ui}
                    isLevelBookmarked={(lvl) =>
                      savedPhrases.some(
                        (item) => item.phrase.toLowerCase() === lvl.text.trim().toLowerCase()
                      )
                    }
                    onToggleBookmarkLevel={(lvl) =>
                      toggleSavePhrase(
                        `Tone • ${lvl.short_label || lvl.label}`,
                        lvl.text,
                        lvl.translation || text
                      )
                    }
                  />
                ) : null}
              </section>
            )}

            {/* Hackathon Footer */}
            <footer className="text-center text-[11px] text-[#9C9289] pt-2 pb-4 leading-relaxed">
              Made with ILMUcode for the ILMUcode: Jom Bina Hackathon • Uses ILMU API
            </footer>
          </>
        )}
      </div>
    </main>
  );
}
