---
name: Warm Editorial Artifact
colors:
  surface: '#fff8f3'
  surface-dim: '#e6d8c5'
  surface-bright: '#fff8f3'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#fff2e2'
  surface-container: '#fbecd9'
  surface-container-high: '#f5e6d3'
  surface-container-highest: '#efe0cd'
  on-surface: '#221a0f'
  on-surface-variant: '#54433a'
  inverse-surface: '#372f22'
  inverse-on-surface: '#feefdb'
  outline: '#877369'
  outline-variant: '#dac2b6'
  surface-tint: '#934b19'
  primary: '#6c2f00'
  on-primary: '#ffffff'
  primary-container: '#8b4513'
  on-primary-container: '#ffc29f'
  inverse-primary: '#ffb68c'
  secondary: '#3f6377'
  on-secondary: '#ffffff'
  secondary-container: '#c0e5fd'
  on-secondary-container: '#43677c'
  tertiary: '#72291a'
  on-tertiary: '#ffffff'
  tertiary-container: '#90402f'
  on-tertiary-container: '#ffc0b3'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffdbc9'
  primary-fixed-dim: '#ffb68c'
  on-primary-fixed: '#321200'
  on-primary-fixed-variant: '#753401'
  secondary-fixed: '#c4e7ff'
  secondary-fixed-dim: '#a7cbe3'
  on-secondary-fixed: '#001e2c'
  on-secondary-fixed-variant: '#264b5f'
  tertiary-fixed: '#ffdad3'
  tertiary-fixed-dim: '#ffb4a4'
  on-tertiary-fixed: '#3e0500'
  on-tertiary-fixed-variant: '#7a2f1f'
  background: '#fff8f3'
  on-background: '#221a0f'
  surface-variant: '#efe0cd'
  foreground-muted: '#71838E'
  border: '#BECAD1'
typography:
  display:
    fontFamily: Playfair Display
    fontSize: 56px
    fontWeight: '600'
    lineHeight: 64px
    letterSpacing: -0.02em
  display-mobile:
    fontFamily: Playfair Display
    fontSize: 38px
    fontWeight: '600'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Playfair Display
    fontSize: 40px
    fontWeight: '600'
    lineHeight: 48px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Playfair Display
    fontSize: 30px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Playfair Display
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-sm:
    fontFamily: Playfair Display
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.02em
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
    letterSpacing: 0em
  body-md:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: 0em
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0em
  label-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0em
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0em
  label-kicker:
    fontFamily: Inter
    fontSize: 10px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.25em
  tabular-counter:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
    letterSpacing: 0em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
  space-2xl: 3rem
  space-3xl: 4.5rem
  container-padding-mobile: 1.25rem
  container-padding-desktop: 2.5rem
  gutter: 1.5rem
---

## Brand & Style

This design system expresses an editorial, literary, and tactile persona. It pairs scholarly warmth with calculated structure, evoking the tactile luxury of printed broadsheets, archival journals, and curated catalog design.

The system targets audiences seeking clarity, unhurried depth, and distinguished intellectual presence. Interaction surfaces lean into subtle borders, parchment tones, and typographic authority over hyper-glossy synthetic interfaces.

## Colors

The palette grounds the interface in classic physical tones:
- **Background / Canvas (`#F5E6D3`):** Warm parchment linen serving as the neutral ground across all views.
- **Foreground (`#2E5266`):** Deep marine slate, offering high contrast and legibility without the harshness of pure synthetic black.
- **Foreground Muted (`#71838E`):** Soft stone blue for supporting metadata, subheadings, and secondary indicators.
- **Primary (`#8B4513`):** Rich saddle leather brown for signature calls-to-action, key wayfinding, and focal interactive elements.
- **Accent (`#E8846F`):** Terracotta coral for accents, micro-interactions, active alerts, and badge highlights.
- **Border (`#BECAD1`):** Muted slate line weight providing quiet definition between sections and interactive cards.

## Typography

Typography delivers a literary balance between expressive editorial serifs and functional, utilitarian sans-serif UI text:

- **Headings, Display, & Wordmark (`--font-heading`):** Mapped to `Playfair Display Variable` / `Playfair Display`. All heading tiers maintain a consistent weight of `600` (Semibold) with tight editorial tracking of `-0.02em`. Mobile alternatives scale down for viewport ergonomics while preserving the letter spacing.
- **Body, UI Text, & Descriptions (`--font-body`):** Mapped to `Inter Variable` / `Inter`. Set between `400` (Regular) and `500` (Medium) weights with neutral, unadjusted letter spacing for maximum legibility across paragraphs, descriptions, and controls.
- **Labels & Kickers (`label-kicker`):** Set in `Inter` at `10px`, weight `500`, uppercase styling, with expansive tracking (`0.2em` to `0.25em`) for category tags, section kickers, and archival markers.
- **Tabular Numerals & Counters (`tabular-counter`):** Rendered in `Inter` at `text-xs` (`12px`) with OpenType tabular figures enabled via `font-feature-settings: 'tnum'` to ensure clean vertical alignment across metrics, pricing tables, and counters.

## Layout & Spacing

The layout is grounded in a responsive editorial grid model:
- **Grid Structure:** 12-column responsive layout for desktop (`lg` and `xl`), 8-column for tablet (`md`), and 4-column for mobile (`sm`).
- **Margins & Gutters:** Base gutters are locked to `1.5rem` (`24px`). Outer margins scale from `1.25rem` (`20px`) on mobile viewports to `2.5rem` (`40px`) on desktop.
- **Vertical Rhythm:** Content follows an 8px modular baseline scale. Generous section headers and display hero regions leverage `space-2xl` and `space-3xl` gaps to mirror the pacing of printed broadsheets.

## Elevation & Depth

Visual hierarchy emphasizes tactile layering and delicate structural lines over heavy synthetic shadows:
- **Tonal & Border Layering:** Spatial separation is established primarily through 1px `#BECAD1` borders and tonal contrasts against the `#F5E6D3` canvas using clean white (`#FFFFFF`) or pale cream surface panels.
- **Ambient Tinted Shadows:** Floating elements such as dropdowns, popovers, and dialogs rely on soft, slate-tinted ambient depth: `0 4px 16px -2px rgba(46, 82, 102, 0.08), 0 2px 4px -1px rgba(46, 82, 102, 0.04)`.
- **Overlays:** Modal backdrops utilize a subdued translucent tint (`rgba(46, 82, 102, 0.35)`) paired with a light backdrop blur (`backdrop-blur-sm`).

## Shapes

The design system incorporates tailored, bookbound corners with a base roundedness specification of `rounded-md` (`0.375rem` / level `1` baseline adaptation):
- **Inputs, Buttons, & Tags:** Standard interactive elements use crisp, tailored corners (`rounded-md`, `0.375rem`).
- **Cards, Panels, & Dialogs:** Larger surfaces follow `rounded-md` up to `rounded-lg` (`0.5rem`) for cohesive framing.
- Continuous pill shapes (`rounded-full`) are reserved strictly for circular counter badges or icon-only buttons, preserving the angular, crafted character of physical book arts.

## Components

Components follow modern UI primitives adapted for this editorial aesthetic, integrated exclusively with **Feather icons**:

- **Buttons:**
  - *Primary:* Solid `#8B4513` fill, `#F5E6D3` text, `rounded-md`, Inter weight 500. Subtle brightness shift and gentle lift on hover.
  - *Secondary / Outline:* 1px border in `#BECAD1`, `#2E5266` text, transparent ground transitioning to a pale wash on hover.
  - *Accent / Destructive:* `#E8846F` styling for alerting triggers and warm emphasis.
  - *Icons:* Feather icons sized to `16px` or `18px`, aligned with `gap-2`.
- **Input Fields & Textareas:**
  - `#FFFFFF` or pale cream surface, 1px `#BECAD1` border, `#2E5266` value text, and `rounded-md`.
  - Focused states engage a crisp 1px ring and border in `#8B4513`. Placeholder text uses `#71838E`.
- **Cards & Content Panels:**
  - Elevated against `#F5E6D3` using white or off-white backings, framed by a continuous 1px `#BECAD1` outline with `rounded-md` styling and `1.5rem` internal padding.
  - Titles employ `Playfair Display` Semibold; supporting meta and text rely on `Inter`.
- **Chips, Kickers, & Badges:**
  - Category markers and kickers use uppercase `10px` `Inter` with `tracking-[0.25em]` and weight 500.
  - Micro status badges feature a 1px `#BECAD1` perimeter with `#F5E6D3` or soft `#E8846F` fills.
- **Checkboxes & Radios:**
  - Framed with 1px `#BECAD1` borders; active selection applies an `#8B4513` fill. Feather checkmark and dot glyphs are rendered in `#F5E6D3`.
- **Tabular Lists & Counters:**
  - Numerical counters, timestamps, and ledger data leverage `Inter` with `font-feature-settings: 'tnum'` (`tabular-nums`) and `text-xs` sizing to guarantee perfect column alignment.
  - Rows separated by delicate 1px `#BECAD1` borders with `#71838E` labels and `#2E5266` values.