# Graph Report - unlicensed-frequencies  (2026-12-10)

## Corpus Check
- Corpus is ~25,209 words - fits in a single context window. You may not need a graph.

## Summary
- 101 nodes · 183 edges · 7 communities
- Extraction: 85% EXTRACTED · 15% INFERRED · 0% AMBIGUOUS · INFERRED: 27 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Tuner Engine
- Brand Visual Assets
- Landing Page & Identity
- Stations & Embeds
- Signal Feedback UI
- Station Data & Bootstrap
- GitHub Issue Templates

## God Nodes (most connected - your core abstractions)
1. `initRadio()` - 19 edges
2. `tune()` - 12 edges
3. `$` - 11 edges
4. `Radio Section (#radio)` - 11 edges
5. `UF Banner 1500x500` - 10 edges
6. `isLive()` - 9 edges
7. `index.html Landing Page` - 8 edges
8. `buildDial()` - 7 edges
9. `showPlaylist()` - 7 edges
10. `toast()` - 7 edges

## Surprising Connections (you probably didn't know these)
- `tune()` --references--> `#freq / #freqNum frequency readout`  [EXTRACTED]
  js/radio.js → index.html
- `tune()` --references--> `#stationName / #stationMeta now-on panel`  [EXTRACTED]
  js/radio.js → index.html
- `toast()` --references--> `#toast status element`  [EXTRACTED]
  js/ui.js → index.html
- `renderCounts()` --references--> `About Section (transmission copy, facts)`  [EXTRACTED]
  js/main.js → index.html
- `renderCounts()` --references--> `Hero Section (banner, headline, CTAs)`  [EXTRACTED]
  js/main.js → index.html

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Radio tuner UI elements** — index_dial, index_tuner, index_signal_meter, index_static_canvas, index_embed, index_stationlist, index_soundbtn [EXTRACTED 1.00]
- **Tuning signal flow: position -> strength -> meter/static/audio/lock** — readme_hidden_range_input, readme_signal_strength, readme_lock_threshold, readme_static_canvas, readme_tuning_sound, readme_spotify_embed [EXTRACTED 1.00]
- **Unlicensed Frequencies brand identity asset set** — assets_brand_uf_banner_1500x500_banner, assets_brand_uf_mark_full_mark, assets_brand_uf_mark_glyph_glyph, assets_brand_uf_wordmark_light_wordmark, assets_brand_uf_mark_full_brand_palette [INFERRED 0.85]
- **GitHub issue templates** — _github_issue_template_bug_report_bug_report_template, _github_issue_template_custom_custom_issue_template, _github_issue_template_feature_request_feature_request_template [INFERRED 0.95]
- **UF Brand Identity Kit** — assets_brand_uf_avatar_1000_avatar, assets_brand_uf_banner_1500x500_banner, assets_brand_uf_favicon_64_favicon [INFERRED 0.95]

## Communities (7 total, 0 thin omitted)

### Community 0 - "Tuner Engine"
Cohesion: 0.23
Nodes (19): #dial (scale, marks, needle), #stationList frequency buttons, #tuner range input (87.5-108), createRadioAudio(), isLive(), radio, renderCounts(), buildDial() (+11 more)

### Community 1 - "Brand Visual Assets"
Cohesion: 0.12
Nodes (21): UF Avatar (1000px), Brand Palette (black, cream, signal orange-red), U·F Monogram, UF Waveform Logo Mark, Audio Waveform and Pixel Spectrogram Motif, UF Banner 1500x500, Banner grey caption text, Dot-matrix noise field (+13 more)

### Community 2 - "Landing Page & Identity"
Cohesion: 0.13
Nodes (16): About Section (transmission copy, facts), Apps Section (placeholder app buttons), Hero Section (banner, headline, CTAs), Header Navbar (glyph + wordmark), index.html Landing Page, #scanBtn (Catch a random signal), #startBtn (Tune in), #toast status element (+8 more)

### Community 3 - "Stations & Embeds"
Cohesion: 0.19
Nodes (12): #openLink (Open in Spotify), EMBED_PLAYER, stations, EMBED_PLAYER flag, Frequency 001: Vivre Sur Malavita (Spotify), Frequency 002: Rokas Unlicensed Frequencies (Spotify), Frequency 003: Soundclouditious (SoundCloud likes), On Air Soon (placeholder frequency) (+4 more)

### Community 4 - "Signal Feedback UI"
Cohesion: 0.20
Nodes (10): #embed player container, #freq / #freqNum frequency readout, #stationName / #stationMeta now-on panel, Radio Section (#radio), #signal 5-bar Signal Meter, #soundBtn (Tuning sound on), #static canvas, revealResult() (+2 more)

### Community 5 - "Station Data & Bootstrap"
Cohesion: 0.43
Nodes (6): FM_MAX, FM_MIN, soundcloudEmbed(), sourceOf(), spotifyEmbed(), spotifyUrl()

### Community 6 - "GitHub Issue Templates"
Cohesion: 0.33
Nodes (6): Bug Report Issue Template, Desktop / Smartphone Environment Details, Steps to Reproduce, Custom Issue Template, Alternatives Considered, Feature Request Issue Template

## Knowledge Gaps
- **16 isolated node(s):** `Banner grey caption text`, `Dot-matrix noise field`, `Scanline overlay`, `Tagline: A low-power transmission. No genre loyalty. No smooth landing.`, `U-F lettering` (+11 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 21 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Radio Section (#radio)` connect `Signal Feedback UI` to `Tuner Engine`, `Landing Page & Identity`, `Stations & Embeds`?**
  _High betweenness centrality (0.145) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `initRadio()` (e.g. with `revealResult()` and `scan()`) actually correct?**
  _`initRadio()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Banner grey caption text`, `Dot-matrix noise field`, `Scanline overlay` to the rest of the system?**
  _16 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Brand Visual Assets` be split into smaller, more focused modules?**
  _Cohesion score 0.12380952380952381 - nodes in this community are weakly interconnected._
- **Why does `index.html Landing Page` connect `Landing Page & Identity` to `Signal Feedback UI`?**
  _High betweenness centrality (0.113) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `UF Banner 1500x500` (e.g. with `Brand Palette (black, cream, signal orange-red)` and `UF brand palette (#0A0A0B, #ECE6D8, #FF5A36)`) actually correct?**
  _`UF Banner 1500x500` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `Landing Page & Identity` be split into smaller, more focused modules?**
  _Cohesion score 0.1286549707602339 - nodes in this community are weakly interconnected._