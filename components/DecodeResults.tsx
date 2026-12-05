<<<<<<< HEAD
"use client";

import { useRef, useState } from "react";
import { toPng } from "html-to-image";

=======
>>>>>>> origin/main
export interface DecodeData {
  variety?: string;
  vibe_tag?: string;
  plain_meaning: string;
  subtext: string;
  slang_chips?: { term: string; meaning: string }[];
  suggested_replies?: {
    polite?: string;
    local?: string;
  };
}

export default function DecodeResults({ data }: { data: DecodeData }) {
<<<<<<< HEAD
  const cardRef = useRef<HTMLDivElement>(null);
  const [selectedChipIndex, setSelectedChipIndex] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);

  if (!data) return null;

  const chips = data.slang_chips ?? [];
  const selectedChip =
    selectedChipIndex !== null ? chips[selectedChipIndex] ?? null : null;

  const handleChipClick = (index: number) => {
    setSelectedChipIndex((prev) => (prev === index ? null : index));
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
      link.download = "apa-cakap-decode.png";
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
          <span className="text-xs font-bold uppercase text-amber-600">Slang Chips</span>
          <div className="flex flex-wrap gap-2 mt-1.5">
            {chips.map((chip, i) => {
              const isSelected = selectedChipIndex === i;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleChipClick(i)}
                  className={`text-xs border px-2.5 py-1 rounded-full transition cursor-pointer ${
                    isSelected
                      ? "bg-amber-500 text-white border-amber-500 font-semibold"
                      : "bg-amber-50 border-amber-200 text-slate-800 hover:bg-amber-100"
                  }`}
                >
                  {chip.term}
                </button>
              );
            })}
          </div>

          {selectedChip && (
            <div className="mt-2 p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-slate-800">
              <strong>{selectedChip.term}:</strong> {selectedChip.meaning}
            </div>
          )}
        </div>

        {data.suggested_replies && (
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <span className="text-xs font-bold uppercase text-amber-600">Suggested Replies</span>
            {data.suggested_replies.polite && (
              <p className="text-xs bg-slate-50 p-2.5 rounded-xl text-slate-700">
                <strong>Polite:</strong> {data.suggested_replies.polite}
              </p>
            )}
            {data.suggested_replies.local && (
              <p className="text-xs bg-slate-50 p-2.5 rounded-xl text-slate-700">
                <strong>Local:</strong> {data.suggested_replies.local}
              </p>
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
=======
  if (!data) return null;

  return (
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
        <span className="text-xs font-bold uppercase text-amber-600">Slang Chips</span>
        <div className="flex flex-wrap gap-2 mt-1.5">
          {data.slang_chips?.map((chip, i) => (
            <span
              key={i}
              className="text-xs bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full"
            >
              <strong>{chip.term}:</strong> {chip.meaning}
            </span>
          ))}
        </div>
      </div>

      {data.suggested_replies && (
        <div className="pt-2 border-t border-slate-100 space-y-2">
          <span className="text-xs font-bold uppercase text-amber-600">Suggested Replies</span>
          {data.suggested_replies.polite && (
            <p className="text-xs bg-slate-50 p-2.5 rounded-xl text-slate-700">
              <strong>Polite:</strong> {data.suggested_replies.polite}
            </p>
          )}
          {data.suggested_replies.local && (
            <p className="text-xs bg-slate-50 p-2.5 rounded-xl text-slate-700">
              <strong>Local:</strong> {data.suggested_replies.local}
            </p>
          )}
        </div>
      )}
>>>>>>> origin/main
    </div>
  );
}