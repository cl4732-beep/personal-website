import type { APIContext } from 'astro';
import { listedEssays } from '../lib/essays';

export async function GET({ site }: APIContext) {
  const pages: { path: string; changed?: Date }[] = [
    { path: '/' },
    { path: '/writings/' },
    { path: '/books/' },
    { path: '/about/' },
    ...(await listedEssays()).map((essay) => ({
      path: `/writings/${essay.id}/`,
      changed: essay.data.updated ?? essay.data.date,
    })),
  ];
  const urls = pages.map(({ path, changed }) => {
    const date = changed
      ? `<lastmod>${changed.toISOString().slice(0, 10)}</lastmod>`
      : '';
    return `<url><loc>${new URL(path, site)}</loc>${date}</url>`;
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
}
