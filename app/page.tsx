"use client";

import { useState } from "react";

export default function Home() {
  const [mode, setMode] = useState<"decode" | "slider">("decode");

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
            onClick={() => setMode("decode")}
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
            onClick={() => setMode("slider")}
            className={`py-2.5 text-sm font-semibold rounded-lg transition ${
              mode === "slider"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Tone Slider
          </button>
        </div>
      </div>
    </main>
  );
}