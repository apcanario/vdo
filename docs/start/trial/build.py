"""python3 build.py : makes ../suite-ways.html from body.html, page.html, the model and the tries"""
import json,re,subprocess,html,pathlib
D=pathlib.Path(__file__).parent;R=lambda f:(D/f).read_text()
js=lambda s:subprocess.run(['node','-e',s],cwd=D,capture_output=True,text=True,check=True).stdout
def tries(n):
    o={}
    for l in subprocess.run(['node','count.js',f'tries/round-{n}'],cwd=D,capture_output=True,text=True,check=True).stdout.splitlines():
        w,j=l[0],l[2:l.index('}')+1];o[w]=json.loads(j);o[w]['t']=l[l.index('}')+2:]
    return o
r1,r2=tries(1),tries(2);NAME={'A':'Way 1: one switch','B':'Way 2: each setting','C':'Way 3: tap the part'}
MX=max(max(r[w]['best']+r[w]['wrong'] for w in 'ABC') for r in (r1,r2))
def bar(w):
    o=f'<div class="bar"><b>{NAME[w]}</b>'
    for n,r in ((1,r1),(2,r2)):
        x=r[w];o+=f'<span class="s">Round {n}: {x["done"]} of 10 done, {x["wrong"]} extra touches</span><i><s style="width:{x["best"]/MX*100:.1f}%"></s><u style="left:{x["best"]/MX*100:.1f}%;width:{x["wrong"]/MX*100:.1f}%"></u></i>'
    return o+'</div>'
bars='<div class="bars">'+''.join(bar(w) for w in 'ABC')+'</div><p class="s">Green is the shortest path. Red is every touch more than that.</p>'
T=json.loads(js("const s=require('fs').readFileSync('thumb.js','utf8');console.log(JSON.stringify(eval(s.match(/const TASKS=(\\[[\\s\\S]*?\\]);\\nconst BEST/)[1]).map(t=>[t[0],t[1]])))"))
ex={w:[re.sub(r'\D','',q.split(':')[1]) for q in r2[w]['t'].split(' ') if ':' in q] for w in 'ABC'}
tasks='<table class="tb"><tr><td>Task</td><td>1</td><td>2</td><td>3</td></tr>'+''.join(f'<tr><td>{html.escape(t[1])} ({t[0]})</td>'+''.join(f'<td>{ex[w][i]}</td>' for w in 'ABC')+'</tr>' for i,t in enumerate(T))+'</table><p class="s">Extra touches in ways 1, 2 and 3.</p>'
md=(D/'../CONTROLS.md').read_text();total=re.search(r'Total: (\d+)',md)[1];tabs=''
for sec in md.split('\n## ')[1:]:
    h,b=sec.split('\n',1);rows=[[c.strip() for c in l.strip('|').split('|')] for l in b.splitlines() if l.startswith('|')][2:]
    tabs+=f'<details><summary>{h.split(" ")[0]}: {len(rows)} rows</summary><div><table class="tb"><tr><td>Today</td><td>Kind</td><td>Way 1</td></tr>'+''.join(f'<tr><td>{html.escape(r[0])}</td><td>{r[1]}</td><td>{html.escape(r[3])}</td></tr>' for r in rows)+'</table></div></details>'
note,reasons=json.loads(R('words.json'))
body=R('body.html')
for k,v in dict(simple=R('simple-try.html'),bars=bars,note=note,tasks=tasks,total=total,tables=tabs+'<p class="s">The list with all three ways is in the vault.</p>',reasons=''.join(f'<li>{x}</li>' for x in reasons)).items():body=body.replace('{{'+k+'}}',v)
code=R('model.js')+'\n'+R('draw.js')+'\n'+R('shell.js')+'\n'+R('strip.js')+'\n'+R('simple.js')+'\n'+R('tablet.js')
out=R('page.html').replace('/*PHONE*/',R('phone.css')+R('tablet.css')).replace('<!--BODY-->',body).replace('/*CODE*/',code)
assert '{{' not in body and '</script' not in code
(D/'../suite-ways.html').write_text(out);print(len(out),{w:(r1[w]['wrong'],r2[w]['wrong'],r2[w]['done']) for w in 'ABC'})
