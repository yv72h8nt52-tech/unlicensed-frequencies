"""Add DOM-ID edges to graphify-out/graph.json.

graphify's AST pass follows imports and calls, not string lookups, so the
links between js/*.js and the index.html elements they fetch by id are
missing. This scans js/ for $('id') / querySelectorAll('.class') lookups and
adds a `references` edge from the enclosing function to the element node.
Safe to re-run: it rebuilds its own edges from the current code each time. Re-run after every graphify rebuild/update.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(sys.argv[1] if len(sys.argv) > 1 else '.').resolve()
GRAPH = ROOT / 'graphify-out' / 'graph.json'

# DOM selector -> graph node id (index.html element nodes)
TARGET = {
    'radio': 'index_radio_section', 'startBtn': 'index_startbtn', 'scanBtn': 'index_scanbtn',
    'toast': 'index_toast', 'stationList': 'index_stationlist', 'static': 'index_static_canvas',
    'soundBtn': 'index_soundbtn', 'tuner': 'index_tuner', 'dial': 'index_dial',
    'dialMarks': 'index_dial', 'needle': 'index_dial', 'signal': 'index_signal_meter',
    'embed': 'index_embed', 'openLink': 'index_openlink', '.app-btn': 'index_apps_section',
    'heroStations': 'index_hero', 'stationCount': 'index_about_section', 'soonCount': 'index_about_section',
    'freq': 'index_freq_readout', 'freqNum': 'index_freq_readout',
    'stationName': 'index_now_on', 'stationMeta': 'index_now_on',
}
NEW_NODES = [
    {'id': 'index_freq_readout', 'label': '#freq / #freqNum frequency readout', 'source_location': 'L62'},
    {'id': 'index_now_on', 'label': '#stationName / #stationMeta now-on panel', 'source_location': 'L79'},
]
LOOKUP = re.compile(r"""\$\('([\w-]+)'\)|getElementById\('([\w-]+)'\)|querySelectorAll\('(\.[\w-]+)'\)""")

g = json.loads(GRAPH.read_text(encoding='utf-8'))
nodes = {n['id']: n for n in g['nodes']}
radio_comm = nodes.get('index_radio_section', {})
for n in NEW_NODES:
    if n['id'] not in nodes:
        node = dict(n, file_type='document', source_file='index.html', _origin='semantic',
                    community=radio_comm.get('community'), community_name=radio_comm.get('community_name'))
        g['nodes'].append(node); nodes[n['id']] = node
        g['links'].append({'source': 'index_radio_section', 'target': n['id'], 'relation': 'references',
                           'confidence': 'EXTRACTED', 'confidence_score': 1.0, 'source_file': 'index.html',
                           'source_location': n['source_location'], 'weight': 1.0, '_origin': 'dom_links'})

# function spans per file from the graph's own AST nodes: (start_line, id), innermost wins
def spans(rel):
    fns = [(int(n['source_location'][1:]), n['id']) for n in g['nodes']
           if n.get('source_file') == rel and n.get('_callable') and n.get('source_location', '').startswith('L')]
    return sorted(fns)

def enclosing(rel, line, text_lines):
    best = None
    for start, nid in spans(rel):
        if start > line: break
        # find matching close brace for the function starting at `start`
        depth, end = 0, None
        for i in range(start - 1, len(text_lines)):
            depth += text_lines[i].count('{') - text_lines[i].count('}')
            if depth <= 0 and i >= start - 1 and '{' in ''.join(text_lines[start - 1:i + 1]):
                end = i + 1; break
        if end and start <= line <= end:
            best = nid  # later (inner) start wins
    module = rel.replace('/', '_').rsplit('.', 1)[0]
    return best or module

# `graphify update` can emit import targets under an absolute-path id
# (e.g. home_user_<repo>_js_ui) beside the real node (js_ui). Point those
# edges at the real node and drop the duplicate.
prefix = re.sub(r'\W', '_', str(ROOT).strip('/').lower()) + '_'
ghosts = {nid: nid[len(prefix):] for nid in nodes if nid.startswith(prefix) and nid[len(prefix):] in nodes}
if ghosts:
    for e in g['links']:
        e['source'] = ghosts.get(e['source'], e['source']); e['target'] = ghosts.get(e['target'], e['target'])
    seen, links = set(), []
    for e in g['links']:
        k = (e['source'], e['target'], e['relation'])
        if k not in seen: seen.add(k); links.append(e)
    g['links'] = links
    g['nodes'] = [n for n in g['nodes'] if n['id'] not in ghosts]
    for gid in ghosts: nodes.pop(gid)
    print(f'merged {len(ghosts)} absolute-path duplicate node(s): {sorted(ghosts)}')

# Drop DOM edges from earlier runs so lookups removed from the code don't linger.
g['links'] = [e for e in g['links'] if e.get('context') != 'dom_id']
have = {(e['source'], e['target'], e['relation']) for e in g['links']}
added = []
for js in sorted((ROOT / 'js').glob('*.js')):
    rel = js.relative_to(ROOT).as_posix()
    lines = js.read_text(encoding='utf-8').splitlines()
    for ln, text in enumerate(lines, 1):
        for m in LOOKUP.finditer(text):
            sel = next(x for x in m.groups() if x)
            tgt = TARGET.get(sel)
            if not tgt or tgt not in nodes:
                print(f'unmapped selector {sel!r} at {rel}:{ln}'); continue
            src = enclosing(rel, ln, lines)
            key = (src, tgt, 'references')
            if key in have: continue
            have.add(key)
            g['links'].append({'source': src, 'target': tgt, 'relation': 'references', 'confidence': 'EXTRACTED',
                               'confidence_score': 1.0, 'source_file': rel, 'source_location': f'L{ln}',
                               'context': 'dom_id', 'weight': 1.0, '_origin': 'dom_links'})
            added.append(f'{src} -> {tgt}  ({rel}:{ln} {sel})')

GRAPH.write_text(json.dumps(g, indent=2, ensure_ascii=False), encoding='utf-8')
print(f'{len(added)} DOM edges'); print('\n'.join(added))
