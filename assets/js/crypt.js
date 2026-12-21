// Shared by the site and tools/build.mjs. AES-GCM 256, key from PBKDF2-SHA-256, fresh salt and IV per item.
const ITER = 150000;
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (u) => btoa(Array.from(new Uint8Array(u), (c) => String.fromCharCode(c)).join(''));
const raw = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export const normalize = (s) => s.normalize('NFKD').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const answerKey = (code, answer) => `${normalize(code)}|${normalize(answer)}`;

async function key(secret, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(secret), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, base,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function seal(secret, value) {
  const s = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(secret, s), enc.encode(JSON.stringify(value)));
  return { s: b64(s), iv: b64(iv), d: b64(d) };
}
// Resolves to null when the secret is wrong.
export async function open(secret, box) {
  const k = await key(secret, raw(box.s));
  try {
    return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(box.iv) }, k, raw(box.d))));
  } catch { return null; }
}
