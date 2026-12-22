// Headless contract test for packaging and URL handling. No Electron, speakers or player profile.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { assetPath, musicLink, allPassed, origin } = require('../../desktop/policy.cjs');
const { verify } = require('./verify_asar.cjs');
const root = path.resolve(__dirname, '../..');
const asar = require(require.resolve('@electron/asar', {
  paths: [root, path.resolve(root, '../LATE All AI Tools Allowed Jam #4 12-7-2026')],
}));

async function selfCheck() {
  const window = {};
  for (const db of ['musicdb.js', 'mididb.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(root, 'live', db), 'utf8'), { window });
  }
  const links = Object.values(window.COLD_MUSIC_DB).flatMap(track => Object.values(track.urls));
  links.push(...window.COLD_MIDI.map(track => track.source));
  assert(links.length > 0);
  for (const link of links) assert(musicLink(link)?.startsWith('https://'), link);
  for (const bad of ['file:///x', 'https://open.spotify.com.invalid/', 'https://x@tidal.com/', 'javascript:void(0)']) {
    assert.equal(musicLink(bad), null);
  }
  assert.equal(assetPath(origin + 'src/main.js?v=1'), path.join(root, 'live/src/main.js'));
  for (const bad of ['cold://elsewhere/x', origin + '..%2fVERSION', origin + '%5cfoo', origin + '%zz']) {
    assert.throws(() => assetPath(bad));
  }
  for (const invalid of [null, [], {}, { test: 1 }, { a: true, b: false }]) assert(!allPassed(invalid));
  assert(allPassed({ sim: true, assets: true }));

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cold-return-asar-'));
  const source = path.join(dir, 'game');
  const archive = path.join(dir, 'app.asar');
  try {
    fs.mkdirSync(path.join(source, 'live/src'), { recursive: true });
    fs.mkdirSync(path.join(source, 'desktop'));
    for (const file of ['VERSION', 'package.json', 'desktop/main.cjs', 'desktop/policy.cjs', 'live/index.html']) {
      fs.copyFileSync(path.join(root, file), path.join(source, file));
    }
    const main = path.join(source, 'live/src/main.js');
    fs.writeFileSync(main, 'export default 0');
    await asar.createPackage(source, archive);
    assert.equal(verify(archive, source).files, 5);
    fs.writeFileSync(main, 'export default 1');
    assert.throws(() => verify(archive, source), /Changed bytes/);
    fs.unlinkSync(main);
    assert.throws(() => verify(archive, source), /Stale file/);
    fs.writeFileSync(main, 'export default 0');
    fs.writeFileSync(path.join(source, 'live/new.js'), '');
    assert.throws(() => verify(archive, source), /Missing/);
  } finally {
    asar.uncache(archive);
    if (path.dirname(dir) === path.resolve(os.tmpdir()) && path.basename(dir).startsWith('cold-return-asar-')) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
  return { checks: { musicLinks: true, localAssets: true, verdict: true, asarParity: true }, links: links.length };
}

if (require.main === module) selfCheck().then(console.log).catch(err => { console.error(err); process.exitCode = 1; });
module.exports = { selfCheck };
