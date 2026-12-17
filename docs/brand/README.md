# Mila Auto brand icons

The icon pack Alex added on 2026-12-17 is in `icon-pack/` (the original is on Drive: `My Drive/Parts_Images/mila_auto_group_icon_pack`). It is the round "MA" mark from the "MILA Auto Group" logo.

## What is in the pack

| File | What it is |
|---|---|
| `mila-light.svg`, `mila-light-512.png` | Red "MA", light grey outline, grey ring, white square |
| `mila-dark.svg`, `mila-dark-512.png` | Red "MA", white outline, grey ring, black square |
| `mila-one_colour.svg`, `mila-one_colour-512.png` | White "MA" and white ring on red `#E1141C` |
| `preview-contact-sheet.png` | All three at 512 / 180 / 32 / 16 px |

The Drive folder also has 180, 32 and 16 px PNGs of each version. They are not copied here: the 180 one is in the site as `apple-icon.png`, and the small ones were replaced (see below).

Colours: red `#E1141C` (same as the site accent), black `#000000`, ring grey `#92999E`, outline grey `#C7CCD0`.

## Known issues with the pack

1. **The SVGs are not real vector logos.** "MA" is a `<text>` element in DejaVu Sans / Arial, so it looks different on every device and on machines without those fonts. Before printing (signs, stickers, uniforms) or handing the files to a designer, convert the letters to outlines (paths), e.g. in Figma: *Outline stroke* / *Flatten*.
2. **16 and 32 px are unreadable.** The ring takes the space and "MA" blurs into a smudge. For the browser tab I made a compact version: white "MA" on red, no ring, letters across the whole square (Arial Bold Italic, 16/32/48 px in `platform/src/app/favicon.ico`).
3. All PNGs are square with a solid background and no transparency. That is right for app icons, but a round mark with a transparent background is needed to put it on photos or on a coloured header.

## Where it is used on the site

| Place | File | Version |
|---|---|---|
| Browser tab (site and admin) | `platform/src/app/favicon.ico` | compact, no ring, 16/32/48 |
| iPhone home screen | `platform/src/app/apple-icon.png` | one colour, 180 |
| Android home screen / manifest | `platform/public/brand/icon-192.png`, `icon-512.png`, `src/app/manifest.ts` | one colour |
| Google business markup (JSON-LD `logo`) | `/brand/icon-512.png` | one colour |
| Admin tab | `payload.config.ts` `admin.meta.icons` | favicon.ico |

To change an icon, replace the file with the same name and size.

## Ideas for later

- Small round mark next to "MILA AUTO SERVICE" in the site header and footer (needs a transparent PNG or a path SVG).
- Preview image for links shared in WhatsApp, Facebook and iMessage (Open Graph, 1200×630): logo on a black background with a car photo.
- Profile picture for Google Business Profile, the eBay store, Facebook/Instagram, WhatsApp Business: `mila-one_colour-512.png`.
- Email and SMS signatures, PDF estimates and invoices.
- Watermark on part photos (the photos already carry a "Mila Auto" text stamp).
- Print: sign, stickers on sold cars and parts, uniforms (only after the letters are converted to outlines).
- Name check: the logo says "Mila Auto **Group**", the site says "Mila Auto **Service**". The owner should pick one name for the site and for Google.
