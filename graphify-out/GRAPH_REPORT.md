# Graph Report - unlicensed-frequencies  (2026-12-10)

## Corpus Check
- Corpus is ~24,909 words - fits in a single context window. You may not need a graph.

## Summary
- 95 nodes · 147 edges · 6 communities
- Extraction: 82% EXTRACTED · 18% INFERRED · 0% AMBIGUOUS · INFERRED: 26 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Radio JS Modules
- Brand Visual Assets
- Landing Page & Identity
- Stations & Embeds
- Tuner Dial & Signal
- GitHub Issue Templates

## God Nodes (most connected - your core abstractions)
1. `initRadio()` - 13 edges
2. `UF Banner 1500x500` - 10 edges
3. `$` - 8 edges
4. `index.html Landing Page` - 8 edges
5. `Radio Section (#radio)` - 8 edges
6. `sourceOf()` - 7 edges
7. `isLive()` - 6 edges
8. `tune()` - 6 edges
9. `toast()` - 6 edges
10. `stations (frequency list in js/data.js)` - 6 edges

## Surprising Connections (you probably didn't know these)
- `stations (frequency list in js/data.js)` --references--> `stations`  [EXTRACTED]
  README.md → js/data.js
- `EMBED_PLAYER flag` --references--> `EMBED_PLAYER`  [EXTRACTED]
  README.md → js/data.js
- `#embed player container` --implements--> `Spotify Embedded Player`  [INFERRED]
  index.html → README.md
- `#stationList frequency buttons` --shares_data_with--> `stations (frequency list in js/data.js)`  [INFERRED]
  index.html → README.md
- `#openLink (Open in Spotify)` --conceptually_related_to--> `EMBED_PLAYER flag`  [INFERRED]
  index.html → README.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Tuning signal flow: position -> strength -> meter/static/audio/lock** — readme_hidden_range_input, readme_signal_strength, readme_lock_threshold, readme_static_canvas, readme_tuning_sound, readme_spotify_embed [EXTRACTED 1.00]
- **Radio tuner UI elements** — index_dial, index_tuner, index_signal_meter, index_static_canvas, index_embed, index_stationlist, index_soundbtn [EXTRACTED 1.00]
- **GitHub issue templates** — _github_issue_template_bug_report_bug_report_template, _github_issue_template_custom_custom_issue_template, _github_issue_template_feature_request_feature_request_template [INFERRED 0.95]
- **Unlicensed Frequencies brand identity asset set** — assets_brand_uf_banner_1500x500_banner, assets_brand_uf_mark_full_mark, assets_brand_uf_mark_glyph_glyph, assets_brand_uf_wordmark_light_wordmark, assets_brand_uf_mark_full_brand_palette [INFERRED 0.85]
- **UF Brand Identity Kit** — assets_brand_uf_avatar_1000_avatar, assets_brand_uf_banner_1500x500_banner, assets_brand_uf_favicon_64_favicon [INFERRED 0.95]

## Communities (6 total, 0 thin omitted)

### Community 0 - "Radio JS Modules"
Cohesion: 0.22
Nodes (19): createRadioAudio(), FM_MAX, FM_MIN, isLive(), soundcloudEmbed(), sourceOf(), spotifyEmbed(), spotifyUrl() (+11 more)

### Community 1 - "Brand Visual Assets"
Cohesion: 0.12
Nodes (21): UF Avatar (1000px), Brand Palette (black, cream, signal orange-red), U·F Monogram, UF Waveform Logo Mark, Audio Waveform and Pixel Spectrogram Motif, UF Banner 1500x500, Banner grey caption text, Dot-matrix noise field (+13 more)

### Community 2 - "Landing Page & Identity"
Cohesion: 0.13
Nodes (16): About Section (transmission copy, facts), Apps Section (placeholder app buttons), Hero Section (banner, headline, CTAs), Header Navbar (glyph + wordmark), index.html Landing Page, #scanBtn (Catch a random signal), #startBtn (Tune in), #toast status element (+8 more)

### Community 3 - "Stations & Embeds"
Cohesion: 0.18
Nodes (13): #openLink (Open in Spotify), #stationList frequency buttons, EMBED_PLAYER, stations, EMBED_PLAYER flag, Frequency 001: Vivre Sur Malavita (Spotify), Frequency 002: Rokas Unlicensed Frequencies (Spotify), Frequency 003: Soundclouditious (SoundCloud likes) (+5 more)

### Community 4 - "Tuner Dial & Signal"
Cohesion: 0.20
Nodes (9): #dial (scale, marks, needle), #embed player container, Radio Section (#radio), #signal 5-bar Signal Meter, #soundBtn (Tuning sound on), #static canvas, #tuner range input (87.5-108), Static Noise Canvas (160x20, pixelated) (+1 more)

### Community 5 - "GitHub Issue Templates"
Cohesion: 0.33
Nodes (6): Bug Report Issue Template, Desktop / Smartphone Environment Details, Steps to Reproduce, Custom Issue Template, Alternatives Considered, Feature Request Issue Template

## Knowledge Gaps
- **18 isolated node(s):** `Steps to Reproduce`, `Desktop / Smartphone Environment Details`, `Custom Issue Template`, `Alternatives Considered`, `Tempo claude.ai Artifact (origin)` (+13 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 23 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Radio Section (#radio)` connect `Tuner Dial & Signal` to `Landing Page & Identity`, `Stations & Embeds`?**
  _High betweenness centrality (0.296) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `UF Banner 1500x500` (e.g. with `Brand Palette (black, cream, signal orange-red)` and `UF brand palette (#0A0A0B, #ECE6D8, #FF5A36)`) actually correct?**
  _`UF Banner 1500x500` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Steps to Reproduce`, `Desktop / Smartphone Environment Details`, `Custom Issue Template` to the rest of the system?**
  _18 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Brand Visual Assets` be split into smaller, more focused modules?**
  _Cohesion score 0.12380952380952381 - nodes in this community are weakly interconnected._
- **Why does `index.html Landing Page` connect `Landing Page & Identity` to `Tuner Dial & Signal`?**
  _High betweenness centrality (0.210) - this node is a cross-community bridge._
- **Should `Landing Page & Identity` be split into smaller, more focused modules?**
  _Cohesion score 0.1286549707602339 - nodes in this community are weakly interconnected._