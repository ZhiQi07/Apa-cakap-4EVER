"use client";

import { speakText } from "./speak";
import { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";

export interface ToneLevel {
  level: number;
  label: string;
  text: string;
  speak_text?: string;
  spoken_text?: string;
  pronunciation?: string;
}

export default function ToneSliderResults({ levels }: { levels: ToneLevel[] }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [exporting, setExporting] = useState(false);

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

  const handleExportPng = async () => {
    if (!cardRef.current || exporting) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#ffffff",
      });
      const link = document.createElement("a");
      link.download = `apa-cakap-tone-${current.level}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Export failed:", err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-3">
      <div
        ref={cardRef}
        className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase text-amber-600">Tone Levels Preview</span>
          <span className="text-xs text-slate-500">
            {safeIndex + 1} / {levels.length}
          </span>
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
            data-export-ignore="true"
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

      <button
        type="button"
        onClick={handleExportPng}
        disabled={exporting}
        className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-xs font-semibold transition cursor-pointer"
      >
        {exporting ? "Exporting PNG..." : "Export PNG"}
      </button>
    </div>
  );
}