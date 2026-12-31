#!/usr/bin/env python3
"""Create deterministic readable node positions; no stale hardcoded node IDs."""
import json, textwrap, math
from pathlib import Path
ROOT=Path(__file__).parent
net=json.loads((ROOT/'data/network_edges.json').read_text())
props_by_brand={}
for e in net['edges']:
    props_by_brand.setdefault(e['sponsor'],set()).add(e['property'])
layouts={}
labels={}
for compact in (False, True):
    for all_ in (False,True):
        edges=[e for e in net['edges'] if all_ or len(props_by_brand[e['sponsor']])>1]
        props=[p for p in net['prop_order'] if any(e['property']==p for e in edges)]
        brands=sorted({e['sponsor'] for e in edges},key=lambda b:(-len(props_by_brand[b]),b))
        w=320 if compact else 1150
        # Parallel columns keep team and sponsor sides distinct; more columns on desktop.
        pc=1 if compact else 2
        bc=2 if compact else (4 if all_ else 3)
        pwidth=120 if compact else 390
        pitch=84 if compact else 102
        height=max(math.ceil(len(props)/pc),math.ceil(len(brands)/bc))*pitch+70
        pos={}
        for i,p in enumerate(props):
            pos['p:'+p]=[(i%pc+.5)*pwidth/pc,55+(i//pc)*pitch]
        for i,b in enumerate(brands):
            pos['s:'+b]=[pwidth+(i%bc+.5)*(w-pwidth)/bc,55+(i//bc)*pitch]
        key=('mobile' if compact else 'desktop')+('All' if all_ else 'Multi')
        layouts[key]={'w':w,'h':height,'pos':pos}
        for name in props+brands:
            labels[('m:' if compact else 'd:')+name]=textwrap.wrap(name,width=13 if compact else 24,break_long_words=True)[:3]
(ROOT/'data/network_layouts.json').write_text(json.dumps({'layouts':layouts,'labels':labels},ensure_ascii=False,separators=(',',':'))+'\n')
