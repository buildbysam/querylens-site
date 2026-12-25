---
title: Design system
description: The Minimalist Elegance palette, typography, components and icons used by the QueryLens interface.
---

QueryLens has a single dark theme built on the Minimalist Elegance palette: jet black surfaces, silver text, blue slate borders and a coral accent. This site uses the same tokens.

## Colour tokens

The palette is defined once, in the `@theme` block of `src/global.css`. Each token is both a Tailwind utility and a CSS variable, for example `bg-surface` and `var(--color-surface)`. Tailwind's default palette is removed, so these are the only colours that exist and no hex value appears in JSX.

Every value below is a shade from the palette, with two exceptions. The palette has no green, amber or red, so the status colours keep their own values, and their backgrounds are mixed from them with `color-mix()`. A few tokens simply point at another token.

### Brand

| Token | Value | Used for |
| --- | --- | --- |
| `brand-100` | `#F9CDBA` | Light accent text on brand backgrounds |
| `brand-400` | `#EF8354` | Links, selected navigation text, the focus ring |
| `brand-500` | `#F29A75` | Bright accent |
| `brand-600` | `#EF8354` | Primary buttons |
| `brand-700` | `#F29A75` | Primary button hover |
| `brand-900` | `#3B1505` | Selected navigation background |

Primary buttons carry dark text, because white on coral only reaches 2.6:1. For the same reason the hover goes lighter rather than darker: dark text on `brand-600` is 7.0:1, and on `brand-700` it rises to 8.5:1.

### Surfaces

| Token | Value | Used for |
| --- | --- | --- |
| `app` | `#12141B` | Page background |
| `sidebar` | `#1B1E28` | Sidebar |
| `surface` | `#242735` | Cards and panels |
| `elevated` | `#2D3142` | Popovers and raised elements |
| `table-header`, `hover` | same as `elevated` | Table headers and hovered rows |
| `input` | same as `sidebar` | Form fields |

### Text and borders

| Token | Value | Used for |
| --- | --- | --- |
| `text-primary` | `#F2F2F2` | Body text and headings |
| `text-secondary` | `#BFC0C0` | Supporting text |
| `text-muted` | `#989A9A` | Hints and metadata |
| `text-inverse` | `#12141B` | Text on brand buttons |
| `border` | `#3F4A5C` | Inputs, popovers, secondary buttons |
| `border-subtle` | `#2F3745` | Cards and dividers |
| `border-focus` | same as `brand-400` | Focused fields |
| `border-hover` | `#687A99` | Hovered fields |

### Status

| Token | Colour | Background |
| --- | --- | --- |
| `success` | `#34D399` | 25% of the colour over `app` |
| `warning` | `#FBBF24` | 25% of the colour over `app` |
| `danger` | `#F87171` | 25% of the colour over `app` |
| `info` | `#B4BDCC` | 25% of the colour over `app` |
| `inactive` | same as `text-muted` | |

The backgrounds are the `success-bg`, `warning-bg`, `danger-bg` and `info-bg` tokens. The interface lays them over cards at 20 to 40% opacity, where every status colour reads at better than 4.5:1. Status colours are used only for status, never for decoration, and always together with a label.

### Charts

| Token | Value |
| --- | --- |
| `chart-1` | `#EF8354` |
| `chart-2` | `#8E9BB2` |
| `chart-3` | `#BFC0C0` |
| `chart-4` | `#F9CDBA` |
| `chart-5` | `#B4BDCC` |
| `chart-6` | `#71799E` |

Use the series in order. The dashboard's charts and ranked bars use them, and so do the diagrams on this site. A series that carries a status, such as sessions idle in a transaction, uses the status colour instead. Dark labels on `chart-6` reach only 4.3:1, so put labels for a sixth series outside the shape.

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
| `text-primary` on `surface` | 13.2:1 |
| `text-secondary` on `surface` | 8.1:1 |
| `text-muted` on `app` | 6.5:1 |
| `text-muted` on `surface` | 5.2:1 |
| `text-muted` on `elevated` | 4.6:1 |
| `brand-400` on `app` | 7.0:1 |
| `brand-400` on `brand-900` | 6.2:1 |
| `text-inverse` on `brand-600` | 7.0:1 |

Every text colour passes 4.5:1 on every surface, including `text-muted` on raised elements. Borders sit at about 2:1 against their background: they mark edges, and nothing depends on seeing them.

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

The mark is `public/images/querylens.webp`, with `querylens.png` as a fallback: a blue database and magnifier on a dark rounded tile. It still uses the previous palette's blue, not the current coral. It contains no wordmark. `LogoMark` renders the image in a `<picture>` element, and `Logo` adds the "QueryLens" wordmark next to it. The favicon is `public/favicon/favicon.png`.
