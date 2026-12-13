# querylens-site

The website and documentation for [QueryLens](https://github.com/buildbysam/querylens), a self-hosted, read-only performance monitor for PostgreSQL. Built with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build).

Live at [querylens-site.pages.dev](https://querylens-site.pages.dev).

## Development

Requires Node.js 22 or later and pnpm.

```bash
pnpm install
pnpm dev        # http://localhost:4321
pnpm build      # static site in dist/
pnpm preview    # serve dist/ locally
```

## Layout

```text
src/
├── assets/
│   ├── querylens.webp     logo, copied from the application
│   ├── icons/             SVG icons, copied from the application
│   └── screenshots/       landing page screenshots (see its README)
├── components/            landing page sections and the dark-only theme overrides
├── content/docs/
│   ├── index.mdx          landing page
│   ├── getting-started/
│   ├── concepts/          "How it works"
│   ├── guides/
│   └── reference/
└── styles/theme.css       Midnight Teal mapped onto Starlight's variables
```

The sidebar order is set in `astro.config.mjs`. Diagrams are Mermaid code blocks, rendered in the browser by `astro-mermaid` with the same palette as the site.

## Screenshots

Drop PNG, JPG, WebP or AVIF files into `src/assets/screenshots/` and a Screenshots section appears on the landing page. Files are shown in name order, and the caption comes from the file name: `01-databases.png` becomes "Databases".

## Writing docs

- Describe what the code does. Every number, path and default should match the QueryLens source.
- Keep pages short and link to other pages instead of repeating them.
- Use tables for lists of options and Mermaid for flows.
