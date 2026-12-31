# CivicScan design tokens (website + app)

Airbnb-clean, minimal: warm white, near-black text, ONE accent.
Accent = deep teal `#0F766E` (not coral: teal reads roads/government/
trust, pairs with recording-green, distinct brand). Contrast AA:
teal/white 5.5:1 both ways, text #222/white 15.9:1, muted #6A6A6A 5.9:1.

| Token | Value | App (RN) |
|---|---|---|
| bg | #FFFCF8 | backgroundColor |
| surface | #FFFFFF | card background |
| text | #222222 | primary text |
| muted | #6A6A6A | secondary text |
| border | #EBEBEB | hairline |
| borderStrong | #DDDDDD | input/secondary-button border |
| accent | #0F766E | primary button, active states |
| accentHover/Pressed | #115E59 | pressed |
| accentSoft | #E6F4F1 | badge/selected bg |
| danger | #B3261E | destructive |
| warn | #8A5A00 on #FFF4D6 | warnings |
| radius | 16 cards / 12 inputs / 999 pill buttons | borderRadius |
| shadow | 0 1px 2px 4% + 0 4px 16px 6% black | elevation 2 |
| spacing | 4/8/12/16/24/32 | same scale |
| type | system sans; H1 28/700 -2% tracking, H2 18/600, body 16, small 14 | same |

Rules: cards over tables where sensible; generous whitespace;
one accent only (status colors semantic, muted); pill buttons;
no extra panels/tabs beyond design doc. Website implementation:
`src/components/directions/directions.css` :root tokens. App branch
should mirror these values in its theme constants.
