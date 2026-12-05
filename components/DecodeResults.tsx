"use client";

import { useState } from "react";
import { speakText } from "./speak";

export interface SlangExample {
  text: string;
  translation?: string;
  speak_text?: string;
}

export interface SlangChip {
  term: string;
  meaning: string;
  origin?: string;
  register?: string;
  speak_text?: string;
  spoken_text?: string;
  pronunciation?: string;
  lang?: string;
  example_sentences?: SlangExample[];
}

export interface DecodeData {
  variety?: string;
  vibe_tag?: string;
  plain_meaning: string;
  subtext: string;
  slang_chips?: SlangChip[];
  suggested_replies?: {
    polite?: string;
    local?: string;
  };
}

export default function DecodeResults({ data }: { data: DecodeData }) {
  if (!data) return null;

  const chips = data.slang_chips ?? [];

  // Read the real term first; the phonetic fields in ILMU output are only
  // used if the real text is missing. lang helps pick the right voice pack.
  const chipSpeech = (chip: SlangChip) => ({
    speak_text: chip.speak_text,
    spoken_text: chip.spoken_text,
    pronunciation: chip.pronunciation,
    text: chip.term,
    lang: chip.lang,
  });

  // Per-sentence copy: only copies that one important sentence.
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCopySentence = async (text: string, index: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch (err) {
      console.error("Copy failed:", err);
    }
  };

  return (
    <div className="space-y-3">
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap gap-2">
          {data.variety && (
            <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full">
              {data.variety}
            </span>
          )}
          {data.vibe_tag && (
            <span className="text-xs font-semibold bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full">
              {data.vibe_tag}
            </span>
          )}
        </div>

        <div>
          <span className="text-xs font-bold uppercase text-amber-600">Plain Meaning</span>
          <p className="text-sm text-slate-800 mt-1">{data.plain_meaning}</p>
        </div>

        <div>
          <span className="text-xs font-bold uppercase text-amber-600">Subtext / Vibe</span>
          <p className="text-sm text-slate-800 mt-1">{data.subtext}</p>
        </div>

        <div>
          <span className="text-xs font-bold uppercase text-amber-600">Slang Wiki</span>
        </div>
        <div className="space-y-2 mt-1.5">
          {chips.map((chip, i) => (
            <div
              key={i}
              className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-slate-800 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold bg-amber-500 text-white px-2.5 py-0.5 rounded-full">
                  {chip.term}
                </span>
                <button
                  type="button"
                  onClick={() => speakText(chipSpeech(chip))}
                  className="shrink-0 px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-slate-800 font-medium hover:bg-amber-100 transition cursor-pointer"
                >
                  🔊 Pronounce
                </button>
              </div>

              <p>
                <strong>Meaning:</strong> {chip.meaning}
              </p>

              {chip.origin && (
                <p>
                  <strong>Origin:</strong> {chip.origin}
                </p>
              )}

              {chip.register && (
                <p>
                  <strong>When to Use:</strong> {chip.register}
                </p>
              )}

              {chip.example_sentences && chip.example_sentences.length > 0 && (
                <div className="space-y-1.5">
                  <strong>Examples:</strong>
                  {chip.example_sentences.map((ex, j) => (
                    <div
                      key={j}
                      className="bg-white/80 p-2 rounded-lg flex items-start justify-between gap-2"
                    >
                      <div>
                        <p className="text-slate-900">{ex.text}</p>
                        {ex.translation && (
                          <p className="text-slate-500 mt-0.5">{ex.translation}</p>
                        )}
                      </div>
                      <div className="shrink-0 flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => speakText(ex.speak_text?.trim() || ex.text)}
                          className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 hover:bg-amber-50 hover:border-amber-300 transition cursor-pointer"
                        >
                          🔊
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopySentence(ex.text, i * 10 + j)}
                          className={`px-2 py-1 rounded-lg border text-[11px] transition cursor-pointer ${
                            copiedIndex === i * 10 + j
                              ? "bg-emerald-600 text-white border-emerald-600"
                              : "bg-white border-slate-200 text-slate-800 hover:bg-amber-50 hover:border-amber-300"
                          }`}
                        >
                          {copiedIndex === i * 10 + j ? "✓" : "📋"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {data.suggested_replies && (
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <span className="text-xs font-bold uppercase text-amber-600">Suggested Replies</span>
            {data.suggested_replies.polite && (
              <div className="bg-slate-50 p-2.5 rounded-xl text-xs text-slate-700 flex items-start justify-between gap-2">
                <p>
                  <strong>Polite:</strong> {data.suggested_replies.polite}
                </p>
                <button
                  type="button"
                  onClick={() => handleCopySentence(data.suggested_replies!.polite!, 90)}
                  className={`shrink-0 px-2 py-1 rounded-lg border text-[11px] transition cursor-pointer ${
                    copiedIndex === 90
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-white border-slate-200 text-slate-800 hover:bg-amber-50 hover:border-amber-300"
                  }`}
                >
                  {copiedIndex === 90 ? "✓" : "📋"}
                </button>
              </div>
            )}
            {data.suggested_replies.local && (
              <div className="bg-slate-50 p-2.5 rounded-xl text-xs text-slate-700 flex items-start justify-between gap-2">
                <p>
                  <strong>Local:</strong> {data.suggested_replies.local}
                </p>
                <button
                  type="button"
                  onClick={() => handleCopySentence(data.suggested_replies!.local!, 91)}
                  className={`shrink-0 px-2 py-1 rounded-lg border text-[11px] transition cursor-pointer ${
                    copiedIndex === 91
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-white border-slate-200 text-slate-800 hover:bg-amber-50 hover:border-amber-300"
                  }`}
                >
                  {copiedIndex === 91 ? "✓" : "📋"}
                </button>
              </div>
            )}
          </div>
        )}

        <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-400">
          Apa Cakap • Manglish &amp; Dialect Cultural Decoder
        </div>
      </div>
    </div>
  );
}