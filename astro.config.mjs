import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://axnav.github.io',
  output: 'static',
  trailingSlash: 'always',
  // The first simple page moved here. Old links keep working.
  redirects: { '/simple': '/about/' },
  integrations: [sitemap()],
});
