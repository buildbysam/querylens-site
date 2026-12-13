---
title: Design system
description: The Midnight Teal palette, typography, components and icons used by the QueryLens interface.
---

QueryLens has a single dark theme called Midnight Teal: deep navy surfaces, slate text and a teal accent. This site uses the same tokens.

## Colour tokens

The palette is defined once, in the `@theme` block of `src/global.css`. Each token is both a Tailwind utility and a CSS variable, for example `bg-surface` and `var(--color-surface)`. Tailwind's default palette is removed, so these are the only colours that exist and no hex value appears in JSX.

### Brand

| Token | Value | Used for |
| --- | --- | --- |
| `brand-100` | `#CCFBF1` | Light accents |
| `brand-400` | `#2DD4BF` | Links, selected navigation text |
| `brand-600` | `#0D9488` | Primary buttons, focus ring |
| `brand-700` | `#0F766E` | Primary button hover |
| `brand-900` | `#134E4A` | Selected navigation background |

### Surfaces

| Token | Value | Used for |
| --- | --- | --- |
| `app` | `#0B1120` | Page background |
| `sidebar` | `#0F172A` | Sidebar |
| `surface` | `#111827` | Cards and panels |
| `elevated` | `#1E293B` | Popovers and raised elements |
| `table-header`, `hover` | `#1E293B` | Table headers and hovered rows |
| `input` | `#0F172A` | Form fields |

### Text and borders

| Token | Value | Used for |
| --- | --- | --- |
| `text-primary` | `#F1F5F9` | Body text and headings |
| `text-secondary` | `#94A3B8` | Supporting text |
| `text-muted` | `#64748B` | Hints and metadata |
| `text-inverse` | `#FFFFFF` | Text on teal buttons |
| `border` | `#334155` | Inputs, popovers, secondary buttons |
| `border-subtle` | `#1E293B` | Cards and dividers |
| `border-focus` | `#0D9488` | Focused fields |
| `border-hover` | `#64748B` | Hovered fields |

### Status

| Token | Colour | Background |
| --- | --- | --- |
| `success` | `#22C55E` | `#14532D` |
| `warning` | `#F59E0B` | `#78350F` |
| `danger` | `#EF4444` | `#7F1D1D` |
| `info` | `#3B82F6` | `#1E3A8A` |
| `inactive` | `#64748B` | |

Status colours are used only for status, never for decoration, and always together with a label.

### Common combinations

| Element | Classes |
| --- | --- |
| Primary button | `bg-brand-600 text-text-inverse hover:bg-brand-700` |
| Link | `text-brand-400` |
| Active navigation item | `bg-brand-900 text-brand-400` |
| Card | `bg-surface border border-border-subtle` |
| Input | `bg-input border border-border focus:border-border-focus` |

Tailwind only scans `src/` and `public/js/` for class names (`@source` in `global.css`), so local and Docker builds produce the same CSS.

## Typography

The whole interface is set in **JetBrains Mono**, loaded from Google Fonts in weights 400, 500, 600 and 700. Both `--font-sans` and `--font-mono` point at it. Numeric columns use tabular figures so that values line up.

## Components

Every component is a typed function in `src/shared/views/components/`:

`Button`, `Input`, `PasswordInput`, `Select` and `Dropdown`, `StatusBadge`, `StatusDot`, `Card`, `DataTable`, `CodeBlock`, `Modal`, `Toast`, `EmptyState`, `Skeleton`, `SegmentedControl`, `Toggle`, `TimelineStrip`, `StatusBanner`, `Icon`, `Logo`, `MetricRow`, `TopBar`, `Sidebar`, `DatabasePill`, and `ClientScripts`, which renders the module script tags.

## Icons

Each icon is a standalone SVG in `public/images/icons/`: a 24 by 24 outline drawn with `stroke="currentColor"`, stroke width 1.8, round caps and joins. One component renders all of them:

```tsx
<Icon name="database" size={16} />
<Icon name="alert-triangle" size={32} class="text-warning" label="Warning" />
```

`Icon` reads every file listed in `ICON_NAMES` once at start up and inlines its paths in its own `<svg>`, so icons take the colour of the surrounding text. The default size is 20; 16 is used inline, 24 for larger controls and 32 for empty states and banners. Pass `label` when an icon carries meaning; otherwise it is hidden from assistive technology. Components that accept an icon take its name, as in `<Button icon="plus">`.

To add an icon, put `public/images/icons/<name>.svg` in place and add the name to `ICON_NAMES`.

## Logo

The mark is `public/images/querylens.webp`, with `querylens.png` as a fallback: a teal database and magnifier on a dark rounded tile. It contains no wordmark. `LogoMark` renders the image in a `<picture>` element, and `Logo` adds the "QueryLens" wordmark next to it. The favicon is `public/favicon/favicon.png`.
