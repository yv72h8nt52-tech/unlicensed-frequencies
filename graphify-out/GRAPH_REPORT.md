# Graph Report - unlicensed-frequencies  (2026-12-12)

## Corpus Check
- Corpus is ~29,108 words - fits in a single context window. You may not need a graph.

## Summary
- 135 nodes · 240 edges · 8 communities
- Extraction: 87% EXTRACTED · 13% INFERRED · 0% AMBIGUOUS · INFERRED: 31 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Tuner Engine
- Stations & Embeds
- Brand Visual Assets
- Landing Page & Identity
- Browser Checks
- Feature Specs
- Frequencies & Players
- GitHub Issue Templates

## God Nodes (most connected - your core abstractions)
1. `initRadio()` - 23 edges
2. `tune()` - 13 edges
3. `Radio Section (#radio)` - 12 edges
4. `$` - 11 edges
5. `showPlaylist()` - 10 edges
6. `UF Banner 1500x500` - 10 edges
7. `isLive()` - 9 edges
8. `Spec: Shareable frequency links` - 8 edges
9. `index.html Landing Page` - 8 edges
10. `buildDial()` - 7 edges

## Surprising Connections (you probably didn't know these)
- `Arriving on a link` --references--> `sweepTo()`  [INFERRED]
  docs/specs/shareable-frequency-links.md → js/radio.js
- `toast()` --references--> `#toast status element`  [EXTRACTED]
  js/ui.js → index.html
- `The URL follows the dial` --references--> `showPlaylist()`  [INFERRED]
  docs/specs/shareable-frequency-links.md → js/radio.js
- `showPlaylist()` --references--> `#openLink (Open in Spotify)`  [EXTRACTED]
  js/radio.js → index.html
- `The URL follows the dial` --references--> `tune()`  [INFERRED]
  docs/specs/shareable-frequency-links.md → js/radio.js

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Radio tuner UI elements** — index_dial, index_tuner, index_signal_meter, index_static_canvas, index_embed, index_stationlist, index_soundbtn [EXTRACTED 1.00]
- **Tuning signal flow: position -> strength -> meter/static/audio/lock** — readme_hidden_range_input, readme_signal_strength, readme_lock_threshold, readme_static_canvas, readme_tuning_sound, readme_spotify_embed [EXTRACTED 1.00]
- **Unlicensed Frequencies brand identity asset set** — assets_brand_uf_banner_1500x500_banner, assets_brand_uf_mark_full_mark, assets_brand_uf_mark_glyph_glyph, assets_brand_uf_wordmark_light_wordmark, assets_brand_uf_mark_full_brand_palette [INFERRED 0.85]
- **GitHub issue templates** — _github_issue_template_bug_report_bug_report_template, _github_issue_template_custom_custom_issue_template, _github_issue_template_feature_request_feature_request_template [INFERRED 0.95]
- **UF Brand Identity Kit** — assets_brand_uf_avatar_1000_avatar, assets_brand_uf_banner_1500x500_banner, assets_brand_uf_favicon_64_favicon [INFERRED 0.95]

## Communities (8 total, 0 thin omitted)

### Community 0 - "Tuner Engine"
Cohesion: 0.16
Nodes (23): The URL follows the dial, #dial (scale, marks, needle), #embed player container, #freq / #freqNum frequency readout, #stationName / #stationMeta now-on panel, Radio Section (#radio), #signal 5-bar Signal Meter, #soundBtn (Tuning sound on) (+15 more)

### Community 1 - "Stations & Embeds"
Cohesion: 0.19
Nodes (18): createRadioAudio(), EMBED_PLAYER, FM_MAX, FM_MIN, frequencyFromHash(), hashFor(), numberOf(), soundcloudEmbed() (+10 more)

### Community 2 - "Brand Visual Assets"
Cohesion: 0.12
Nodes (21): UF Avatar (1000px), Brand Palette (black, cream, signal orange-red), U·F Monogram, UF Waveform Logo Mark, Audio Waveform and Pixel Spectrogram Motif, UF Banner 1500x500, Banner grey caption text, Dot-matrix noise field (+13 more)

### Community 3 - "Landing Page & Identity"
Cohesion: 0.13
Nodes (16): About Section (transmission copy, facts), Apps Section (placeholder app buttons), Hero Section (banner, headline, CTAs), Header Navbar (glyph + wordmark), index.html Landing Page, #scanBtn (Catch a random signal), #startBtn (Tune in), #toast status element (+8 more)

### Community 4 - "Browser Checks"
Cohesion: 0.19
Nodes (12): check(), { chromium, devices }, fs, openPage(), path, ROOT, run(), shareableLinks() (+4 more)

### Community 5 - "Feature Specs"
Cohesion: 0.17
Nodes (11): Arriving on a link, Behaviour, Done when, Goal, Hosting, Out of scope, Problem, Share button (+3 more)

### Community 6 - "Frequencies & Players"
Cohesion: 0.21
Nodes (11): #openLink (Open in Spotify), stations, EMBED_PLAYER flag, Frequency 001: Vivre Sur Malavita (Spotify), Frequency 002: Rokas Unlicensed Frequencies (Spotify), Frequency 003: Soundclouditious (SoundCloud likes), On Air Soon (placeholder frequency), Published claude.ai Artifact Copy (+3 more)

### Community 7 - "GitHub Issue Templates"
Cohesion: 0.33
Nodes (6): Bug Report Issue Template, Desktop / Smartphone Environment Details, Steps to Reproduce, Custom Issue Template, Alternatives Considered, Feature Request Issue Template

## Knowledge Gaps
- **17 isolated node(s):** `Banner grey caption text`, `Dot-matrix noise field`, `Scanline overlay`, `Tagline: A low-power transmission. No genre loyalty. No smooth landing.`, `U-F lettering` (+12 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 40 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `initRadio()` connect `Tuner Engine` to `Stations & Embeds`?**
  _High betweenness centrality (0.099) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `initRadio()` (e.g. with `revealResult()` and `scan()`) actually correct?**
  _`initRadio()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Banner grey caption text`, `Dot-matrix noise field`, `Scanline overlay` to the rest of the system?**
  _17 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Brand Visual Assets` be split into smaller, more focused modules?**
  _Cohesion score 0.12380952380952381 - nodes in this community are weakly interconnected._
- **Why does `Radio Section (#radio)` connect `Tuner Engine` to `Stations & Embeds`, `Landing Page & Identity`, `Frequencies & Players`?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
- **Should `Landing Page & Identity` be split into smaller, more focused modules?**
  _Cohesion score 0.1286549707602339 - nodes in this community are weakly interconnected._
- **Why does `Behaviour` connect `Feature Specs` to `Tuner Engine`?**
  _High betweenness centrality (0.092) - this node is a cross-community bridge._