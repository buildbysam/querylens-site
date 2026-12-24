// @ts-check
import starlight from '@astrojs/starlight';
import mermaid from 'astro-mermaid';
import { defineConfig } from 'astro/config';

// Minimalist Elegance, the palette used by the QueryLens application itself. Mermaid needs literal
// colours, so these mirror the --ql-* tokens in src/styles/theme.css; keep the two in sync.
const palette = {
	app: '#12141B',
	sidebar: '#1B1E28',
	surface: '#242735',
	elevated: '#2D3142',
	border: '#3F4A5C',
	textPrimary: '#F2F2F2',
	textSecondary: '#BFC0C0',
	textMuted: '#989A9A',
	brand600: '#EF8354',
	brand900: '#3B1505',
	chart: ['#EF8354', '#8E9BB2', '#BFC0C0', '#F9CDBA', '#B4BDCC', '#71799E'],
};

const font = '"JetBrains Mono", ui-monospace, monospace';

export default defineConfig({
	site: 'https://querylens-site.pages.dev',
	integrations: [
		starlight({
			title: 'QueryLens',
			description:
				'Self-hosted, read-only performance monitoring for PostgreSQL. Documentation for running, using and extending QueryLens.',
			logo: { src: './src/assets/querylens.webp', alt: 'QueryLens', replacesTitle: true },
			favicon: '/favicon.png',
			head: [
				{ tag: 'link', attrs: { rel: 'preconnect', href: 'https://fonts.googleapis.com' } },
				{ tag: 'link', attrs: { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' } },
				{
					tag: 'link',
					attrs: {
						rel: 'stylesheet',
						href: 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&display=swap',
					},
				},
				{ tag: 'meta', attrs: { name: 'theme-color', content: palette.app } },
			],
			social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/buildbysam/querylens' }],
			customCss: ['./src/styles/theme.css'],
			// The application is dark only, and so is its website.
			components: {
				ThemeProvider: './src/components/ThemeProvider.astro',
				ThemeSelect: './src/components/ThemeSelect.astro',
			},
			expressiveCode: {
				themes: ['github-dark-default'],
				styleOverrides: {
					borderRadius: '0.5rem',
					borderColor: palette.elevated,
					codeBackground: palette.sidebar,
					// shell blocks render as terminal frames, which otherwise take the theme's own colours
					frames: {
						terminalBackground: palette.sidebar,
						terminalTitlebarBackground: palette.surface,
						terminalTitlebarBorderBottomColor: palette.elevated,
						terminalTitlebarDotsForeground: palette.border,
						editorBackground: palette.sidebar,
						editorTabBarBackground: palette.surface,
						editorActiveTabBackground: palette.sidebar,
					},
					codeFontFamily: font,
					uiFontFamily: font,
				},
			},
			sidebar: [
				{
					label: 'Getting started',
					items: [
						'getting-started/introduction',
						'getting-started/quick-start',
						'getting-started/local-development',
						'getting-started/first-run',
						'getting-started/monitored-databases',
					],
				},
				{
					label: 'How it works',
					items: [
						'concepts/architecture',
						'concepts/request-pipeline',
						'concepts/collection-cycle',
						'concepts/snapshot-storage',
						'concepts/authentication',
						'concepts/platform-health',
						'concepts/error-handling',
						'concepts/web-interface',
					],
				},
				{
					label: 'Guides',
					items: [
						'guides/register-a-database',
						'guides/browse-snapshots',
						'guides/monitor-platform-health',
						'guides/manage-users',
						'guides/add-a-collected-view',
						'guides/add-a-feature-module',
						'guides/database-migrations',
						'guides/deploy-with-docker',
						'guides/manual-deployment',
					],
				},
				{
					label: 'Reference',
					items: [
						'reference/configuration',
						'reference/http-api',
						'reference/data-model',
						'reference/collected-views',
						'reference/error-pages',
						'reference/scripts-and-structure',
						'reference/security',
						'reference/design-system',
						'reference/limitations',
					],
				},
			],
		}),
		// astro-mermaid goes after Starlight. With Astro's Sätteri markdown processor it replaces the
		// processor with a copy; registered first, that copy left Markdown pages linking an Expressive
		// Code stylesheet that was never emitted, so code blocks lost their styles and copy button.
		// Its plugin works on the Markdown tree, so it still sees mermaid fences before code highlighting.
		mermaid({
			theme: 'base',
			autoTheme: false,
			enableLog: false,
			mermaidConfig: {
				fontFamily: font,
				themeVariables: {
					darkMode: true,
					fontFamily: font,
					fontSize: '13px',
					background: palette.app,
					primaryColor: palette.surface,
					primaryBorderColor: palette.border,
					primaryTextColor: palette.textPrimary,
					secondaryColor: palette.brand900,
					secondaryBorderColor: palette.brand600,
					secondaryTextColor: palette.textPrimary,
					tertiaryColor: palette.elevated,
					tertiaryBorderColor: palette.border,
					tertiaryTextColor: palette.textPrimary,
					lineColor: palette.textMuted,
					textColor: palette.textSecondary,
					clusterBkg: palette.sidebar,
					clusterBorder: palette.elevated,
					edgeLabelBackground: palette.app,
					noteBkgColor: palette.elevated,
					noteBorderColor: palette.border,
					noteTextColor: palette.textPrimary,
					actorBkg: palette.surface,
					actorBorder: palette.brand600,
					actorTextColor: palette.textPrimary,
					actorLineColor: palette.border,
					signalColor: palette.textSecondary,
					signalTextColor: palette.textPrimary,
					labelBoxBkgColor: palette.elevated,
					labelBoxBorderColor: palette.border,
					labelTextColor: palette.textPrimary,
					loopTextColor: palette.textSecondary,
					activationBkgColor: palette.brand900,
					activationBorderColor: palette.brand600,
					attributeBackgroundColorOdd: palette.surface,
					attributeBackgroundColorEven: palette.sidebar,
					// chart series: pie slices and the colour scale used by journey, timeline and mindmap
					...Object.fromEntries(palette.chart.map((colour, i) => [`pie${i + 1}`, colour])),
					...Object.fromEntries(palette.chart.map((colour, i) => [`cScale${i}`, colour])),
					pieStrokeColor: palette.app,
					pieOuterStrokeColor: palette.border,
					pieTitleTextColor: palette.textPrimary,
					pieSectionTextColor: palette.app,
					pieLegendTextColor: palette.textSecondary,
				},
			},
		}),
	],
});
