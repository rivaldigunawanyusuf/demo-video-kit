# Visual Design System: "Precision Swiss Blueprint"

A sharp, editorial motion design language built for technical software demos that avoids generic AI-generated "slop" aesthetics.

> This style is for the walkthrough track. An ad takes its style from the product and its audience, see [creative-ads.md](creative-ads.md).

---

## 1. Non-Negotiable Visual Rules

1. **Branded Frame-0 Cover:** Frame `0` (the default thumbnail on YouTube and video players) must display your product logo, bold wordmark, and crisp one-line descriptor at **`opacity: 1`**. Never fade Beat 1 in from black, and never open with floating numbers alone.
2. **Zero Rounded Capsule Pills on Text:** Ban `borderRadius: 9999` pills for chapter headers, status badges, callouts, and footer metadata strips. Use sharp architectural geometry (`borderRadius: 0` to `4px`) and structural borders/hairlines instead.
3. **Disciplined 6-Token Palette (No Dark-Navy + Teal/Mint Cliché):** Avoid translucent green/teal/mint capsules over dark navy backgrounds. Assign clear semantic roles to crisp cobalt, platinum, indigo, champagne gold, and signal crimson.
4. **Zero Em-Dashes:** Use commas, colons, pipes (`|`), or parentheses instead of em-dash characters (`U+2014`) across headlines, captions, and overlays.
5. **High-Contrast Compact Captions:** Place verbatim captions centered near the bottom edge (`bottom: 24px` to `34px`) so product buttons remain visible above them. Keep captions hidden whenever no cue is active.

---

## 2. Default Color Tokens

| Token | Hex / Value | Role |
| :--- | :--- | :--- |
| **Obsidian Midnight** | `#080D18` | Master keynote canvas and vignette base |
| **Architectural Slate** | `rgba(15, 23, 42, 0.92)` | Rectangular plates, cards, telemetry flags, caption bar |
| **Hairline Border** | `rgba(226, 232, 240, 0.16)` | Structural dividers and rule lines |
| **Primary Type** | `#FFFFFF` / `#F8FAFC` | Headlines, product name, active readout text |
| **Muted Type** | `#CBD5E1` / `#94A3B8` | Supporting subtitles, sources, mono labels |
| **Cobalt Accent** | `#0C66E4` / `#2563EB` / `#60A5FA` / `#93C5FD` | Brand spine, verified checkmarks, progress bar, primary rules |
| **Semantic Signals** | Indigo `#A5B4FC`, Gold `#F59E0B`/`#FCD34D`, Crimson `#EF4444`/`#FCA5A5` | AI/graph accents, drift/warnings, violations/tamper alerts |

---

## 3. Signature Replacements for Rounded Capsule Pills

### A. Swiss Left-Spine Technical Callout (Replaces Red/Amber Pill)
```tsx
<div
  style={{
    position: 'relative',
    display: 'inline-flex',
    flexDirection: 'column',
    gap: 6,
    padding: '16px 26px',
    borderLeft: '4px solid #EF4444',
    borderTop: '1px solid rgba(255,255,255,0.12)',
    borderRight: '1px solid rgba(255,255,255,0.12)',
    borderBottom: '1px solid rgba(255,255,255,0.12)',
    borderRadius: '0 4px 4px 0',
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
  }}
>
  <div style={{ position: 'absolute', top: -1, right: -1, width: 8, height: 8, borderTop: '2px solid rgba(239,68,68,0.65)', borderRight: '2px solid rgba(239,68,68,0.65)' }} />
  <div style={{ fontFamily: MONO, fontSize: 13, letterSpacing: '0.12em', color: '#FCA5A5' }}>REFERENCE CODE</div>
  <div style={{ fontSize: 22, fontWeight: 700, color: '#FFFFFF' }}>Primary headline readout</div>
</div>
```

### B. Architectural Hairline Spec Strip (Replaces Footer Pill)
Bounded top and bottom by `1px` hairlines with `8px` corner ticks and vertical column dividers. Ideal for reveal and outro signatures (`DEPLOYMENT | DATA BOUNDARY | RELEASE` or `VERSION | LICENSE | REPOSITORY`).

### C. Broadcast Rectangular Chapter Index Plate (Top-Left Live Overlay)
`borderRadius: 4`, `borderLeft: '4px solid #0C66E4'`, logo icon + `1px` vertical divider + tabular monospace chapter number (`#93C5FD`) + uppercase chapter title (`#FFFFFF`). Rendered once on a persistent base overlay so it never blinks between subtitle cues.

### D. Sharp Right-Spine Telemetry Flag (Top-Right Live Overlay)
`borderRadius: 4`, `backgroundColor: 'rgba(15, 23, 42, 0.93)'`, `borderRight: '4px solid ' + tone.accent`. Uses a small square marker (`8x8`) or a crisp cobalt verified checkmark square (`16x16`, `borderRadius: 2`) instead of a bright full-fill green pill.

---

## 4. Seamless Dark-Glass 3D Icon Blending

When placing generated 3D icons on dark `#000000` backgrounds inside slate cards, wrap the card with `isolation: 'isolate'` and apply radial masking plus screen blend mode so rectangular edges disappear completely:

```tsx
const ICON_MASK = 'radial-gradient(circle at 50% 50%, #000 48%, transparent 72%)';

<Img
  src={staticFile('brand/icons/my_icon.png')}
  style={{
    width: 112,
    height: 112,
    mixBlendMode: 'screen',
    WebkitMaskImage: ICON_MASK,
    maskImage: ICON_MASK,
  }}
/>
```

---

## 5. Typography & Layout Rhythm

- **Sans stack:** `-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Helvetica Neue", sans-serif`
- **Mono stack:** `ui-monospace, "SF Mono", Menlo, Monaco, Consolas, monospace`
- Use `fontVariantNumeric: 'tabular-nums'` on counters, percentages, and chapter numbers so animated count-ups never jitter horizontally.
- Subtitle bar: `22px` to `23px`, weight `500`, `borderRadius: 4`, `borderBottom: '3px solid #0C66E4'`, max width `1440px` to `1540px`.

---

## 6. Anchor Covers, Single-Line URLs & Closing Citations

### A. Persistent Single-Line Repository URL
Display the repository or product URL on **all 3 anchor covers** (frame-0 opening lockup, hero reveal Beat 4, and closing card Beat 3). Always enforce `whiteSpace: 'nowrap'` and give the URL column sufficient width (`width: 1280px`, `flex: 2.25` on a 3-column strip) so long GitHub paths never break onto two lines.

### B. 3-Line Frame-0 Acronym Definition Callout
When introducing a domain acronym on frame `0`, use the Swiss Left-Spine Callout with three layers:
1. Small uppercase mono reference tag (for example `#1 REGULATION CITATION`).
2. Bold acronym expansion (for example `CAPA: Corrective & Preventive Action`).
3. Plain-English one-sentence explanation (`15px`, `#CBD5E1`) readable in under 3 seconds.

### C. Closing Citations & References Footer (`>= 8s` Dwell)
Place a sharp 2-column obsidian plate (`width: 1160px`, `borderRadius: 4`, `borderTop: '2px solid #60A5FA'`, `padding: '14px 22px'`) directly beneath the Beat 3 Hairline Spec Strip:
- Left column: **Empirical Research Citations** (authors, year, title, venue, DOI).
- Right column: **Standards & Regulatory References** (effective dates, clause numbers).
- Reserve `paddingBottom: 92px` on Beat 3 so the footer clears the bottom subtitle strip cleanly.

### D. Constellation Node Card Width
Size 4-node ecosystem constellation cards to **`width: 440px`** (centered at `x - 220`) so mono subtitle descriptions sit on a single crisp line without orphan word wraps.
