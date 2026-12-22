#!/usr/bin/env python
"""UnrealBuildTool for the UE5 twin, and its L3 receipt.

Builds ue5/ColdReturn.uproject (editor target, Win64 Development) with Build.bat, under the house
memory guard (-NoUBA -MaxParallelActions=2: UBA livelocks on 32 GB), then writes ue5/BUILD_RECEIPT_L3.txt
naming the kernel it compiled by sha256, so tools/ue5_check.mjs can tell a fresh receipt from a stale one.
Keep-forever: an older receipt is kept beside the new one (BUILD_RECEIPT_L3.prev-<stamp>.txt).

    python "D:/dps phaser projects/tools/gentle.py" run --preset ubt --release -- python tools/ue5_build.py
"""
import hashlib
import os
import shutil
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UE = os.path.join(HERE, "ue5")
MOD = "ColdReturn"
ENGINES = [r"C:\Program Files\Epic Games\UE_5.8", r"D:\Program Files\Epic Games\UE_5.8", r"D:\UE_5.8"]


def sha(p):
    return hashlib.sha256(open(p, "rb").read()).hexdigest()


def main():
    eng = next((e for e in ENGINES if os.path.exists(os.path.join(e, "Engine", "Build", "BatchFiles", "Build.bat"))), None)
    if not eng:
        print("UE5 FAIL: UE 5.8 not found"); return 1
    bat = os.path.join(eng, "Engine", "Build", "BatchFiles", "Build.bat")
    proj = os.path.join(UE, MOD + ".uproject")
    cmd = [bat, MOD + "Editor", "Win64", "Development", "-Project=" + proj, "-WaitMutex", "-NoUBA", "-MaxParallelActions=2"]
    print("UBT:", " ".join(f'"{c}"' if " " in c else c for c in cmd), flush=True)
    t0 = time.time()
    rc = subprocess.call(cmd)
    dur = time.time() - t0
    dll = os.path.join(UE, "Binaries", "Win64", f"UnrealEditor-{MOD}.dll")
    kc = os.path.join(UE, "Source", MOD, "Private", "orbit_kernel.c")
    ok = rc == 0 and os.path.exists(dll)
    rec = os.path.join(UE, "BUILD_RECEIPT_L3.txt")
    if os.path.exists(rec):
        shutil.copy2(rec, os.path.join(UE, "BUILD_RECEIPT_L3.prev-%d.txt" % int(os.path.getmtime(rec))))
    lines = ["L3" if ok else "FAILED", f"module={MOD}", "engine=5.8", f"rc={rc}", f"result={'Succeeded' if ok else 'Failed'}",
             f"duration_s={dur:.2f}", "command=" + " ".join(cmd), f"dll={dll}",
             f"dll_bytes={os.path.getsize(dll) if os.path.exists(dll) else 0}", f"dll_sha256={sha(dll) if os.path.exists(dll) else ''}",
             f"dll_mtime={time.strftime('%Y-%m-%dT%H:%M:%S', time.localtime(os.path.getmtime(dll))) if os.path.exists(dll) else ''}",
             f"kernel=ue5/Source/{MOD}/Private/orbit_kernel.c (byte-identical copy of tools/wasm/orbit_kernel.c; sha256={sha(kc)})",
             f"checked={time.strftime('%Y-%m-%dT%H:%M:%S')}"]
    open(rec, "w", encoding="utf-8").write("\n".join(lines) + "\n")
    print("\n".join(lines))
    print("UE5 BUILD", "OK" if ok else "FAIL", f"in {dur:.0f} s")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
