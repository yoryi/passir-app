const KEY_STORE = "passir-local-key";

function bufToB64(buffer: ArrayBuffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)));
}

function b64ToBuf(value: string) {
  return Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
}

async function getKey() {
  const existing = localStorage.getItem(KEY_STORE);
  if (existing) {
    return crypto.subtle.importKey("raw", b64ToBuf(existing), "AES-GCM", false, ["encrypt", "decrypt"]);
  }
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
  const raw = await crypto.subtle.exportKey("raw", key);
  localStorage.setItem(KEY_STORE, bufToB64(raw));
  return key;
}

export async function encryptJson(value: unknown) {
  const key = await getKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(JSON.stringify(value));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);
  return `${bufToB64(iv.buffer)}.${bufToB64(cipher)}`;
}

export async function decryptJson<T>(payload: string): Promise<T> {
  const [ivPart, dataPart] = payload.split(".");
  const key = await getKey();
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64ToBuf(ivPart) }, key, b64ToBuf(dataPart));
  return JSON.parse(new TextDecoder().decode(plain)) as T;
}

export function clearLocalKey() {
  localStorage.removeItem(KEY_STORE);
}
