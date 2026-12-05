"use client";

import { useState } from "react";

const PRESETS = {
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

  const handleTabSwitch = (newMode: "decode" | "slider") => {
    if (newMode === mode) return;
    setMode(newMode);
    setText("");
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
                  onClick={() => setText("")}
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

          {/* 4 Preset Example Buttons (2 per tab) */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-400">Try an example (1-click):</p>
            <div className="flex flex-col gap-2">
              {PRESETS[mode].map((sample, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setText(sample)}
                  className="text-left text-xs bg-slate-50 hover:bg-amber-50 text-slate-700 hover:text-amber-900 border border-slate-200 hover:border-amber-300 px-3 py-2 rounded-xl transition"
                >
                  &ldquo;{sample}&rdquo;
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}