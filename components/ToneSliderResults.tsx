"use client";

import { useEffect, useState } from "react";
import { speakText } from "./speak";
import { UiStrings } from "../lib/languages";

export interface ToneLevel {
  level: number;
  short_label?: string;
  label: string;
  text: string;
  translation?: string;
}

interface ToneSliderResultsProps {
  levels: ToneLevel[];
  ui: UiStrings;
  isLevelBookmarked: (level: ToneLevel) => boolean;
  onToggleBookmarkLevel: (level: ToneLevel) => void;
}

const FALLBACK_SHORT_LABELS = ["Formal", "Office", "Mamak", "Rojak"];

export default function ToneSliderResults({
  levels,
  ui,
  isLevelBookmarked,
  onToggleBookmarkLevel,
}: ToneSliderResultsProps) {
  const [selectedIndex, setSelectedIndex] = useState(1);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setSelectedIndex(levels.length > 1 ? 1 : 0);
  }, [levels]);

  if (!levels || !levels.length) return null;

  const safeIndex = Math.min(Math.max(selectedIndex, 0), levels.length - 1);
  const current = levels[safeIndex];
  const shortLabel =
    current.short_label || FALLBACK_SHORT_LABELS[safeIndex] || current.label;
  const bookmarked = isLevelBookmarked(current);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(current.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Copy failed:", err);
    }
  };

  return (
    <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E8E2DA] shadow-2xs space-y-4">
      {/* Header + Active Level Pill */}
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-[#1F1A17]">{ui.toneOutputTitle}</h3>
        <span className="text-xs font-semibold bg-[#EBF3FA] text-[#2B6CB0] px-2.5 py-1 rounded-full">
          Level {current.level} • {shortLabel}
        </span>
      </div>

      {/* 4-Segment Selector Bar */}
      <div className="space-y-1.5">
        <div className="grid grid-cols-4 gap-1 bg-[#F3EFEA] p-1 rounded-xl">
          {levels.map((lvl, idx) => {
            const active = idx === safeIndex;
            const segName =
              lvl.short_label || FALLBACK_SHORT_LABELS[idx] || `Level ${lvl.level}`;
            return (
              <button
                key={lvl.level}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                className={`py-2 px-1 text-xs rounded-lg transition truncate cursor-pointer ${
                  active
                    ? "bg-[#8B1E1E] text-white font-semibold"
                    : "text-[#5C534D] hover:text-[#1F1A17] font-medium"
                }`}
              >
                {lvl.level}. {segName}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-[11px] text-[#8C827A] px-1">
          <span>Dewan Bahasa</span>
          <span>Full Rojak / Pasar</span>
        </div>
      </div>

      {/* Output Quote Card */}
      <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E2DA] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#8C827A]">{current.label}</span>
          <button
            type="button"
            title="Listen to pronunciation"
            onClick={() => speakText(current.text)}
            className="w-7 h-7 rounded-full bg-white border border-[#E8E2DA] text-[#5C534D] hover:border-[#8B1E1E] hover:text-[#8B1E1E] flex items-center justify-center transition cursor-pointer"
          >
            🔊
          </button>
        </div>

        <p className="text-base font-medium text-[#1F1A17] leading-snug">
          &ldquo;{current.text}&rdquo;
        </p>

        {current.translation &&
          current.translation.trim().toLowerCase() !== current.text.trim().toLowerCase() && (
            <p className="text-xs text-[#6E655F] pt-0.5">{current.translation}</p>
          )}
      </div>

      {/* Copy Text + Bookmark Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleCopy}
          className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer ${
            copied
              ? "bg-[#8B1E1E] text-white border-[#8B1E1E]"
              : "bg-white border-[#E8E2DA] text-[#1F1A17] hover:border-[#8B1E1E] hover:text-[#8B1E1E]"
          }`}
        >
          <span>{copied ? "✓" : "📋"}</span>
          <span>{copied ? ui.copied : ui.copyText}</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleBookmarkLevel(current)}
          className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer ${
            bookmarked
              ? "bg-[#8B1E1E] text-white border-[#8B1E1E]"
              : "bg-white border-[#E8E2DA] text-[#1F1A17] hover:border-[#8B1E1E] hover:text-[#8B1E1E]"
          }`}
        >
          <span>{bookmarked ? "🔖" : "🏷️"}</span>
          <span>{bookmarked ? ui.bookmarked : ui.bookmark}</span>
        </button>
      </div>
    </div>
  );
}
