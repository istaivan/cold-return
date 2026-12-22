// node tools/win/verify_asar.cjs [path/to/app.asar]
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const asar = require(require.resolve('@electron/asar', {
  paths: [root, path.resolve(root, '../LATE All AI Tools Allowed Jam #4 12-7-2026')],
}));

function verify(archive, source = root) {
  const expected = new Set(['VERSION']);
  function visit(dir) {
    for (const entry of fs.readdirSync(path.join(source, dir), { withFileTypes: true })) {
      const name = path.join(dir, entry.name);
      if (entry.isDirectory()) visit(name);
      else if (entry.isFile()) expected.add(name);
      else throw new Error('Unexpected source entry ' + name);
    }
  }
  visit('desktop');
  visit('live');
  const files = new Set(asar.listPackage(archive).map(p => path.normalize(p.replace(/^[/\\]+/, ''))));
  for (const name of files) {
    if (!/^(live|desktop)[/\\]/.test(name) || expected.has(name)) continue;
    if (!asar.statFile(archive, name, false).files) throw new Error('Stale file ' + name);
  }
  let bytes = 0;
  for (const name of expected) {
    if (!files.has(name)) throw new Error('Missing ' + name);
    const original = fs.readFileSync(path.join(source, name));
    if (!asar.extractFile(archive, name).equals(original)) throw new Error('Changed bytes in ' + name);
    bytes += original.length;
  }
  // Builder rewrites package.json, so compare its runtime fields separately.
  const pkg = JSON.parse(asar.extractFile(archive, 'package.json').toString());
  const local = JSON.parse(fs.readFileSync(path.join(source, 'package.json'), 'utf8'));
  const version = fs.readFileSync(path.join(source, 'VERSION'), 'utf8').trim();
  if (pkg.version !== version + '.0' || pkg.version !== local.version ||
      pkg.name !== local.name || pkg.main !== local.main) throw new Error('Package identity/version mismatch');
  for (const entry of [pkg.main, 'live/index.html', 'live/src/main.js']) {
    if (!expected.has(path.normalize(entry))) throw new Error('Missing entry point ' + entry);
  }
  return { version, files: expected.size, bytes };
}

if (require.main === module) {
  const archive = path.resolve(process.argv[2] || path.join(root, 'dist-desktop/win-unpacked/resources/app.asar'));
  try {
    const result = verify(archive);
    console.log('ASAR OK', JSON.stringify(result));
  } catch (err) {
    console.error('ASAR FAIL', err.message);
    process.exitCode = 1;
  }
}
module.exports = { verify };
