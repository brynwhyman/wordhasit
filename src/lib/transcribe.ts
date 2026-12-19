import "server-only";
import { env } from "./env";

/**
 * Speech-to-text behind one function. Deepgram (nova-3) in production: it
 * takes the webm/opus that Chrome records and the mp4/aac that Safari records
 * without conversion, and is cheap per minute. Without a key, transcription
 * returns null and the contributor is asked to type that answer on the review
 * screen, so the flow still works end to end.
 */
export interface Transcriber {
  readonly name: string;
  transcribe(audio: Buffer, mime: string): Promise<{ text: string; seconds: number } | null>;
}

class DeepgramTranscriber implements Transcriber {
  readonly name = "deepgram";
  constructor(private key: string) {}
  async transcribe(audio: Buffer, mime: string): Promise<{ text: string; seconds: number } | null> {
    const url = "https://api.deepgram.com/v1/listen?model=nova-3&smart_format=true&punctuate=true&paragraphs=true&filler_words=true";
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Token ${this.key}`, "Content-Type": mime.split(";")[0] || "audio/webm" },
      body: new Uint8Array(audio),
    });
    if (!res.ok) throw new Error(`Deepgram ${res.status}: ${await res.text()}`);
    const data = (await res.json()) as {
      metadata?: { duration?: number };
      results?: { channels?: { alternatives?: { transcript?: string; paragraphs?: { transcript?: string } }[] }[] };
    };
    const alt = data.results?.channels?.[0]?.alternatives?.[0];
    const text = (alt?.paragraphs?.transcript ?? alt?.transcript ?? "").trim();
    return text ? { text, seconds: data.metadata?.duration ?? 0 } : null;
  }
}

class NoTranscriber implements Transcriber {
  readonly name = "none";
  async transcribe(): Promise<{ text: string; seconds: number } | null> {
    return null;
  }
}

let instance: Transcriber | null = null;
export function transcriber(): Transcriber {
  instance ??= env.deepgramApiKey ? new DeepgramTranscriber(env.deepgramApiKey) : new NoTranscriber();
  return instance;
}
