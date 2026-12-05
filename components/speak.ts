export interface IlmuSpeechOutput {
  speak_text?: string;
  spoken_text?: string;
  pronunciation?: string;
  text?: string;
  lang?: string;
}

export type SpeakInput = string | IlmuSpeechOutput;

function resolveIlmuSpeechText(input: SpeakInput): string {
  if (typeof input === "string") {
    return input.trim().replace(/\s+/g, " ");
  }

  // Read the real word/sentence first; phonetic spellings (speak_text etc.)
  // are a fallback because they sound unnatural when read by a native pack.
  const raw =
    input.text?.trim() ||
    input.speak_text?.trim() ||
    input.spoken_text?.trim() ||
    input.pronunciation?.trim() ||
    "";

  return raw.replace(/\s+/g, " ");
}

function resolveIlmuSpeechLang(input: SpeakInput): string {
  // ILMU's lang field wins when present (e.g. en-MY, ms-MY, ta-IN).
  if (typeof input === "object" && input.lang?.trim()) {
    return input.lang.trim();
  }
  // Default to Malay: Malaysian slang is mostly Malay-based, and English
  // voice packs spell out unfamiliar Malay words letter by letter.
  return "ms-MY";
}

export function speakText(input: SpeakInput) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }

  window.speechSynthesis.cancel();

  const spokenContent = resolveIlmuSpeechText(input);
  if (!spokenContent) return;

  const targetLang = resolveIlmuSpeechLang(input);
  const isEnglish = targetLang.toLowerCase().startsWith("en");
  const utterance = new SpeechSynthesisUtterance(spokenContent);
  utterance.rate = 0.95;

  const voices = window.speechSynthesis.getVoices();

  // English content: English voice pack.
  // Malay/dialect content: Malay voice pack, then Indonesian (closest accent).
  const preferredVoice = isEnglish
    ? voices.find((v) => v.lang.toLowerCase().startsWith("en"))
    : voices.find((v) => v.lang.toLowerCase().startsWith("ms")) ||
      voices.find((v) => v.lang.toLowerCase().startsWith("id")) ||
      voices.find((v) => v.lang.toLowerCase().includes("my"));

  if (preferredVoice) {
    utterance.voice = preferredVoice;
    utterance.lang = preferredVoice.lang;
  } else {
    utterance.lang = targetLang;
  }

  window.speechSynthesis.speak(utterance);
}