# claude • v0.58 host probes of the shipped artifacts (after ship.py step 8; the portable is not probed by ship.py).
# Probes the SHIPPED artifacts, not dist-desktop: the unpacked ZIP is extracted to _out/hostprobe-v058/ and the root
# portable EXE is run in place after its SHA-256 is checked against the receipt. Default sandbox (ELECTRON_DISABLE_SANDBOX
# removed from the environment), muted, hidden, offline (the probe build blocks the network and counts attempts).
import hashlib, json, os, re, subprocess, sys, time, zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[2]
out = root / '_out' / 'hostprobe-v058'
out.mkdir(parents=True, exist_ok=True)
rp = root / 'SHIP_RECEIPT_v0_58.md'   # written at ship step 9, after these probes: hashes are recorded now and cross-checked later
receipt = rp.read_text(encoding='utf8') if rp.exists() else ''
want = {m.group(1): m.group(2) for m in re.finditer(r'\| (\S+) \| \d+ \| ([0-9a-f]{64}) \|', receipt)}

def sha(p):
    with open(p, 'rb') as f: return hashlib.file_digest(f, 'sha256').hexdigest()

def pids():
    q = "(Get-CimInstance Win32_Process -Filter \"Name='Cold Return.exe'\").ProcessId"
    out = subprocess.run(['powershell', '-NoProfile', '-Command', q], capture_output=True, text=True).stdout
    return {int(x) for x in out.split() if x.strip().isdigit()}
before = pids()   # a Cold Return the player already has open is not the probe's (2026-12-21: Douglas's own v0.57 session)
env = {k: v for k, v in os.environ.items() if k != 'ELECTRON_DISABLE_SANDBOX'}
report = {'at': time.strftime('%Y-%m-%dT%H:%M:%S'), 'sandbox': 'default (ELECTRON_DISABLE_SANDBOX unset)', 'runs': {}}

def probe(name, exe, limit):
    path = (out / f'{name}-probe.json').resolve()
    if path.exists(): path.unlink()
    e = dict(env, COLD_PROBE=str(path))
    t0 = time.time()
    try:
        rc = subprocess.run([str(exe), '--probe', '--mute-audio'], env=e, timeout=limit, capture_output=True).returncode
    except subprocess.TimeoutExpired:
        rc = 'timeout'
    dt = round(time.time() - t0, 1)
    res = json.loads(path.read_text(encoding='utf8')) if path.exists() else None
    checks = res.get('checks', {}) if res else {}
    ok = bool(res and res.get('ok') and res.get('packaged') and res.get('marker') == 'COLD_PROBE_SUCCESS' and all(checks.values()))
    report['runs'][name] = {'exe': str(exe), 'exit': rc, 'seconds': dt, 'ok': ok, 'checks': f'{sum(checks.values())}/{len(checks)}',
                            'blockedNetCount': res.get('blockedNetCount') if res else None, 'appVersion': res.get('appVersion') if res else None}
    print(f'{name}: exit={rc} {dt}s ok={ok} checks={sum(checks.values())}/{len(checks)} blockedNet={report["runs"][name]["blockedNetCount"]} app={report["runs"][name]["appVersion"]}', flush=True)
    return ok

# 1. Shipped portable EXE: hash first.
exe = root / 'cold-return-v0_58-win64.exe'
h = sha(exe); report['portable_sha'] = h; report['portable_sha_match'] = (h == want[exe.name]) if exe.name in want else None
print('portable sha256 match:', report['portable_sha_match'], flush=True)
# 2. Shipped unpacked ZIP: hash, extract once, probe.
z = root / 'cold-return-v0_58-win-unpacked.zip'
hz = sha(z); report['unpacked_zip_sha'] = hz; report['unpacked_zip_sha_match'] = (hz == want[z.name]) if z.name in want else None
print('unpacked zip sha256 match:', report['unpacked_zip_sha_match'], flush=True)
dest = out / 'unpacked'
if not (dest / 'Cold Return.exe').exists():
    with zipfile.ZipFile(z) as zf: zf.extractall(dest)
cands = list(dest.rglob('Cold Return.exe'))
assert cands, 'Cold Return.exe not found in the unpacked ZIP'
a = probe('unpacked', cands[0], 150)
b = probe('portable', exe, 300)
time.sleep(2)
report['left_running'] = sorted(pids() - before)
report['preexisting_untouched'] = sorted(before)
report['ok'] = a and b and report['portable_sha_match'] is not False and report['unpacked_zip_sha_match'] is not False and not report['left_running']
(out / 'HOSTPROBE.json').write_text(json.dumps(report, indent=1), encoding='utf8')
print('HOSTPROBE', 'PASS' if report['ok'] else 'FAIL', '| left running:', report['left_running'], flush=True)
sys.exit(0 if report['ok'] else 1)
