import type { STTAdapter, STTRecognizeOptions, STTResult } from "../types/ai";
import { RecognitionError } from "./interfaces/SpeechToTextAdapter";

export class NativeSTTAdapter implements STTAdapter {
  readonly provider = "native";
  private recognition: any = null;
  private onResultCb?: (result: STTResult) => void;
  private onErrorCb?: (error: RecognitionError) => void;

  constructor() {
    if (typeof window !== "undefined") {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = true;

        this.recognition.onresult = (event: any) => {
          let transcript = "";
          let isFinal = false;
          let confidence = 0;

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            transcript += event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              isFinal = true;
              confidence = event.results[i][0].confidence;
            }
          }

          if (this.onResultCb) {
            this.onResultCb({
              transcript,
              confidence,
              isFinal,
            });
          }
        };

        this.recognition.onerror = (event: any) => {
          if (this.onErrorCb) {
            this.onErrorCb(new RecognitionError(event.error, "UNKNOWN", "native"));
          }
        };
      }
    }
  }

  async isReady(): Promise<boolean> {
    return this.recognition !== null;
  }

  startListening(options: STTRecognizeOptions): void {
    if (!this.recognition) return;
    this.recognition.lang = options.locale;
    this.recognition.continuous = options.continuous ?? false;
    this.recognition.interimResults = options.interimResults ?? true;
    this.recognition.start();
  }

  stopListening(): void {
    if (!this.recognition) return;
    this.recognition.stop();
  }

  onResult(callback: (result: STTResult) => void): void {
    this.onResultCb = callback;
  }

  onError(callback: (error: RecognitionError) => void): void {
    this.onErrorCb = callback;
  }
}
