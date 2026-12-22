/**
 * Encrypted file vault (prototype).
 * Files are encrypted in the browser with AES-256-GCM before they are stored. The key is a
 * non-extractable CryptoKey kept in IndexedDB, so the file content never exists as plain text
 * in storage. In the full system the same idea is used with a key held by a key management
 * service, TLS in transit, and access limited to the lawyer chosen by the user.
 */
import { pairedUser, pairedFile } from "./paired";
const DB = "mlk-vault";
const FILES = "files";
const KEYS = "keys";
export const MAX_BYTES = 10 * 1024 * 1024;
export const ALGO = "AES-256-GCM";

export type VaultMeta = { fileId: string; size: number; mime: string; fp: string };

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore(FILES);
      r.result.createObjectStore(KEYS);
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
function tx<T>(db: IDBDatabase, store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((res, rej) => {
    const r = fn(db.transaction(store, mode).objectStore(store));
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

async function masterKey(db: IDBDatabase): Promise<CryptoKey> {
  const existing = await tx<CryptoKey | undefined>(db, KEYS, "readonly", (s) => s.get("master"));
  if (existing) return existing;
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  await tx(db, KEYS, "readwrite", (s) => s.put(key, "master"));
  return key;
}

const hex = (b: ArrayBuffer, n = 8) => [...new Uint8Array(b)].slice(0, n).map((x) => x.toString(16).padStart(2, "0")).join("");

export async function encryptAndStore(file: File): Promise<VaultMeta> {
  if (file.size > MAX_BYTES) throw new Error("This file is larger than 10 MB. Choose a smaller file.");
  const db = await open();
  const key = await masterKey(db);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, await file.arrayBuffer());
  const fp = hex(await crypto.subtle.digest("SHA-256", cipher), 6);
  const fileId = `f${Date.now()}${Math.random().toString(36).slice(2, 6)}`;
  await tx(db, FILES, "readwrite", (s) => s.put({ iv, cipher, mime: file.type || "application/octet-stream" }, fileId));
  return { fileId, size: file.size, mime: file.type || "application/octet-stream", fp };
}

export async function decryptToBlob(fileId: string): Promise<Blob> {
  if(pairedUser()?.role==="lawyer") return pairedFile(fileId);
  const db = await open();
  const key = await masterKey(db);
  const rec = await tx<{ iv: Uint8Array; cipher: ArrayBuffer; mime: string } | undefined>(db, FILES, "readonly", (s) => s.get(fileId));
  if (!rec) throw new Error("The encrypted file was not found on this device.");
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: rec.iv as BufferSource }, key, rec.cipher);
  return new Blob([plain], { type: rec.mime });
}

export async function removeFromVault(fileId: string) {
  const db = await open();
  await tx(db, FILES, "readwrite", (s) => s.delete(fileId));
}

export async function wipeVault() {
  const db = await open();
  await tx(db, FILES, "readwrite", (s) => s.clear());
}

export const fmtSize = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1048576).toFixed(1)} MB`);
