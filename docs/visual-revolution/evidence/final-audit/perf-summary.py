import json,re,statistics
from pathlib import Path
p=Path('docs/visual-revolution/evidence/final-audit')
rows=[];heaps=[]
for i in range(1,4):
 b=(p/f'perf-{i}.log').read_bytes()
 s=b.decode('utf-16' if b.startswith(b'\xff\xfe') else 'utf-8-sig')
 for line in s.splitlines():
  a=[x.strip().strip("'") for x in line.split('\u2502')]
  if len(a)==9 and a[1].isdigit():
   rows.append(dict(run=i,label=a[2],throttle=a[3],id=a[4],fps=float(a[5]),busyPct=float(a[6]),longTasks=int(a[7])))
  if line.startswith('{"label"'):heaps.append(json.loads(line))
assert len(rows)==36,(len(rows),'performance still running or output format changed')
assert len(heaps)==3
summary=[]
for throttle,sim in sorted({(x['throttle'],x['id']) for x in rows}):
 a=[x for x in rows if (x['throttle'],x['id'])==(throttle,sim)];assert len(a)==3
 f=[x['fps'] for x in a]
 summary.append(dict(throttle=throttle,id=sim,samples=f,median=statistics.median(f),min=min(f),max=max(f),longTasks=sum(x['longTasks'] for x in a)))
report=dict(method='Three sequential current-build runs, same machine, headless Chromium/Edge, 1440x900, 500 ms warmup, 3 s per scene at 1x/4x; no historical before comparison',rows=rows,summary=summary,heaps=heaps)
(p/'perf-summary.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
for x in summary: print(x)
print('Heaps',heaps)
