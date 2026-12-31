# CivicScan design tokens (app + website, shared)

Clean Airbnb-like scheme, decided 2026-12-31. App source of truth:
`app/components/theme.ts` (repo path `components/theme.ts`). Website should
use identical values (CSS variables below).

| Token | Value | Use |
|---|---|---|
| bg | #FFFFFF | page background |
| bgWarm | #FAF7F2 | app screen / section background |
| surface | #F7F7F7 | subtle fills, chips |
| card | #FFFFFF | cards on bgWarm |
| ink | #222222 | primary text |
| secondary | #6A6A6A | secondary text |
| border | #DDDDDD | card/divider borders |
| borderStrong | #B0B0B0 | outlined buttons/inputs |
| accent | #0E7C7B | ONE accent: primary buttons, links, progress, selected |
| accentPressed | #0A5E5D | pressed/hover accent |
| accentTint | #E6F2F2 | selected/current row fill |
| onAccent | #FFFFFF | text on accent |
| success | #008A05 | done/verified |
| successTint | #EAF6EC | success fill |
| warning | #9A5B00 | weather/storage warnings (text) |
| warningTint | #FFF4E5 | warning card fill |
| danger | #C13515 | destructive confirm |
| recording | #E03131 | recording indicator ONLY, never accent |
| recordingTint | #FDECEC | recording indicator ring/fill |
| bannerDark | #222222 | driving next-turn banner (glanceability exception) |
| onDark | #FFFFFF | text on bannerDark |
| onDarkSecondary | rgba(255,255,255,0.85) | secondary text on bannerDark |

Shape/type: card radius 16px, buttons pill (999px), chips pill, inputs 12px;
subtle shadow `0 2px 12px rgba(0,0,0,0.06)`; clean system sans
(-apple-system / Inter fallback); title 26/32 weight 700 letter-spacing
-0.3px; heading 18/24 700; body 15/22; small 14/20; button 16/20 600.
Screen padding 24px, gap 16px, card padding 20px. Generous whitespace,
no gradients, no extra accent colors.

```css
:root{
  --bg:#FFFFFF; --bg-warm:#FAF7F2; --surface:#F7F7F7; --card:#FFFFFF;
  --ink:#222222; --secondary:#6A6A6A; --border:#DDDDDD; --border-strong:#B0B0B0;
  --accent:#0E7C7B; --accent-pressed:#0A5E5D; --accent-tint:#E6F2F2; --on-accent:#FFFFFF;
  --success:#008A05; --success-tint:#EAF6EC; --warning:#9A5B00; --warning-tint:#FFF4E5;
  --danger:#C13515; --recording:#E03131; --recording-tint:#FDECEC;
  --banner-dark:#222222; --on-dark:#FFFFFF; --on-dark-secondary:rgba(255,255,255,0.85);
  --radius-card:16px; --radius-button:999px; --radius-input:12px;
  --shadow:0 2px 12px rgba(0,0,0,0.06);
}
```
