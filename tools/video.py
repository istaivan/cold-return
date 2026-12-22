from pathlib import Path
import subprocess as sp,json
# Real time. Each screencast frame lasts until the next frame's own timestamp, so idle screens keep their true length.
# Use a continuous five minutes through the final decision, keeping the opening councils in session_raw.mkv.
# gameplay_60s.mp4 is a time-lapse of the whole take.
folder=Path('promo/v'+Path('VERSION').read_text().strip())
r=json.loads((folder/'phase_marks.json').read_text())
times=json.loads(Path('_out/frames/times.json').read_text())
assert r.get('realtime') and r['seconds']>=300 and len(times)==r['frames'],'needs a real-time take of at least five minutes'
def ff(*args):
 sp.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-n',*map(str,args)],check=True,timeout=600)
lst=Path('_out/frames/concat.txt')
rows=['ffconcat version 1.0']
for i,t in enumerate(times):
 rows+=[f'file {i:06d}.jpg',f'duration {max((times[i+1]-t) if i+1<len(times) else 1/24,.001):.6f}']
rows.append(f'file {len(times)-1:06d}.jpg')
lst.write_text('\n'.join(rows)+'\n')
span=times[-1]-times[0]
print({**{k:r[k] for k in ['frames','seconds']},'span':round(span,2)},flush=True)
assert span>=300,span
src=['-f','concat','-safe','0','-i',lst]
ff(*src,'-c:v','copy',folder/'session_raw.mkv')
start=max(0,span-300.5)
with (folder/'realtime_window.json').open('x',encoding='utf8') as f:
 json.dump(dict(source='session_raw.mkv',start_seconds=start,duration_seconds=300,speed=1,track='bgm01.opus'),f,indent=2)
for seconds in [300,60]:
 dst=folder/f'gameplay_{seconds}s.mp4'
 vf=f'trim=start={start:.6f},setpts=PTS-STARTPTS,fps=24,format=yuv420p' if seconds==300 else f'setpts=PTS*{seconds/span:.6f},fps=24,format=yuv420p'
 ff(*src,'-stream_loop','-1','-i','live/assets/music/bgm01.opus','-t',seconds,'-vf',vf,'-c:v','libx264','-threads',4,'-preset','veryfast','-profile:v','high','-level:v','4.0','-b:v','930k','-maxrate','1100k','-bufsize','2000k','-c:a','aac','-b:a','128k','-af',f'volume=0.4,afade=t=out:st={seconds-3}:d=3','-movflags','+faststart',dst)
 assert 1000000<dst.stat().st_size<50000000
 print(dst,dst.stat().st_size,'real time' if seconds==300 else f'time-lapse x{span/seconds:.1f}',flush=True)
sp.run(['python','tools/deck/pack.py',folder],check=True,timeout=180)
print('PROMO DONE',flush=True)
