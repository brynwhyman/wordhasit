import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { del, get, list, put } from "@vercel/blob";
import { env } from "./env";

/**
 * Audio storage behind one small interface. A private Vercel Blob store in
 * production (the token stays on the server), local files in dev.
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

/** Vercel Blob, private store. Reads and writes need the store's credentials, so nothing is reachable by URL. */
class VercelBlobStorage implements Storage {
  async put(key: string, body: Buffer, contentType: string) {
    await put(key, body, { access: "private", contentType, addRandomSuffix: false, allowOverwrite: true });
  }
  async get(key: string) {
    const res = await get(key, { access: "private", useCache: false });
    if (!res || res.statusCode !== 200) return null;
    return { body: Buffer.from(await new Response(res.stream).arrayBuffer()), contentType: res.blob.contentType };
  }
  async removePrefix(prefix: string) {
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: `${prefix}/`, cursor, limit: 1000 });
      if (page.blobs.length) await del(page.blobs.map((b) => b.url));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
  }
}

let instance: Storage | null = null;
export function storage(): Storage {
  instance ??=
    env.blobConfigured ? new VercelBlobStorage() : new LocalStorage();
  return instance;
}

export function audioKey(projectId: string, contributionId: string, answerId: string, mime: string): string {
  const ext = mime.includes("mp4") || mime.includes("m4a") ? "m4a" : mime.includes("ogg") ? "ogg" : mime.includes("wav") ? "wav" : "webm";
  return `projects/${projectId}/${contributionId}/${answerId}.${ext}`;
}
