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

const DECODE_SYSTEM_PROMPT =
  'You are a Malaysian cultural and linguistic expert specializing in Manglish, Bahasa Melayu, local dialects (Kelantanese, Penang/Northern, Sabah, Sarawak), and Malaysian Chinese/Tamil code-switching. Analyze the user\'s message and return ONLY a valid JSON object with this exact structure: { "variety": "string (e.g. KL Manglish, Kelantanese Dialect, Penang Hokkien-Malay Mix)", "plain_meaning": "string (clear standard English translation + standard Bahasa Melayu translation)", "subtext": "string (what the sender actually intends socially, emotional tone, and cultural context)", "slang_chips": [{ "term": "string", "meaning": "string", "origin": "string (where the term comes from - Malay, Hokkien, Cantonese, Tamil, English, or a mix)", "register": "string (when it is appropriate to use: casual, formal, humor, avoid in formal settings, etc.)", "speak_text": "string (how to pronounce the term out loud, spelled phonetically in simple English syllables so text-to-speech says it like a local)", "lang": "string (BCP-47 language code for pronunciation, e.g. ms-MY, en-MY, ta-IN)", "example_sentences": [{ "text": "string (natural example sentence using the term)", "translation": "string (standard English translation)", "speak_text": "string (how to read the sentence aloud, phonetically spelled for text-to-speech)" }] }], "vibe_tag": "string (2-3 word social intent tag such as Friendly Banter, Polite Negotiation, Passive-Aggressive, Urgent Request, or Playful Teasing)", "suggested_replies": { "polite": "string (natural polite reply)", "local": "string (friendly natural Malaysian reply)" } }. CRITICAL: focus ONLY on the main slang term(s) the user\'s message is about - usually just 1 slang_chips entry (the term the user typed or the central slang of the sentence), never list every minor word. Each chip gets exactly 1 example sentence that directly uses that term. Keep each string concise (under 30 words). Output raw JSON only with no markdown.';

const SLIDER_SYSTEM_PROMPT =
  'You are a Malaysian communication expert. Rewrite the user\'s input sentence into 4 distinct Malaysian register levels while preserving the exact core meaning. Return ONLY a valid JSON object with this exact structure: { "levels": [ { "level": 1, "label": "Dewan Bahasa / Formal", "text": "string (proper formal Bahasa Melayu or polite formal English)" }, { "level": 2, "label": "KL Office / Polite Casual", "text": "string (natural Malaysian workplace English/BM)" }, { "level": 3, "label": "Mamak / Friend Group", "text": "string (warm everyday Manglish among friends)" }, { "level": 4, "label": "Full Rojak / Pasar", "text": "string (expressive local street slang with lah/leh/lor/weh/bos)" } ] }. Output raw JSON only with no markdown.';

const SLANG_SYSTEM_PROMPT =
  'You are a Malaysian linguistic historian and cultural expert specializing in Manglish, Bahasa Melayu, and local dialects. The user gives you a single Malaysian slang term, phrase, or particle. Return ONLY a valid JSON object with this exact structure: { "term": "string (the term as given)", "variety": "string (which Malaysian variety uses it, e.g. KL Manglish, Penang, Kelantanese)", "definition": "string (clear standard English definition of what it means)", "origin": "string (where it comes from - Malay, Hokkien, Cantonese, Tamil, English, or a mix)", "register": "string (when it is appropriate to use: casual, formal, humor, avoid in formal settings, etc.)", "speak_text": "string (how to pronounce the term out loud, spelled phonetically in simple English syllables so text-to-speech says it like a local)", "lang": "string (BCP-47 language code for pronunciation, e.g. ms-MY, en-MY, ta-IN)", "example_sentences": [{ "text": "string (natural example sentence using the term)", "translation": "string (standard English translation)", "speak_text": "string (how to read the sentence aloud, phonetically spelled for text-to-speech)" }], "similar_terms": [{ "term": "string", "meaning": "string" }] }. Include 1 to 3 example_sentences and 2 to 4 similar_terms. Output raw JSON only with no markdown.';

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
    const { mode, text } = body ?? {};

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

    if (mode !== "decode" && mode !== "slider" && mode !== "slang") {
      return NextResponse.json({ error: "Invalid mode." }, { status: 400 });
    }

    const systemPrompt =
      mode === "decode"
        ? DECODE_SYSTEM_PROMPT
        : mode === "slang"
          ? SLANG_SYSTEM_PROMPT
          : SLIDER_SYSTEM_PROMPT;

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
