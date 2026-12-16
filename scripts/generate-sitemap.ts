import fs from 'fs';
import path from 'path';

const SITE_URL = 'https://cyberaisecure.com';
const POSTS_DIR = path.resolve(process.cwd(), 'content/posts');
const SHORTS_JSON = path.resolve(process.cwd(), 'content/shorts.json');
const PUBLIC_SITEMAP = path.resolve(process.cwd(), 'public/sitemap.xml');
const DOCS_SITEMAP = path.resolve(process.cwd(), 'docs/sitemap.xml');
const DIST_SITEMAP = path.resolve(process.cwd(), 'dist/sitemap.xml');
const PUBLIC_FEED = path.resolve(process.cwd(), 'public/feed.xml');
const DOCS_FEED = path.resolve(process.cwd(), 'docs/feed.xml');
const DIST_FEED = path.resolve(process.cwd(), 'dist/feed.xml');

interface PostMeta {
  slug: string;
  date: string;
  title: string;
  excerpt: string;
  category: string;
  author: string;
  draft?: boolean;
}

interface ShortEntry {
  id: string;
  title: string;
  description: string;
  category: string;
  duration: string;
  isoDuration?: string;
  uploadDate: string;
  youtubeUrl: string;
  relatedPostSlug?: string;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toRfc822Date(dateStr: string): string {
  const parsed = new Date(`${dateStr}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toUTCString();
  }
  return parsed.toUTCString();
}

function parseDurationSeconds(displayDuration: string): number {
  const clean = (displayDuration || '').trim();
  const parts = clean.split(':').map(n => parseInt(n, 10));
  if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
    return parts[0] * 60 + parts[1];
  }
  const isoMatch = clean.match(/^PT(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (isoMatch) {
    return (parseInt(isoMatch[1] || '0', 10) * 60) + parseInt(isoMatch[2] || '0', 10);
  }
  const numeric = parseInt(clean, 10);
  return !Number.isNaN(numeric) && numeric > 0 ? numeric : 55;
}

function parseFrontmatter(content: string, filename: string): PostMeta | null {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const fallbackSlug = filename.replace(/\.md$/, '');
  const fallbackTitle = fallbackSlug.replace(/-/g, ' ');

  if (!match) {
    return {
      slug: fallbackSlug,
      date: new Date().toISOString().split('T')[0],
      title: fallbackTitle,
      excerpt: '',
      category: 'Security Insights',
      author: 'CyberAiSecure Team',
    };
  }

  const rawMeta = match[1];
  const meta: Record<string, string> = {};

  rawMeta.split('\n').forEach(line => {
    const colonIndex = line.indexOf(':');
    if (colonIndex > 0) {
      const key = line.slice(0, colonIndex).trim();
      let value = line.slice(colonIndex + 1).trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      meta[key] = value;
    }
  });

  if (meta.draft === 'true') {
    return null;
  }

  return {
    slug: meta.slug || fallbackSlug,
    date: meta.date || new Date().toISOString().split('T')[0],
    title: meta.title || fallbackTitle,
    excerpt: meta.excerpt || meta.description || '',
    category: meta.category || 'Security Insights',
    author: meta.author || 'CyberAiSecure Team',
    draft: meta.draft === 'true',
  };
}

function loadPublishedShorts(): ShortEntry[] {
  if (!fs.existsSync(SHORTS_JSON)) return [];
  try {
    const raw = JSON.parse(fs.readFileSync(SHORTS_JSON, 'utf-8'));
    if (!Array.isArray(raw?.shorts)) return [];
    return raw.shorts.filter(
      (item: Partial<ShortEntry>): item is ShortEntry =>
        Boolean(item && typeof item.id === 'string' && /^[a-zA-Z0-9_-]{11}$/.test(item.id) && item.title)
    );
  } catch {
    return [];
  }
}

function writeToOutputPaths(content: string, targets: string[]) {
  for (const target of targets) {
    const dir = path.dirname(target);
    if (target === PUBLIC_SITEMAP || target === PUBLIC_FEED) {
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(target, content, 'utf-8');
    } else if (fs.existsSync(dir)) {
      fs.writeFileSync(target, content, 'utf-8');
    }
  }
}

export function generateSitemapAndFeed() {
  if (!fs.existsSync(POSTS_DIR)) {
    console.warn(`[sitemap] Warning: Posts directory not found at ${POSTS_DIR}`);
    return;
  }

  const files = fs.readdirSync(POSTS_DIR);
  const posts: PostMeta[] = [];

  for (const file of files) {
    if (!file.endsWith('.md')) continue;
    if (file.toLowerCase().includes('template')) continue;
    if (file.startsWith('.')) continue;

    const fullPath = path.join(POSTS_DIR, file);
    const content = fs.readFileSync(fullPath, 'utf-8');
    const parsed = parseFrontmatter(content, file);

    if (parsed && !parsed.draft) {
      posts.push(parsed);
    }
  }

  posts.sort((a, b) => (b.date > a.date ? 1 : -1));
  const shorts = loadPublishedShorts();

  const today = new Date().toISOString().split('T')[0];
  const latestDate = posts.length > 0 && posts[0].date ? posts[0].date : today;
  const latestShortDate = shorts.length > 0 ? shorts[0].uploadDate || latestDate : latestDate;

  const categoryPaths = ['/category/cve-info/', '/category/security-insights/'];
  const trustPaths = ['/about/', '/contact/', '/disclaimer/', '/privacy/', '/terms/'];

  const videoEntriesXml = shorts
    .map(short => {
      const durationSec = parseDurationSeconds(short.duration);
      return `    <video:video>
      <video:thumbnail_loc>https://i.ytimg.com/vi/${escapeXml(short.id)}/hqdefault.jpg</video:thumbnail_loc>
      <video:title>${escapeXml(short.title)}</video:title>
      <video:description>${escapeXml(short.description || short.title)}</video:description>
      <video:player_loc>https://www.youtube-nocookie.com/embed/${escapeXml(short.id)}</video:player_loc>
      <video:duration>${durationSec}</video:duration>
      <video:publication_date>${escapeXml(short.uploadDate || latestDate)}</video:publication_date>
      <video:family_friendly>yes</video:family_friendly>
    </video:video>`;
    })
    .join('\n');

  const shortsUrlXml =
    shorts.length > 0
      ? `  <url>\n    <loc>${SITE_URL}/shorts/</loc>\n    <lastmod>${latestShortDate}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n${videoEntriesXml}\n  </url>`
      : `  <url>\n    <loc>${SITE_URL}/shorts/</loc>\n    <lastmod>${latestDate}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`;

  const urlsXml = [
    `  <url>\n    <loc>${SITE_URL}/</loc>\n    <lastmod>${latestDate}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>`,
    shortsUrlXml,
    ...posts.map(post => {
      return `  <url>\n    <loc>${SITE_URL}/posts/${post.slug}/</loc>\n    <lastmod>${post.date}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`;
    }),
    ...categoryPaths.map(catPath => {
      return `  <url>\n    <loc>${SITE_URL}${catPath}</loc>\n    <lastmod>${latestDate}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>`;
    }),
    ...trustPaths.map(trustPath => {
      return `  <url>\n    <loc>${SITE_URL}${trustPath}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.5</priority>\n  </url>`;
    }),
  ];

  const urlsetOpen =
    shorts.length > 0
      ? `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">`
      : `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
${urlsetOpen}
${urlsXml.join('\n')}
</urlset>
`;

  writeToOutputPaths(sitemapXml, [PUBLIC_SITEMAP, DOCS_SITEMAP, DIST_SITEMAP]);

  // Generate RSS 2.0 Feed (/feed.xml) for Googlebot, Bing, and Feed Readers
  const rssItems = [
    ...posts.map(post => {
      const postUrl = `${SITE_URL}/posts/${post.slug}/`;
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${postUrl}</link>
      <guid isPermaLink="true">${postUrl}</guid>
      <pubDate>${toRfc822Date(post.date)}</pubDate>
      <category>${escapeXml(post.category)}</category>
      <dc:creator>${escapeXml(post.author)}</dc:creator>
      <description>${escapeXml(post.excerpt || post.title)}</description>
    </item>`;
    }),
    ...shorts.map(short => {
      const shortUrl = `${SITE_URL}/shorts/#short-${escapeXml(short.id)}`;
      return `    <item>
      <title>${escapeXml(`[Short] ${short.title}`)}</title>
      <link>${shortUrl}</link>
      <guid isPermaLink="true">${shortUrl}</guid>
      <pubDate>${toRfc822Date(short.uploadDate || latestDate)}</pubDate>
      <category>${escapeXml(short.category || 'Security Shorts')}</category>
      <dc:creator>CyberAiSecure Team</dc:creator>
      <description>${escapeXml(short.description || short.title)}</description>
    </item>`;
    }),
  ];

  const feedXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>CyberAiSecure — AI &amp; Cloud Security Engineering</title>
    <link>${SITE_URL}/</link>
    <description>Technical engineering publication on artificial intelligence security, LLM vulnerabilities, critical CVE mitigations, cloud defense architectures, and 60-second security video briefs.</description>
    <language>en-us</language>
    <lastBuildDate>${toRfc822Date(latestDate)}</lastBuildDate>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
${rssItems.join('\n')}
  </channel>
</rss>
`;

  writeToOutputPaths(feedXml, [PUBLIC_FEED, DOCS_FEED, DIST_FEED]);

  console.log(
    `[sitemap] Updated sitemap.xml (${urlsXml.length} URLs, ${shorts.length} shorts) and feed.xml (${rssItems.length} RSS items).`
  );
}

export const generateSitemap = generateSitemapAndFeed;

generateSitemapAndFeed();
