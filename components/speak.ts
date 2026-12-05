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

  const raw =
    input.speak_text?.trim() ||
    input.spoken_text?.trim() ||
    input.pronunciation?.trim() ||
    input.text?.trim() ||
    "";

  return raw.replace(/\s+/g, " ");
}

function resolveIlmuSpeechLang(input: SpeakInput, fallbackLang: string): string {
  if (typeof input === "object" && input.lang?.trim()) {
    return input.lang.trim();
  }
  return fallbackLang;
}

export function speakText(input: SpeakInput, lang: string = "ms-MY") {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }

  window.speechSynthesis.cancel();

  const spokenContent = resolveIlmuSpeechText(input);
  if (!spokenContent) return;

  const targetLang = resolveIlmuSpeechLang(input, lang);
  const utterance = new SpeechSynthesisUtterance(spokenContent);
  utterance.rate = 1.1;

  const voices = window.speechSynthesis.getVoices();
  const preferredVoice =
    voices.find((v) => v.lang.toLowerCase().startsWith(targetLang.toLowerCase())) ||
    voices.find((v) => v.lang.toLowerCase().startsWith("ms")) ||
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