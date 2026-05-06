import type { TTSAdapter, TTSSynthesizeOptions, TTSResult, VoiceInfo } from "../types/ai";
import type { AccentRegion } from "../types/dach";

export class NativeTTSAdapter implements TTSAdapter {
  readonly provider = "native";
  private synth: any = typeof window !== "undefined" ? (window as any).speechSynthesis : null;
  private voices: any[] = [];

  constructor() {
    if (this.synth) {
      // Preload voices
      this.voices = this.synth.getVoices();
      this.synth.onvoiceschanged = () => {
        this.voices = this.synth!.getVoices();
      };
    }
  }

  async isReady(): Promise<boolean> {
    return this.synth !== null;
  }

  async getVoices(accent: AccentRegion): Promise<VoiceInfo[]> {
    if (!this.synth) return [];
    
    // Filter voices based on accent (de-DE, de-CH, de-AT)
    let langPrefix = "de-DE";
    if (accent.startsWith("CH-")) langPrefix = "de-CH";
    else if (accent.startsWith("AT-")) langPrefix = "de-AT";

    const filtered = this.voices.filter((v: any) => v.lang.startsWith(langPrefix) || v.lang.startsWith("de"));
    
    return filtered.map((v: any) => ({
      id: v.voiceURI,
      name: v.name,
      accent,
      gender: "neutral", // Browser API doesn't specify gender explicitly
    }));
  }

  async synthesize(options: TTSSynthesizeOptions): Promise<TTSResult> {
    return new Promise((resolve, reject) => {
      if (!this.synth) return reject(new Error("Speech synthesis not supported in this environment."));

      const utterance = new (window as any).SpeechSynthesisUtterance(options.text);
      utterance.rate = options.speed;
      
      let langPrefix = "de-DE";
      if (options.accent.startsWith("CH-")) langPrefix = "de-CH";
      else if (options.accent.startsWith("AT-")) langPrefix = "de-AT";
      utterance.lang = langPrefix;

      // Try to find a matching voice
      const preferredVoices = this.voices.filter((v: any) => v.lang.startsWith(langPrefix));
      if (preferredVoices.length > 0) {
        utterance.voice = preferredVoices[0];
      }

      // We cannot easily get audioData from window.speechSynthesis, 
      // so this native adapter acts as a playback orchestrator directly 
      // or we return a dummy TTSResult and handle native playback in the UI.
      // However, to keep the adapter pattern clean, we'll just return a placeholder.
      // In a real app, 'native' TTS means we fire 'speak' directly here, 
      // but to match the contract which expects audioData, we have to fake it.
      
      // For now, we will execute the speech directly and return an empty ArrayBuffer
      // This is a limitation of the native SpeechSynthesis API.
      
      utterance.onend = () => {
        resolve({
          audioData: new ArrayBuffer(0),
          mimeType: "audio/native",
          duration: 0
        });
      };
      
      utterance.onerror = (e: any) => reject(e);

      this.synth.speak(utterance);
    });
  }
}
