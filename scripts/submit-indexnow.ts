import fs from 'fs';
import path from 'path';

const HOST = 'cyberaisecure.com';
const INDEXNOW_KEY = 'c4a9e8f12b7d4e60a3c5f8b19d2e7a41';
const KEY_LOCATION = `https://${HOST}/${INDEXNOW_KEY}.txt`;
const SITEMAP_PATHS = [
  path.resolve(process.cwd(), 'dist/sitemap.xml'),
  path.resolve(process.cwd(), 'public/sitemap.xml'),
];

function extractUrlsFromSitemap(xml: string): string[] {
  const urls: string[] = [];
  const regex = /<loc>(https:\/\/cyberaisecure\.com\/[^<]*)<\/loc>/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(xml)) !== null) {
    urls.push(match[1].trim());
  }
  return Array.from(new Set(urls));
}

async function submitIndexNow() {
  const sitemapPath = SITEMAP_PATHS.find(p => fs.existsSync(p));
  if (!sitemapPath) {
    console.warn('[indexnow] No sitemap.xml found. Skipping IndexNow ping.');
    return;
  }

  const xml = fs.readFileSync(sitemapPath, 'utf-8');
  const urlList = extractUrlsFromSitemap(xml);

  if (urlList.length === 0) {
    console.warn('[indexnow] No URLs extracted from sitemap.xml.');
    return;
  }

  const payload = {
    host: HOST,
    key: INDEXNOW_KEY,
    keyLocation: KEY_LOCATION,
    urlList,
  };

  console.log(`[indexnow] Submitting ${urlList.length} URLs to Bing/IndexNow...`);

  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
    body: JSON.stringify(payload),
  });

  if (response.ok || response.status === 202) {
    console.log(`[indexnow] Accepted (${response.status}) — ${urlList.length} URLs queued for instant Bing & partner crawling.`);
  } else {
    const body = await response.text().catch(() => '');
    console.warn(`[indexnow] Endpoint returned HTTP ${response.status}: ${body.slice(0, 300)}`);
  }
}

submitIndexNow().catch(err => {
  console.warn('[indexnow] Non-fatal submission error:', err instanceof Error ? err.message : String(err));
});
