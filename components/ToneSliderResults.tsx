"use client";

import { speakText } from "./speak";
import { useEffect, useState } from "react";

export interface ToneLevel {
  level: number;
  label: string;
  text: string;
  speak_text?: string;
  spoken_text?: string;
  pronunciation?: string;
}

export default function ToneSliderResults({ levels }: { levels: ToneLevel[] }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setSelectedIndex(0);
  }, [levels]);

  if (!levels || !levels.length) return null;

  const maxIndex = levels.length - 1;
  const safeIndex = Math.min(Math.max(selectedIndex, 0), maxIndex);
  const current = levels[safeIndex];

  const ilmuspokeText =
    current.speak_text?.trim() ||
    current.spoken_text?.trim() ||
    current.pronunciation?.trim() ||
    current.text;

  const handleCopy = async () => {
    // Copy only the level currently shown on the slider.
    try {
      await navigator.clipboard.writeText(current.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Copy failed:", err);
    }
  };

  return (
    <div className="space-y-3">
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase text-amber-600">Tone Levels Preview</span>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">
              {safeIndex + 1} / {levels.length}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className={`shrink-0 text-[11px] font-semibold px-2.5 py-1 rounded-full border transition cursor-pointer ${
                copied
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : "bg-white text-slate-600 border-slate-200 hover:border-amber-300 hover:text-amber-800"
              }`}
            >
              {copied ? "✓ Copied!" : "📋 Copy"}
            </button>
          </div>
        </div>

        <input
          type="range"
          min={0}
          max={maxIndex}
          step={1}
          value={safeIndex}
          onChange={(e) => setSelectedIndex(Number(e.target.value))}
          className="w-full accent-amber-500 cursor-pointer"
        />

        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-start justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-slate-500">
              Level {current.level}: {current.label}
            </div>
            <p className="text-sm text-slate-900 mt-0.5">{current.text}</p>
          </div>
          <button
            type="button"
            onClick={() => speakText(ilmuspokeText)}
            className="shrink-0 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 text-xs font-medium hover:bg-amber-50 hover:border-amber-300 transition cursor-pointer"
          >
            🔊 Listen
          </button>
        </div>

        <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-400">
          Apa Cakap • Manglish &amp; Dialect Cultural Decoder
        </div>
      </div>
    </div>
  );
}