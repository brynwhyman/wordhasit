import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { env } from "./env";

/**
 * Audio storage behind one small interface. Supabase Storage in production
 * (private bucket, service-role key on the server only), local files in dev.
 */
export interface Storage {
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  get(key: string): Promise<{ body: Buffer; contentType: string } | null>;
  removePrefix(prefix: string): Promise<void>;
}

class LocalStorage implements Storage {
  private root = path.resolve(process.cwd(), env.localStorageDir);
  private file(key: string) {
    const p = path.resolve(this.root, key);
    if (!p.startsWith(this.root + path.sep)) throw new Error("Bad storage key");
    return p;
  }
  async put(key: string, body: Buffer, contentType: string) {
    const p = this.file(key);
    await fs.mkdir(path.dirname(p), { recursive: true });
    await fs.writeFile(p, body);
    await fs.writeFile(p + ".type", contentType);
  }
  async get(key: string) {
    try {
      const p = this.file(key);
      const [body, contentType] = await Promise.all([fs.readFile(p), fs.readFile(p + ".type", "utf8").catch(() => "application/octet-stream")]);
      return { body, contentType };
    } catch {
      return null;
    }
  }
  async removePrefix(prefix: string) {
    await fs.rm(this.file(prefix), { recursive: true, force: true });
  }
}

class SupabaseStorage implements Storage {
  constructor(private url: string, private key: string, private bucket: string) {}
  private headers(extra: Record<string, string> = {}) {
    return { Authorization: `Bearer ${this.key}`, apikey: this.key, ...extra };
  }
  async put(key: string, body: Buffer, contentType: string) {
    const res = await fetch(`${this.url}/storage/v1/object/${this.bucket}/${encodeURI(key)}`, {
      method: "POST",
      headers: this.headers({ "Content-Type": contentType, "x-upsert": "true" }),
      body: new Uint8Array(body),
    });
    if (!res.ok) throw new Error(`Storage upload failed: ${res.status} ${await res.text()}`);
  }
  async get(key: string) {
    const res = await fetch(`${this.url}/storage/v1/object/${this.bucket}/${encodeURI(key)}`, { headers: this.headers() });
    if (!res.ok) return null;
    return { body: Buffer.from(await res.arrayBuffer()), contentType: res.headers.get("content-type") ?? "application/octet-stream" };
  }
  async removePrefix(prefix: string) {
    // List then delete; Supabase has no recursive delete.
    const list = await fetch(`${this.url}/storage/v1/object/list/${this.bucket}`, {
      method: "POST",
      headers: this.headers({ "Content-Type": "application/json" }),
      body: JSON.stringify({ prefix, limit: 1000 }),
    });
    if (!list.ok) throw new Error(`Storage list failed: ${list.status}`);
    const items = (await list.json()) as { name: string; id: string | null }[];
    const files: string[] = [];
    for (const item of items) {
      if (item.id) files.push(`${prefix}/${item.name}`);
      else await this.removePrefix(`${prefix}/${item.name}`);
    }
    if (files.length) {
      const del = await fetch(`${this.url}/storage/v1/object/${this.bucket}`, {
        method: "DELETE",
        headers: this.headers({ "Content-Type": "application/json" }),
        body: JSON.stringify({ prefixes: files }),
      });
      if (!del.ok) throw new Error(`Storage delete failed: ${del.status}`);
    }
  }
}

let instance: Storage | null = null;
export function storage(): Storage {
  instance ??=
    env.supabaseUrl && env.supabaseServiceKey
      ? new SupabaseStorage(env.supabaseUrl, env.supabaseServiceKey, env.supabaseBucket)
      : new LocalStorage();
  return instance;
}

export function audioKey(projectId: string, contributionId: string, answerId: string, mime: string): string {
  const ext = mime.includes("mp4") || mime.includes("m4a") ? "m4a" : mime.includes("ogg") ? "ogg" : mime.includes("wav") ? "wav" : "webm";
  return `projects/${projectId}/${contributionId}/${answerId}.${ext}`;
}
