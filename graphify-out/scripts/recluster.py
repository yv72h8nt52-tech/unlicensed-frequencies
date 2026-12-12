"""Re-cluster graphify-out/graph.json and regenerate GRAPH_REPORT.md.

Run after add_dom_links.py so the DOM-ID edges count towards communities,
the god-node ranking and the suggested questions. Community names come from
LABEL_RULES; a community with no anchor stays 'Community N'.
"""
import json, sys
from pathlib import Path

from graphify.analyze import god_nodes, suggest_questions, surprising_connections
from graphify.build import build_from_json
from graphify.cluster import cluster, score_all
from graphify.detect import detect
from graphify.export import to_json
from graphify.report import generate

ROOT = Path(sys.argv[1] if len(sys.argv) > 1 else '.').resolve()
OUT = ROOT / 'graphify-out'

# (community name, labels that anchor it): a community takes the first name
# whose anchors include one of its nodes. Several anchors per name, because
# clustering can move any single node between runs.
LABEL_RULES = [
    ('Brand Visual Assets', ['UF Banner 1500x500', 'UF Avatar (1000px)', 'UF Favicon (64px)']),
    ('Landing Page & Identity', ['index.html Landing Page', 'Hero Section (banner, headline, CTAs)']),
    ('Tuner Engine', ['initRadio()', 'tune()', 'radio.js']),
    ('Stations & Embeds', ['EMBED_PLAYER', 'stations', '#embed player container']),
    ('Station Data & Bootstrap', ['sourceOf()', 'data.js']),
    ('Signal Feedback UI', ['Radio Section (#radio)', '#signal 5-bar Signal Meter', '#static canvas',
                            'Signal Strength Formula (max(0, 1 - dist/0.6))']),
    ('GitHub Issue Templates', ['Bug Report Issue Template', 'Feature Request Issue Template']),
    ('Browser Checks', ['check.js', 'run()', 'openPage()']),
    ('Feature Specs', ['Spec: Shareable frequency links', 'shareable-frequency-links.md']),
    ('Frequencies & Players', ['Frequency 001: Vivre Sur Malavita (Spotify)', 'Spotify Embedded Player',
                               'SoundCloud Embedded Player']),
]

g = json.loads((OUT / 'graph.json').read_text(encoding='utf-8'))
for n in g['nodes']:
    n.pop('community', None); n.pop('community_name', None)
extraction = {'nodes': g['nodes'], 'edges': g['links'], 'hyperedges': g.get('hyperedges', []),
              'input_tokens': 0, 'output_tokens': 0}

G = build_from_json(extraction, root=str(ROOT), directed=False)
communities = cluster(G)
cohesion = score_all(G, communities)

labels, used = {}, set()
for cid, members in communities.items():
    present = {G.nodes[n].get('label') for n in members}
    name = next((nm for nm, anchors in LABEL_RULES if nm not in used and present & set(anchors)), f'Community {cid}')
    labels[cid] = name; used.add(name)

questions = suggest_questions(G, communities, labels)
if not to_json(G, communities, str(OUT / 'graph.json'), community_labels=labels, force=True):
    sys.exit('graph.json was not written')
report = generate(G, communities, cohesion, labels, god_nodes(G), surprising_connections(G, communities),
                  detect(ROOT), {'input': 0, 'output': 0}, str(ROOT), suggested_questions=questions)
(OUT / 'GRAPH_REPORT.md').write_text(report, encoding='utf-8')
(OUT / '.graphify_labels.json').write_text(json.dumps({str(k): v for k, v in labels.items()}), encoding='utf-8')
print(f'{G.number_of_nodes()} nodes, {G.number_of_edges()} edges, {len(communities)} communities: '
      + ', '.join(labels.values()))
