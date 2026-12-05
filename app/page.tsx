"use client";

import { useState } from "react";
import DecodeResults, { DecodeData } from "../components/DecodeResults";
import ToneSliderResults, { ToneLevel } from "../components/ToneSliderResults";

type ApiResult = DecodeData | { levels: ToneLevel[] } | null;

const PRESETS: Record<"decode" | "slider", string[]> = {
  decode: [
    "Boss, boleh kawtim sikit tak? Jangan buat dek je.",
    "Nanti I roger balik, tengah jem gila kat Federal.",
  ],
  slider: [
    "Excuse me, could you please lower the price slightly?",
    "I am sorry, I will arrive 15 minutes late to our meeting.",
  ],
};

export default function Home() {
  const [mode, setMode] = useState<"decode" | "slider">("decode");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ApiResult>(null);

  const handleTabSwitch = (newMode: "decode" | "slider") => {
    if (newMode === mode) return;
    setMode(newMode);
    setText("");
    setResult(null);
    setError("");
  };

  const handleAnalyze = async (presetText?: string) => {
    const queryText = (typeof presetText === "string" ? presetText : text).trim();
    if (!queryText) return;

    if (typeof presetText === "string") {
      setText(presetText);
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch("/api/decode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, text: queryText }),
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
      const message =
        err instanceof Error ? err.message : "Something went wrong while connecting to ILMU.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 px-4 py-8">
      <div className="max-w-lg mx-auto space-y-6">
        {/* Header */}
        <header className="text-center space-y-1">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider text-amber-700 bg-amber-100 px-3 py-1 rounded-full">
            ILMU Sovereign AI
          </span>
          <h1 className="text-2xl font-bold tracking-tight pt-1">
            Manglish &amp; Dialect Decoder
          </h1>
          <p className="text-sm text-slate-500">
            Decode local subtext or slide between formal BM and full rojak.
          </p>
        </header>

        {/* Two-Tab Switcher */}
        <div className="grid grid-cols-2 bg-slate-200/80 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => handleTabSwitch("decode")}
            className={`py-2.5 text-sm font-semibold rounded-lg transition ${
              mode === "decode"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Decode Slang
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch("slider")}
            className={`py-2.5 text-sm font-semibold rounded-lg transition ${
              mode === "slider"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Tone Slider
          </button>
        </div>

        {/* Input Card */}
        <section className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="user-input" className="text-xs font-semibold text-slate-500 uppercase">
                {mode === "decode" ? "Paste Malaysian Text / Slang" : "Enter Sentence to Localize"}
              </label>
              {text && (
                <button
                  type="button"
                  onClick={() => {
                    setText("");
                    setResult(null);
                    setError("");
                  }}
                  className="text-xs text-slate-400 hover:text-slate-600"
                >
                  Clear
                </button>
              )}
            </div>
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
                mode === "decode"
                  ? "e.g., Boss, boleh kawtim sikit tak? Jangan buat dek je..."
                  : "e.g., Excuse me, could you please lower the price slightly?"
              }
              className="w-full resize-none rounded-xl border border-slate-200 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <div className="text-right text-[11px] text-slate-400">
              {text.length}/800
            </div>
          </div>

          {/* Preset Example Buttons */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-400">Try an example (1-click):</p>
            <div className="flex flex-col gap-2">
              {PRESETS[mode].map((sample, index) => (
                <button
                  key={index}
                  type="button"
                  disabled={loading}
                  onClick={() => handleAnalyze(sample)}
                  className="text-left text-xs bg-slate-50 hover:bg-amber-50 text-slate-700 hover:text-amber-900 border border-slate-200 hover:border-amber-300 px-3 py-2 rounded-xl transition disabled:opacity-50"
                >
                  &ldquo;{sample}&rdquo;
                </button>
              ))}
            </div>
          </div>

          {/* Submit Button + Loading Spinner */}
          <button
            type="button"
            disabled={loading || !text.trim()}
            onClick={() => handleAnalyze()}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:bg-slate-300 text-white font-semibold text-sm transition flex items-center justify-center gap-2 shadow-sm"
          >
            {loading ? (
              <>
                <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Analyzing with ILMU...</span>
              </>
            ) : mode === "decode" ? (
              "Decode Meaning"
            ) : (
              "Generate 4 Tone Levels"
            )}
          </button>
        </section>

        {/* Error Fallback UI */}
        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            <strong>Notice:</strong> {error}
          </div>
        )}

        {/* Results Slot -> Passes Live Data to Part 3 Components */}
        {result && (
          <section>
            {mode === "decode" && "plain_meaning" in result ? (
              <DecodeResults data={result} />
            ) : mode === "slider" && "levels" in result ? (
              <ToneSliderResults levels={result.levels} />
            ) : null}
          </section>
        )}
      </div>
    </main>
  );
}
