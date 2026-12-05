export interface IlmuSpeechOutput {
  speak_text?: string;
  text?: string;
  lang?: string;
}

export type SpeakInput = string | IlmuSpeechOutput;

const HAS_CJK_OR_TAMIL = /[\u4e00-\u9fff\u0b80-\u0bff]/;

function resolveSpeechText(input: SpeakInput): string {
  if (typeof input === "string") {
    return input.trim().replace(/\s+/g, " ");
  }

  const speakField = input.speak_text?.trim() || "";
  const rawField = input.text?.trim() || "";

  // If ILMU supplied native Chinese or Tamil characters in speak_text, use it so native TTS packs read authentically.
  // Otherwise, prefer the real text first (so ms-MY reads Rumi words naturally without awkward English phonetics).
  const chosen = HAS_CJK_OR_TAMIL.test(speakField)
    ? speakField
    : rawField || speakField;

  return chosen.replace(/\s+/g, " ");
}

function resolveSpeechLang(input: SpeakInput, spokenContent: string): string {
  if (typeof input === "object" && input.lang?.trim()) {
    return input.lang.trim();
  }
  if (/[\u4e00-\u9fff]/.test(spokenContent)) return "zh-CN";
  if (/[\u0b80-\u0bff]/.test(spokenContent)) return "ta-IN";
  return "ms-MY";
}

export function speakText(input: SpeakInput) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }

  window.speechSynthesis.cancel();

  const spokenContent = resolveSpeechText(input);
  if (!spokenContent) return;

  const targetLang = resolveSpeechLang(input, spokenContent);
  const lowerLang = targetLang.toLowerCase();
  const hasNativeScript = HAS_CJK_OR_TAMIL.test(spokenContent);

  const utterance = new SpeechSynthesisUtterance(spokenContent);
  utterance.rate = 0.95;

  const voices = window.speechSynthesis.getVoices();
  let preferredVoice: SpeechSynthesisVoice | undefined;

  if (lowerLang.startsWith("zh") && hasNativeScript) {
    preferredVoice =
      voices.find((v) => v.lang.toLowerCase() === lowerLang) ||
      voices.find((v) => v.lang.toLowerCase().startsWith("zh"));
  } else if (lowerLang.startsWith("ta") && hasNativeScript) {
    preferredVoice = voices.find((v) => v.lang.toLowerCase().startsWith("ta"));
  } else if (lowerLang.startsWith("en")) {
    preferredVoice =
      voices.find((v) => v.lang.toLowerCase() === "en-sg") ||
      voices.find((v) => v.lang.toLowerCase() === "en-my") ||
      voices.find((v) => v.lang.toLowerCase().startsWith("en"));
  }

  // Fallback for Malay, Hokkien, regional dialects, and Rumi-spelled slang
  if (!preferredVoice) {
    preferredVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith("ms")) ||
      voices.find((v) => v.lang.toLowerCase().startsWith("id")) ||
      voices.find((v) => v.lang.toLowerCase().includes("my"));
  }

  if (preferredVoice) {
    utterance.voice = preferredVoice;
    utterance.lang = preferredVoice.lang;
  } else {
    utterance.lang = targetLang;
  }

  window.speechSynthesis.speak(utterance);
}
