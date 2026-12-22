#!/usr/bin/env python3
"""Cold Return v0.59 • tools/laugh.py — the sitcom crowd that laughs at a near miss, in each species' own sound.

Douglas: "the crowd making canned TV sitcom laughter find that audio source but also morph it with the established
alien sounds of their species". Sources: five public-domain and CC0 laughter recordings from Wikimedia Commons
(speech_src/laugh/CREDITS.md). They are trimmed to their laughing, staggered, spread in pitch and given a studio room,
which makes one crowd; that crowd is then morphed per voice, in the spirit of each species' speech chain in
Polyasset orate (deep and rough for beasts, buzzing for insects, trilling for birds, bubbling for ocean worlds,
bit-crushed for machines...). Output: live/speech/laugh/<voice>.opus, about four seconds each, plus crowd.opus.
"""
import subprocess, json
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'speech_src' / 'laugh', ROOT / 'live' / 'speech' / 'laugh'
OUT.mkdir(parents=True, exist_ok=True)
LAYERS = [('Laughter.ogg', 0, 1.00, 1.00), ('Bursting_out_laughing.ogg', 180, 0.95, 1.06), ('Laughter_and_clearing_voice.ogg', 380, 0.85, 0.94),
          ('Evil_laugh.ogg', 90, 0.80, 1.00), ('Laughter.ogg', 600, 0.70, 1.12), ('Bursting_out_laughing.ogg', 820, 0.60, 0.90), ('Evil_laughter.ogg', 1100, 0.35, 1.03)]
SPECIES = {
    'ice': 'asetrate=48000*1.12,aresample=48000,highpass=f=280,aecho=0.8:0.85:60|130:0.35|0.22',
    'ocean': 'lowpass=f=1900,aphaser=in_gain=0.7:out_gain=0.9:delay=3:decay=0.5:speed=0.6,aecho=0.8:0.75:45:0.45',
    'volcanic': 'asetrate=48000*0.82,aresample=48000,acrusher=bits=9:mix=0.35,lowpass=f=3200',
    'cloud': 'highpass=f=380,chorus=0.6:0.9:50|60:0.4|0.32:0.25|0.4:2|1.3,aecho=0.7:0.6:180:0.3',
    'beast': 'asetrate=48000*0.72,aresample=48000,tremolo=f=17:d=0.28,lowpass=f=2600',
    'insect': 'asetrate=48000*1.45,aresample=48000,flanger=delay=2:depth=4:speed=6,tremolo=f=38:d=0.5',
    'avian': 'asetrate=48000*1.33,aresample=48000,vibrato=f=9:d=0.45,highpass=f=350',
    'machine': 'acrusher=bits=6:mode=log:aa=1,flanger=delay=1:depth=2:speed=0.4,highpass=f=220',
    'crew': 'highpass=f=320,lowpass=f=3400,acrusher=bits=10:mix=0.2',   # the bridge hears it over comms
}

def ff(*args):
    subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-loglevel', 'error', '-y', *map(str, args)], check=True, timeout=300)

def crowd(dest):
    ins, parts = [], []
    for k, (f, delay, vol, rate) in enumerate(LAYERS):
        ins += ['-i', SRC / f]
        # cut leading silence, keep 4.2 s of laughing, pitch-spread, delay into the crowd
        parts.append(f'[{k}:a]aformat=sample_rates=48000:channel_layouts=mono,silenceremove=start_periods=1:start_threshold=-38dB,'
                     f'atrim=0:4.2,asetrate=48000*{rate},aresample=48000,volume={vol},adelay={delay}[l{k}]')
    mix = ''.join(f'[l{k}]' for k in range(len(LAYERS))) + f'amix=inputs={len(LAYERS)}:normalize=0,aecho=0.8:0.6:35|70:0.25|0.15,' \
          'afade=t=in:d=0.25,afade=t=out:st=3.4:d=1.1,atrim=0:4.6,loudnorm=I=-18:TP=-2[out]'
    ff(*ins, '-filter_complex', ';'.join(parts) + ';' + mix, '-map', '[out]', '-c:a', 'libopus', '-b:a', '48k', dest)

def main():
    base = OUT / 'crowd.opus'
    crowd(base)
    made = {'crowd': base.stat().st_size}
    for v, chain in SPECIES.items():
        d = OUT / f'{v}.opus'
        ff('-i', base, '-af', chain + ',atrim=0:4.6,loudnorm=I=-18:TP=-2', '-c:a', 'libopus', '-b:a', '48k', d)
        made[v] = d.stat().st_size
    (OUT / 'index.json').write_text(json.dumps({'voices': sorted(SPECIES), 'sources': 'speech_src/laugh/CREDITS.md'}, indent=1), encoding='utf8')
    print('LAUGH OK', json.dumps(made))

if __name__ == '__main__':
    main()
