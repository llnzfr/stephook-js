import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import starlightLinksValidator from 'starlight-links-validator';
import { sections } from './src/sections.mjs';

export default defineConfig({
  site: 'https://docs.stephook.com',
  integrations: [
    starlight({
      title: 'StepHook Docs',
      // A broken internal link or anchor fails the build.
      plugins: [starlightLinksValidator()],
      logo: {
        light: './src/assets/logo-light.svg',
        dark: './src/assets/logo-dark.svg',
        alt: 'StepHook Docs',
        replacesTitle: true,
      },
      favicon: '/favicon.svg',
      head: [
        { tag: 'link', attrs: { rel: 'icon', href: '/favicon.ico', sizes: '48x48' } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon-180.png' } },
      ],
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/stephook/stephook-js' },
      ],
      editLink: { baseUrl: 'https://github.com/stephook/stephook-js/edit/main/apps/docs/' },
      pagination: false,
      customCss: ['./src/styles/tokens.css', './src/styles/global.css'],
      components: { Header: './src/components/Header.astro' },
      sidebar: sections.map(({ label, directory }) => ({
        label,
        collapsed: true,
        items: [{ autogenerate: { directory } }],
      })),
    }),
  ],
});
