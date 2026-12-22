const path = require('node:path');

const origin = 'cold://game/';
const live = path.join(__dirname, '..', 'live');
const musicHosts = new Set([
  'open.spotify.com', 'soundcloud.com', 'tidal.com', 'www.tidal.com',
  'geo.music.apple.com', 'music.apple.com', 'music.amazon.com', 'www.amazon.com',
  'archive.org', 'imslp.org', 'www.gutenberg.org', 'www.mutopiaproject.org',
]);

function musicLink(raw) {
  try {
    const url = new URL(raw);
    if (url.username || url.password || url.port || !musicHosts.has(url.hostname)) return null;
    // Older catalogue entries use plain HTTP for Tidal.
    if (url.protocol === 'http:' && url.hostname === 'www.tidal.com') url.protocol = 'https:';
    return url.protocol === 'https:' ? url.href : null;
  } catch { return null; }
}

function assetPath(raw) {
  if (!raw.startsWith(origin)) throw new Error('Unknown origin');
  const rel = decodeURIComponent(new URL(raw).pathname.slice(1)) || 'index.html';
  if (/[\\:\0]/.test(rel) || rel.split('/').includes('..')) throw new Error('Invalid path');
  const file = path.resolve(live, rel);
  const delta = path.relative(live, file);
  if (!delta || delta.startsWith('..') || path.isAbsolute(delta)) throw new Error('Outside live');
  return file;
}

function allPassed(checks) {
  return !!checks && typeof checks === 'object' && !Array.isArray(checks)
    && Object.keys(checks).length > 0 && Object.values(checks).every(value => value === true);
}

module.exports = { origin, assetPath, musicLink, allPassed };
