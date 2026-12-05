"use client";

import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import { speakText } from "./speak";

export interface SlangExample {
  text: string;
  translation: string;
}

export interface SlangData {
  term: string;
  variety?: string;
  definition: string;
  origin?: string;
  register?: string;
  speak_text?: string;
  spoken_text?: string;
  pronunciation?: string;
  lang?: string;
  example_sentences?: SlangExample[];
  similar_terms?: { term: string; meaning: string }[];
}

export default function SlangExplainer({ data }: { data: SlangData }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [selectedSimilarIndex, setSelectedSimilarIndex] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);

  if (!data) return null;

  const ilmuspokeTerm = {
    speak_text: data.speak_text,
    spoken_text: data.spoken_text,
    pronunciation: data.pronunciation,
    text: data.term,
    lang: data.lang,
  };

  const similar = data.similar_terms ?? [];
  const selectedSimilar =
    selectedSimilarIndex !== null ? similar[selectedSimilarIndex] ?? null : null;

  const handleSimilarClick = (index: number) => {
    setSelectedSimilarIndex((prev) => (prev === index ? null : index));
  };

  const handleExportPng = async () => {
    if (!cardRef.current || exporting) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#ffffff",
        filter: (node) => {
          if (node instanceof HTMLElement && node.dataset.exportIgnore === "true") {
            return false;
          }
          return true;
        },
      });
      const link = document.createElement("a");
      link.download = "apa-cakap-slang.png";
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
        className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-2 text-sm font-bold bg-amber-500 text-white pl-3 pr-1.5 py-1 rounded-full">
            {data.term}
            <button
              type="button"
              data-export-ignore="true"
              onClick={() => speakText(ilmuspokeTerm)}
              className="shrink-0 px-2 py-0.5 rounded-full bg-white/90 text-amber-700 text-xs hover:bg-white transition cursor-pointer"
            >
              🔊
            </button>
          </span>
          {data.variety && (
            <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full">
              {data.variety}
            </span>
          )}
          {data.origin && (
            <span className="text-xs font-semibold bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full">
              Origin: {data.origin}
            </span>
          )}
        </div>

        <div>
          <span className="text-xs font-bold uppercase text-amber-600">Definition</span>
          <p className="text-sm text-slate-800 mt-1">{data.definition}</p>
        </div>

        {data.register && (
          <div>
            <span className="text-xs font-bold uppercase text-amber-600">When to Use It</span>
            <p className="text-sm text-slate-800 mt-1">{data.register}</p>
          </div>
        )}

        {data.example_sentences && data.example_sentences.length > 0 && (
          <div>
            <span className="text-xs font-bold uppercase text-amber-600">Examples</span>
            <div className="space-y-2 mt-1.5">
              {data.example_sentences.map((ex, i) => (
                <div
                  key={i}
                  className="bg-slate-50 p-2.5 rounded-xl text-xs text-slate-700 flex items-start justify-between gap-2"
                >
                  <div>
                    <p className="text-slate-900">{ex.text}</p>
                    <p className="text-slate-500 mt-0.5">{ex.translation}</p>
                  </div>
                  <button
                    type="button"
                    data-export-ignore="true"
                    onClick={() => speakText(ex.text)}
                    className="shrink-0 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 font-medium hover:bg-amber-50 hover:border-amber-300 transition cursor-pointer"
                  >
                    🔊
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {similar.length > 0 && (
          <div>
            <span className="text-xs font-bold uppercase text-amber-600">Similar Slang</span>
            <div className="flex flex-wrap gap-2 mt-1.5">
              {similar.map((item, i) => {
                const isSelected = selectedSimilarIndex === i;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSimilarClick(i)}
                    className={`text-xs border px-2.5 py-1 rounded-full transition cursor-pointer ${
                      isSelected
                        ? "bg-amber-500 text-white border-amber-500 font-semibold"
                        : "bg-amber-50 border-amber-200 text-slate-800 hover:bg-amber-100"
                    }`}
                  >
                    {item.term}
                  </button>
                );
              })}
            </div>

            {selectedSimilar && (
              <div className="mt-2 p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-slate-800 flex items-center justify-between gap-2">
                <div>
                  <strong>{selectedSimilar.term}:</strong> {selectedSimilar.meaning}
                </div>
                <button
                  type="button"
                  onClick={() => speakText(selectedSimilar.term)}
                  className="shrink-0 px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-slate-800 font-medium hover:bg-amber-100 transition cursor-pointer"
                >
                  🔊 Listen
                </button>
              </div>
            )}
          </div>
        )}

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
