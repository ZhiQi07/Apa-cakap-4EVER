import { NextRequest, NextResponse } from "next/server";

const RATE_LIMIT_MAX = 15;
const RATE_LIMIT_WINDOW_MS = 60_000;
const requestTimestamps = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (requestTimestamps.get(ip) || []).filter(
    (t) => now - t < RATE_LIMIT_WINDOW_MS
  );
  if (timestamps.length >= RATE_LIMIT_MAX) {
    requestTimestamps.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  requestTimestamps.set(ip, timestamps);
  return false;
}

function buildDecodePrompt(sender: string, outputLang: string): string {
  return `You are a Malaysian cultural and linguistic expert specializing in Manglish, Bahasa Melayu, local dialects (Kelantanese, Penang/Northern, Sabah, Sarawak), and Malaysian Chinese/Tamil code-switching.
Context: The sender of this message is "${sender}". Tailor your subtext analysis and suggested replies specifically to this relationship dynamic.
Target explanation language: "${outputLang}". Write plain_meaning, subtext, slang_chips[].meaning, origin, register, example_sentences[].translation, and the reply translations naturally in "${outputLang}".

Return ONLY a valid JSON object with this exact structure:
{
  "variety": "string (e.g. KL Manglish, Kelantanese Malay, Sabahan Malay, Penang Hokkien-Malay Mix, Workplace English)",
  "vibe_tag": "string (2-3 word social intent tag in ${outputLang}, e.g. Friends Only, Polite Negotiation, Casual Check-in, Urgent Request)",
  "plain_meaning": "string (clear translation of the message in ${outputLang})",
  "plain_meaning_bm": "string (clear standard Bahasa Melayu translation of the message)",
  "subtext": "string (what the sender actually intends socially, emotional tone, and cultural context in ${outputLang})",
  "slang_chips": [
    {
      "term": "string (the exact slang word or short phrase from the message)",
      "meaning": "string (concise 1-4 word gloss in ${outputLang})",
      "origin": "string (where the term comes from in ${outputLang}, e.g. Malay, Hokkien, Cantonese, Tamil, English)",
      "register": "string (when it is appropriate to use, in ${outputLang})",
      "speak_text": "string (IMPORTANT: if origin is Mandarin or Cantonese, write the native Chinese characters here like '飲茶' or '打包' so Chinese TTS pronounces it authentically; if origin is Tamil, write native Tamil script like 'மச்சான்'; for Malay, Hokkien, English, or regional dialects, write the natural word or phonetic Malay spelling)",
      "lang": "string (BCP-47 voice code: 'zh-HK' for Cantonese, 'zh-CN' for Mandarin, 'ta-IN' for Tamil, 'en-SG' for pure English, or 'ms-MY' for Malay/Hokkien/dialects)",
      "example_sentences": [
        {
          "text": "string (natural Malaysian example sentence using the term)",
          "translation": "string (translation in ${outputLang})",
          "speak_text": "string (natural sentence for TTS)"
        }
      ]
    }
  ],
  "suggested_replies": {
    "polite": "string (natural polite Malaysian reply appropriate for ${sender})",
    "polite_translation": "string (translation of polite reply in ${outputLang})",
    "local": "string (warm, natural local Malaysian reply appropriate for ${sender})",
    "local_translation": "string (translation of local reply in ${outputLang})"
  }
}

CRITICAL: Focus ONLY on the key slang terms or dialect words in the user's message (1 to 4 chips max; if the message is standard formal English with no slang, return an empty array []). Keep each string concise (under 30 words). Output raw JSON only with no markdown.`;
}

function buildSliderPrompt(outputLang: string): string {
  return `You are a Malaysian communication expert. The user may write in ANY language. Understand their message and rewrite it into 4 distinct Malaysian register levels while preserving the exact core meaning.
For each level, also provide a concise back-translation in "${outputLang}" so the user understands the exact nuance of that Malaysian version.

Return ONLY a valid JSON object with this exact structure:
{
  "levels": [
    {
      "level": 1,
      "short_label": "Formal",
      "label": "Dewan Bahasa (Formal)",
      "text": "string (proper formal Bahasa Melayu or polite formal Malaysian English)",
      "translation": "string (meaning in ${outputLang})"
    },
    {
      "level": 2,
      "short_label": "Office",
      "label": "KL Office (Polite Casual)",
      "text": "string (natural Malaysian workplace English/BM)",
      "translation": "string (meaning in ${outputLang})"
    },
    {
      "level": 3,
      "short_label": "Mamak",
      "label": "Mamak (Friend Group)",
      "text": "string (warm everyday Manglish among friends)",
      "translation": "string (meaning in ${outputLang})"
    },
    {
      "level": 4,
      "short_label": "Rojak",
      "label": "Full Rojak / Pasar",
      "text": "string (expressive local street slang with lah/leh/lor/weh/bos)",
      "translation": "string (meaning in ${outputLang})"
    }
  ]
}
Output raw JSON only with no markdown.`;
}

function extractJson(raw: string): unknown {
  let content = raw.trim();
  content = content.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  const first = content.indexOf("{");
  const last = content.lastIndexOf("}");
  if (first === -1 || last === -1 || last < first) {
    throw new Error("No JSON object found in AI response.");
  }
  return JSON.parse(content.slice(first, last + 1));
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.ILMU_API_KEY;
  const model = process.env.ILMU_MODEL;
  const baseUrl = (process.env.ILMU_BASE_URL || "https://api.ilmu.ai/anthropic").replace(/\/+$/, "");

  if (!apiKey || !model) {
    return NextResponse.json(
      { error: "Server API key or model is not configured." },
      { status: 500 }
    );
  }

  const clientIp = req.headers.get("x-forwarded-for") || "local";
  if (isRateLimited(clientIp)) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const { mode, text, sender = "General", outputLang = "English" } = body ?? {};

    if (
      typeof text !== "string" ||
      text.trim().length === 0 ||
      text.length > 1000
    ) {
      return NextResponse.json(
        { error: "Please enter valid text under 1000 characters." },
        { status: 400 }
      );
    }

    if (mode !== "decode" && mode !== "slider") {
      return NextResponse.json({ error: "Invalid mode." }, { status: 400 });
    }

    const safeSender = typeof sender === "string" && sender.trim() ? sender.trim() : "General";
    const safeOutputLang =
      typeof outputLang === "string" && outputLang.trim() ? outputLang.trim() : "English";

    const systemPrompt =
      mode === "decode"
        ? buildDecodePrompt(safeSender, safeOutputLang)
        : buildSliderPrompt(safeOutputLang);

    const response = await fetch(`${baseUrl}/v1/messages`, {
      method: "POST",
      signal: AbortSignal.timeout(25000),
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: 2048,
        temperature: 0.4,
        system: systemPrompt,
        messages: [{ role: "user", content: text }],
      }),
    });

    if (!response.ok) {
      console.error("Upstream AI error status:", response.status);
      return NextResponse.json(
        { error: "Upstream AI service error." },
        { status: 502 }
      );
    }

    const data = await response.json();
    const content =
      data.content?.find((block: { type: string; text?: string }) => block.type === "text")
        ?.text ?? "";

    if (!content) {
      return NextResponse.json(
        { error: "Failed to process AI response." },
        { status: 502 }
      );
    }

    const parsed = extractJson(content);
    return NextResponse.json(parsed, { status: 200 });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      return NextResponse.json(
        { error: "ILMU took too long to respond. Please try again." },
        { status: 504 }
      );
    }
    console.error("Decode route error:", error);
    return NextResponse.json(
      { error: "Failed to process AI response." },
      { status: 502 }
    );
  }
}
