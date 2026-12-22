#!/usr/bin/env bash
shopt -s nullglob
export PATH="/usr/bin:/mingw64/bin:$PATH"
cd "$(dirname "$0")/.." || exit 2
OUT=${1:-_out/battery-v$(tr -d '.\r\n' < VERSION)}
mkdir -p "$OUT/.rc"
G="D:/DPS Phaser Projects/tools/gentle.py"
: > "$OUT/SUMMARY"
light=(syntax kernels music sims prosody watch archive)
heavy=(smoke)
if [ "$2" = "--only" ]; then
 shift 2; light=();heavy=()
 for i in "$@"; do if [ "$i" = smoke ]; then heavy+=(smoke); else light+=("$i"); fi; done
fi
TOTAL=$(("${#light[@]}"+"${#heavy[@]}"))
DONE=0
say(){ printf '%s\n' "$2" >> "$OUT/SUMMARY"; printf '\033[1;%sm%s\033[0m\n' "$1" "$2"; }
job(){
 case $1 in
 syntax) for f in live/watch/*.js live/src/*.js live/comet/*.js live/speech/*.js live/fauna/*.js live/space/*.js live/fleet/*.js live/council/*.js live/dice/*.js live/impact/*.js live/stray/*.js tools/*.mjs desktop/*.cjs; do node --check "$f" || return 1; done; echo 'JS syntax checked';;
 smoke) node tools/play.mjs;;
 archive) node tools/check_archive.mjs;;
 watch) node tools/watch/check.mjs;;
 prosody) python tools/prosody_parity.py && node --input-type=module -e "import * as p from './live/speech/prosody.js';import * as c from './live/fauna/clades.js';import * as st from './live/src/strategy.js';if(!(p.selfCheck()&&c.selfCheck()&&st.selfCheck()))process.exit(1);console.log('prosody plans, body plans and strategy tables self-check')" && echo 'prosody JS = Polyasset twin on every bank line; body plans, starbases, stratagems, moons';;
 *) node tools/check.mjs "$1";;
 esac
}
harvest(){
 wait "$2"
 local n=$1 rc
 rc=$(cat "$OUT/.rc/$n" 2>/dev/null || echo 1)
 DONE=$((DONE+1))
 say 34 "$n exit=$rc :: $(tail -n1 "$OUT/$n.log") ($DONE/$TOTAL)"
}
workers=$(python "$G" headroom --per-gb 1 --floor-gb 3 --most 4 | grep -E '^[1-4]$')
workers=${workers:-1}
for ((i=0;i<${#light[@]};i+=workers));do
  pids=(); names=()
  for n in "${light[@]:i:workers}";do
    (job "$n" > "$OUT/$n.log" 2>&1; echo $? > "$OUT/.rc/$n") &
    pids+=($!);names+=("$n")
  done
  for k in "${!names[@]}"; do harvest "${names[k]}" "${pids[k]}"; done
done
for n in "${heavy[@]}"; do
 say 31 "[PRE-NOTE: TIME-INTENSIVE] $n starting next (muted full campaign) ... (upcoming $((DONE+1))/$TOTAL)"
 python "$G" release > "$OUT/GENTLE.log"; cat "$OUT/GENTLE.log"
 (job "$n" > "$OUT/$n.log" 2>&1; echo $? > "$OUT/.rc/$n") &
 harvest "$n" "$!"
done
ok=$(grep -c ' exit=0 ::' "$OUT/SUMMARY")
bad=$(grep -cE ' exit=[1-9][0-9]* ::' "$OUT/SUMMARY")
say 34 "BATTERY DONE $ok ok / $bad not"
[ "$ok" = "$TOTAL" ]
