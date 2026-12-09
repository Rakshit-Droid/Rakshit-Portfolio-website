import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

import mdx from '@astrojs/mdx';

export default defineConfig({
  // Loads the next page while the pointer is on its link, so it opens at once.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },

  devToolbar: { enabled: false },
  // These pages now open as panels on the one-screen home page.
  redirects: { '/projects': '/#work', '/about': '/#about', '/contact': '/#contact' },
  vite: { plugins: [tailwindcss()], build: { chunkSizeWarningLimit: 700 } },
  integrations: [mdx()],
});