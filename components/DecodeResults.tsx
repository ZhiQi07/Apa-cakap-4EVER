"use client";

import { useState } from "react";
import { speakText } from "./speak";
import { UiStrings } from "../lib/languages";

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
  lang?: string;
  example_sentences?: SlangExample[];
}

export interface DecodeData {
  variety?: string;
  vibe_tag?: string;
  plain_meaning: string;
  plain_meaning_bm?: string;
  subtext: string;
  slang_chips?: SlangChip[];
  suggested_replies?: {
    polite?: string;
    polite_translation?: string;
    local?: string;
    local_translation?: string;
  };
}

interface DecodeResultsProps {
  data: DecodeData;
  originalText: string;
  outputLangCode: string;
  ui: UiStrings;
  isBookmarked: boolean;
  onToggleBookmark: () => void;
}

export default function DecodeResults({
  data,
  originalText,
  outputLangCode,
  ui,
  isBookmarked,
  onToggleBookmark,
}: DecodeResultsProps) {
  const [selectedChipIndex, setSelectedChipIndex] = useState<number | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!data) return null;

  const chips = data.slang_chips ?? [];
  const activeChip = selectedChipIndex !== null ? chips[selectedChipIndex] ?? null : null;

  const chipSpeech = (chip: SlangChip) => ({
    speak_text: chip.speak_text,
    text: chip.term,
    lang: chip.lang,
  });

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch (err) {
      console.error("Copy failed:", err);
    }
  };

  const handleChipClick = (index: number) => {
    const chip = chips[index];
    if (chip) {
      speakText(chipSpeech(chip));
    }
    setSelectedChipIndex((prev) => (prev === index ? null : index));
  };

  const primaryBadge = outputLangCode.split("-")[0].toUpperCase();
  const showSecondBmRow =
    Boolean(data.plain_meaning_bm) &&
    outputLangCode !== "ms" &&
    data.plain_meaning_bm?.trim().toLowerCase() !== data.plain_meaning.trim().toLowerCase();

  return (
    <div className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E8E2DA] shadow-2xs space-y-5">
      {/* Top Variety & Vibe Badges + Circular Speaker & Bookmark */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {data.variety && (
            <span className="text-xs font-semibold bg-[#EBF3FA] text-[#2B6CB0] px-2.5 py-1 rounded-full">
              {data.variety}
            </span>
          )}
          {data.vibe_tag && (
            <span className="text-xs font-semibold bg-[#FEF6E7] text-[#975A16] px-2.5 py-1 rounded-full">
              {data.vibe_tag}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            title="Listen to original message"
            onClick={() => speakText(originalText)}
            className="w-8 h-8 rounded-full bg-[#FAF8F5] border border-[#E8E2DA] text-[#5C534D] hover:border-[#8B1E1E] hover:text-[#8B1E1E] flex items-center justify-center transition cursor-pointer"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          </button>

          <button
            type="button"
            title={isBookmarked ? ui.bookmarked : ui.bookmark}
            onClick={onToggleBookmark}
            className={`w-8 h-8 rounded-full border flex items-center justify-center transition cursor-pointer ${
              isBookmarked
                ? "bg-[#8B1E1E] border-[#8B1E1E] text-white"
                : "bg-[#FAF8F5] border-[#E8E2DA] text-[#5C534D] hover:border-[#8B1E1E] hover:text-[#8B1E1E]"
            }`}
          >
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill={isBookmarked ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Plain Meaning (Primary Language + BM Rows) */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-bold text-[#1F1A17]">{ui.plainMeaning}</h3>
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F2EFE9] text-[#6E655F]">
                {primaryBadge}
              </span>
              <p className="text-sm text-[#2C2521] leading-relaxed">{data.plain_meaning}</p>
            </div>
            <button
              type="button"
              title="Listen"
              onClick={() =>
                speakText({
                  text: data.plain_meaning,
                  lang: outputLangCode === "en" ? "en-SG" : outputLangCode,
                })
              }
              className="shrink-0 text-xs text-[#8C827A] hover:text-[#8B1E1E] p-1 transition cursor-pointer"
            >
              🔊
            </button>
          </div>

          {showSecondBmRow && data.plain_meaning_bm && (
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F2EFE9] text-[#6E655F]">
                  BM
                </span>
                <p className="text-sm text-[#2C2521] leading-relaxed">{data.plain_meaning_bm}</p>
              </div>
              <button
                type="button"
                title="Listen in BM"
                onClick={() => speakText({ text: data.plain_meaning_bm, lang: "ms-MY" })}
                className="shrink-0 text-xs text-[#8C827A] hover:text-[#8B1E1E] p-1 transition cursor-pointer"
              >
                🔊
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Subtext / Vibe */}
      <div className="space-y-1.5">
        <h3 className="text-sm font-bold text-[#1F1A17]">{ui.subtextVibe}</h3>
        <p className="text-sm text-[#5C534D] leading-relaxed">{data.subtext}</p>
      </div>

      {/* Key Slang Pills + Interactive Slang Wiki Detail Card */}
      {chips.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#1F1A17]">{ui.keySlang}</h3>
            <span className="text-[11px] text-[#8C827A]">{ui.tapSlangHint}</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {chips.map((chip, i) => {
              const isSelected = selectedChipIndex === i;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleChipClick(i)}
                  className={`text-xs px-3 py-1.5 rounded-lg border transition flex items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? "bg-[#8B1E1E] text-white border-[#8B1E1E]"
                      : "bg-[#F6F3EE] hover:bg-[#FDF3F3] text-[#1F1A17] border-[#E8E2DA] hover:border-[#D4A5A5]"
                  }`}
                >
                  <span className="font-semibold">{chip.term}</span>
                  <span className={isSelected ? "text-white/80" : "text-[#8C827A]"}>→</span>
                  <span className={isSelected ? "text-white/95" : "text-[#5C534D]"}>
                    {chip.meaning}
                  </span>
                </button>
              );
            })}
          </div>

          {activeChip && (
            <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E8E2DA] text-xs text-[#2C2521] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-[#8B1E1E]">{activeChip.term}</span>
                  {activeChip.origin && (
                    <span className="text-[11px] bg-white border border-[#E8E2DA] text-[#6E655F] px-2 py-0.5 rounded-full">
                      {activeChip.origin}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => speakText(chipSpeech(activeChip))}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#E8E2DA] text-[#1F1A17] font-medium hover:border-[#8B1E1E] transition cursor-pointer"
                >
                  🔊 Pronounce
                </button>
              </div>

              {activeChip.register && (
                <p className="text-[#5C534D]">
                  <strong className="text-[#1F1A17]">When to use:</strong> {activeChip.register}
                </p>
              )}

              {activeChip.example_sentences && activeChip.example_sentences.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {activeChip.example_sentences.map((ex, j) => (
                    <div
                      key={j}
                      className="bg-white p-2.5 rounded-lg border border-[#E8E2DA] flex items-start justify-between gap-2"
                    >
                      <div>
                        <p className="font-medium text-[#1F1A17]">{ex.text}</p>
                        {ex.translation && (
                          <p className="text-[#6E655F] mt-0.5">{ex.translation}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => speakText(ex.speak_text?.trim() || ex.text)}
                          className="px-2 py-1 rounded-md bg-[#FAF8F5] border border-[#E8E2DA] hover:border-[#8B1E1E] transition cursor-pointer"
                        >
                          🔊
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopy(ex.text, `ex-${selectedChipIndex}-${j}`)}
                          className={`px-2 py-1 rounded-md border text-[11px] transition cursor-pointer ${
                            copiedKey === `ex-${selectedChipIndex}-${j}`
                              ? "bg-[#8B1E1E] text-white border-[#8B1E1E]"
                              : "bg-[#FAF8F5] border-[#E8E2DA] text-[#5C534D] hover:border-[#8B1E1E]"
                          }`}
                        >
                          {copiedKey === `ex-${selectedChipIndex}-${j}` ? "✓" : ui.copy}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* How to Reply */}
      {data.suggested_replies && (data.suggested_replies.polite || data.suggested_replies.local) && (
        <div className="space-y-2.5 pt-2 border-t border-[#F0EBE4]">
          <h3 className="text-sm font-bold text-[#1F1A17]">{ui.howToReply}</h3>

          {data.suggested_replies.polite && (
            <div className="bg-[#FAF8F5] border border-[#E8E2DA] rounded-xl p-3.5 space-y-2">
              <div className="text-xs font-semibold text-[#8C827A]">{ui.politeSafe}</div>
              <p className="text-sm text-[#1F1A17] leading-relaxed">
                {data.suggested_replies.polite}
              </p>
              {data.suggested_replies.polite_translation &&
                data.suggested_replies.polite_translation.trim().toLowerCase() !==
                  data.suggested_replies.polite.trim().toLowerCase() && (
                  <p className="text-xs text-[#6E655F]">
                    {data.suggested_replies.polite_translation}
                  </p>
                )}
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => handleCopy(data.suggested_replies!.polite!, "reply-polite")}
                  className={`px-3 py-1 rounded-lg border text-xs font-medium transition cursor-pointer ${
                    copiedKey === "reply-polite"
                      ? "bg-[#8B1E1E] text-white border-[#8B1E1E]"
                      : "bg-white border-[#E8E2DA] text-[#5C534D] hover:border-[#8B1E1E] hover:text-[#8B1E1E]"
                  }`}
                >
                  {copiedKey === "reply-polite" ? `✓ ${ui.copied}` : `📋 ${ui.copy}`}
                </button>
                <button
                  type="button"
                  onClick={() => speakText(data.suggested_replies!.polite!)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#E8E2DA] text-xs text-[#5C534D] hover:border-[#8B1E1E] hover:text-[#8B1E1E] transition cursor-pointer"
                >
                  🔊
                </button>
              </div>
            </div>
          )}

          {data.suggested_replies.local && (
            <div className="bg-[#FAF8F5] border border-[#E8E2DA] rounded-xl p-3.5 space-y-2">
              <div className="text-xs font-semibold text-[#8C827A]">{ui.casualLocal}</div>
              <p className="text-sm text-[#1F1A17] leading-relaxed">
                {data.suggested_replies.local}
              </p>
              {data.suggested_replies.local_translation &&
                data.suggested_replies.local_translation.trim().toLowerCase() !==
                  data.suggested_replies.local.trim().toLowerCase() && (
                  <p className="text-xs text-[#6E655F]">
                    {data.suggested_replies.local_translation}
                  </p>
                )}
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => handleCopy(data.suggested_replies!.local!, "reply-local")}
                  className={`px-3 py-1 rounded-lg border text-xs font-medium transition cursor-pointer ${
                    copiedKey === "reply-local"
                      ? "bg-[#8B1E1E] text-white border-[#8B1E1E]"
                      : "bg-white border-[#E8E2DA] text-[#5C534D] hover:border-[#8B1E1E] hover:text-[#8B1E1E]"
                  }`}
                >
                  {copiedKey === "reply-local" ? `✓ ${ui.copied}` : `📋 ${ui.copy}`}
                </button>
                <button
                  type="button"
                  onClick={() => speakText(data.suggested_replies!.local!)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#E8E2DA] text-xs text-[#5C534D] hover:border-[#8B1E1E] hover:text-[#8B1E1E] transition cursor-pointer"
                >
                  🔊
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
