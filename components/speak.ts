export function speakText(text: string, lang: string = "ms-MY") {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }

  window.speechSynthesis.cancel();

  const cleaned = text
    .trim()
    .replace(/apalanjiao/gi, "ah pah lan jiao")
    .replace(/\bapa\b/gi, "ah pah")
    .replace(/\ba\b/gi, "ah")
    .replace(/\s+/g, " ");

  if (!cleaned) return;

  const utterance = new SpeechSynthesisUtterance(cleaned);
  utterance.rate = 1.1; // 想要再快或再慢，直接改这个数字（通常 0.5 ~ 2.0）

  const voices = window.speechSynthesis.getVoices();
  const preferredVoice =
    voices.find((v) => v.lang.toLowerCase().startsWith("ms")) ||
    voices.find((v) => v.lang.toLowerCase().startsWith("id")) ||
    voices.find((v) => v.lang.toLowerCase().includes("my"));

  if (preferredVoice) {
    utterance.voice = preferredVoice;
    utterance.lang = preferredVoice.lang;
  } else {
    utterance.lang = lang;
  }

  window.speechSynthesis.speak(utterance);
}