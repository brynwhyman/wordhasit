"use client";

/**
 * Thin wrapper around MediaRecorder + an AnalyserNode for the waveform.
 * The microphone is only requested on the first tap. Levels are exposed as
 * 12 numbers between 0 and 1; nothing about the words is ever shown.
 */
export type Recording = { blob: Blob; mime: string; durationMs: number };

const PREFERRED = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus"];

export function pickMime(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  return PREFERRED.find((m) => MediaRecorder.isTypeSupported?.(m));
}

export function canRecord(): boolean {
  return typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined";
}

export class Recorder {
  private stream: MediaStream | null = null;
  private rec: MediaRecorder | null = null;
  private chunks: BlobPart[] = [];
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private startedAt = 0;
  private buf: Uint8Array<ArrayBuffer> | null = null;

  async start(): Promise<void> {
    this.stream ??= await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const mime = pickMime();
    this.rec = new MediaRecorder(this.stream, mime ? { mimeType: mime, audioBitsPerSecond: 32_000 } : { audioBitsPerSecond: 32_000 });
    this.chunks = [];
    this.rec.ondataavailable = (e) => e.data.size && this.chunks.push(e.data);
    this.rec.start(1000);
    this.startedAt = performance.now();
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx ??= new AC();
      const src = this.ctx.createMediaStreamSource(this.stream);
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      src.connect(this.analyser);
      this.buf = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
    } catch {
      this.analyser = null;
    }
  }

  levels(bars = 12): number[] {
    if (!this.analyser || !this.buf) return Array(bars).fill(0.3);
    this.analyser.getByteFrequencyData(this.buf);
    const usable = Math.floor(this.buf.length * 0.6);
    const per = Math.max(1, Math.floor(usable / bars));
    const out: number[] = [];
    for (let i = 0; i < bars; i++) {
      let sum = 0;
      for (let j = 0; j < per; j++) sum += this.buf[i * per + j] ?? 0;
      out.push(Math.min(1, Math.max(0.12, sum / per / 160)));
    }
    return out;
  }

  stop(): Promise<Recording> {
    return new Promise((resolve, reject) => {
      const rec = this.rec;
      if (!rec) return reject(new Error("not recording"));
      rec.onstop = () => {
        const mime = rec.mimeType || pickMime() || "audio/webm";
        resolve({ blob: new Blob(this.chunks, { type: mime }), mime, durationMs: Math.round(performance.now() - this.startedAt) });
      };
      rec.stop();
    });
  }

  release() {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.ctx?.close().catch(() => {});
    this.ctx = null;
  }
}
