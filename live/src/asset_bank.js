// Native PNG/JPEG/Ogg bytes in standard stored ZIP/PAX containers. Each bank
// is fetched on demand; no new media decoder and no change to the media itself.
const root = new URL('../', import.meta.url);
let index = null, indexPromise = null;
const cache = new Map(), pending = new Map();
const MAX_BYTES = 32 * 1024 * 1024;
let cacheBytes = 0;
export const bankStats = { requests: 0, hits: 0, fallback: 0, peakBytes: 0 };
const fetchBytes = async url => {
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`${response.status}: ${url}`);
  return response.arrayBuffer();
};
async function manifest() {
  if (!indexPromise) indexPromise = fetch(new URL('polyasset/native/index.json', root), { signal: AbortSignal.timeout(20000) })
    .then(r => { if (!r.ok) throw new Error('asset index missing'); return r.json(); })
    .then(j => { if (j.schema !== 1 || !j.files || !j.banks) throw new Error('asset index schema'); return (index = j); })
    .catch(() => null); // development and old full trees still use loose files
  return indexPromise;
}
async function bank(path) {
  if (cache.has(path)) { const b = cache.get(path); cache.delete(path); cache.set(path, b); bankStats.hits++; return b; }
  if (pending.has(path)) return pending.get(path);
  bankStats.requests++;
  const job = fetchBytes(new URL(path, root)).then(bytes => {
    cache.set(path, bytes); cacheBytes += bytes.byteLength;
    while (cacheBytes > MAX_BYTES && cache.size > 1) {
      const oldest = cache.keys().next().value;
      cacheBytes -= cache.get(oldest).byteLength; cache.delete(oldest);
    }
    bankStats.peakBytes = Math.max(bankStats.peakBytes, cacheBytes);
    return bytes;
  }).finally(() => pending.delete(path));
  pending.set(path, job); return job;
}
function relative(url) {
  const u = new URL(url, root);
  return u.href.startsWith(root.href) ? decodeURIComponent(u.href.slice(root.href.length)) : null;
}
export async function assetBytes(url) {
  const m = await manifest(), name = relative(url), entry = m?.files[name];
  if (entry) {
    try {
      const bytes = await bank(entry.bank);
      if (!Number.isSafeInteger(entry.offset) || entry.offset < 0 || entry.length < 0 || entry.offset + entry.length > bytes.byteLength) throw new Error('asset extent');
      return bytes.slice(entry.offset, entry.offset + entry.length);
    } catch (e) { bankStats.fallback++; }
  }
  return fetchBytes(url);
}
export async function assetURL(url) {
  const m = await manifest(), name = relative(url);
  if (!m?.files[name]) return url;
  const type = name.endsWith('.png') ? 'image/png' : 'image/jpeg';
  return URL.createObjectURL(new Blob([await assetBytes(url)], { type }));
}
export function releaseAssetURL(url) { if (String(url).startsWith('blob:')) URL.revokeObjectURL(url); }
export function selfCheck() {
  const fail = [];
  if (!index) fail.push('native asset index unavailable');
  if (bankStats.fallback) fail.push('native asset bank fallback: ' + bankStats.fallback);
  if (cacheBytes > MAX_BYTES + 2 * 1024 * 1024) fail.push('native asset cache exceeded bound');
  return fail;
}
export async function verifyAssets() {
  await manifest(); const fail = selfCheck();
  if (!index) return fail;
  for (const names of Object.values(index.banks)) for (const name of names) {
    const bytes = await assetBytes(new URL(name, root));
    const sha = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), x => x.toString(16).padStart(2, '0')).join('');
    if (sha !== index.files[name].sha256) fail.push('asset changed: ' + name);
    // Exercise each browser decoder as well as the byte contract.
    if (/\.(png|jpg)$/.test(name)) { const image = await createImageBitmap(new Blob([bytes])); image.close(); }
  }
  return fail.concat(selfCheck());
}
