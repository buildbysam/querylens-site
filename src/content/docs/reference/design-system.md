---
title: Design system
description: The Abyssal Blue palette, typography, components and icons used by the QueryLens interface.
---

QueryLens has a single dark theme called Abyssal Blue: deep navy surfaces, cool grey text and an ocean blue accent. This site uses the same tokens.

## Colour tokens

The palette is defined once, in the `@theme` block of `src/global.css`. Each token is both a Tailwind utility and a CSS variable, for example `bg-surface` and `var(--color-surface)`. Tailwind's default palette is removed, so these are the only colours that exist and no hex value appears in JSX.

A few tokens the interface needs are not separate colours. They are derived from the palette in `global.css` with `color-mix()` or by pointing at another token, so the hex values below are the whole palette.

### Brand

| Token | Value | Used for |
| --- | --- | --- |
| `brand-100` | `#C1EAF4` | Light accent text on brand backgrounds |
| `brand-400` | `#55B8D5` | Links, selected navigation text, the focus ring |
| `brand-500` | `#369DBD` | Bright accent |
| `brand-600` | `#287F9F` | Primary buttons |
| `brand-700` | `brand-600` darkened by 15% | Primary button hover |
| `brand-900` | `#17445B` | Selected navigation background |

The primary hover goes darker rather than lighter on purpose: white text on `brand-600` has a contrast ratio of 4.5:1, and darkening raises it to 5.9:1, while `brand-500` would drop it to 3.1:1.

### Surfaces

| Token | Value | Used for |
| --- | --- | --- |
| `app` | `#080D18` | Page background |
| `sidebar` | `#101A2A` | Sidebar |
| `surface` | `#19283B` | Cards and panels |
| `elevated` | `#22334A` | Popovers and raised elements |
| `table-header`, `hover` | same as `elevated` | Table headers and hovered rows |
| `input` | same as `sidebar` | Form fields |

### Text and borders

| Token | Value | Used for |
| --- | --- | --- |
| `text-primary` | `#EAF1F8` | Body text and headings |
| `text-secondary` | `#9AADC2` | Supporting text |
| `text-muted` | `#687D94` | Hints and metadata |
| `text-inverse` | `#FFFFFF` | Text on brand buttons |
| `border` | `#2B4058` | Inputs, popovers, secondary buttons |
| `border-subtle` | `#1D2C40` | Cards and dividers |
| `border-focus` | same as `brand-400` | Focused fields |
| `border-hover` | same as `text-muted` | Hovered fields |

### Status

| Token | Colour | Background |
| --- | --- | --- |
| `success` | `#34D399` | 25% of the colour over `app` |
| `warning` | `#FBBF24` | 25% of the colour over `app` |
| `danger` | `#F87171` | 25% of the colour over `app` |
| `info` | `#60A5FA` | 25% of the colour over `app` |
| `inactive` | same as `text-muted` | |

The backgrounds are the `success-bg`, `warning-bg`, `danger-bg` and `info-bg` tokens. Each status colour reads at better than 4.5:1 on its own background. Status colours are used only for status, never for decoration, and always together with a label.

### Charts

| Token | Value |
| --- | --- |
| `chart-1` | `#55B8D5` |
| `chart-2` | `#60A5FA` |
| `chart-3` | `#A78BFA` |
| `chart-4` | `#34D399` |
| `chart-5` | `#FBBF24` |
| `chart-6` | `#F472B6` |

Use the series in order. The interface has no charts today; the tokens are there so any future chart, and the diagrams on this site, share one set of colours.

### Common combinations

| Element | Classes |
| --- | --- |
| Primary button | `bg-brand-600 text-text-inverse hover:bg-brand-700` |
| Link | `text-brand-400` |
| Active navigation item | `bg-brand-900 text-brand-400` |
| Card | `bg-surface border border-border-subtle` |
| Input | `bg-input border border-border focus:border-border-focus` |

### Contrast

| Pair | Ratio |
| --- | --- |
| `text-primary` on `surface` | 13.1:1 |
| `text-secondary` on `surface` | 6.5:1 |
| `text-muted` on `app` | 4.6:1 |
| `text-muted` on `surface` | 3.5:1 |
| `brand-400` on `app` | 8.5:1 |
| `brand-400` on `brand-900` | 4.6:1 |
| White on `brand-600` | 4.5:1 |

`text-muted` is meant for secondary labels and metadata. On cards and raised surfaces it falls below 4.5:1, so do not use it for anything a user has to read to complete a task.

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

The mark is `public/images/querylens.webp`, with `querylens.png` as a fallback: a teal database and magnifier on a dark rounded tile. The artwork predates the Abyssal Blue palette and has not been recoloured. It contains no wordmark. `LogoMark` renders the image in a `<picture>` element, and `Logo` adds the "QueryLens" wordmark next to it. The favicon is `public/favicon/favicon.png`.
