import fs from 'fs';
import path from 'path';

const SHORTS_JSON_PATH = path.resolve(process.cwd(), 'content/shorts.json');
const POSTS_DIR = path.resolve(process.cwd(), 'content/posts');
const ALLOWED_CATEGORIES = new Set([
  'AI Security',
  'CVE Alerts',
  'Cloud & DevSecOps',
  'Linux & Zero Trust',
]);

interface ShortEntry {
  id: string;
  title: string;
  description: string;
  category: string;
  duration: string;
  isoDuration: string;
  uploadDate: string;
  youtubeUrl: string;
  relatedPostSlug?: string;
}

interface ShortsCatalog {
  channelUrl: string;
  shorts: ShortEntry[];
}

function parseYouTubeId(input: string): string | null {
  const trimmed = (input || '').trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;

  try {
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(normalized);
    const host = url.hostname.replace(/^www\./i, '').toLowerCase();

    if (host === 'youtu.be') {
      const seg = url.pathname.split('/').filter(Boolean)[0];
      return seg && /^[a-zA-Z0-9_-]{11}$/.test(seg) ? seg : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const segments = url.pathname.split('/').filter(Boolean);
      if ((segments[0] === 'shorts' || segments[0] === 'embed' || segments[0] === 'live') && segments[1]) {
        return /^[a-zA-Z0-9_-]{11}$/.test(segments[1]) ? segments[1] : null;
      }
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    }
  } catch {
    const match = trimmed.match(/(?:shorts\/|youtu\.be\/|v=|embed\/)([a-zA-Z0-9_-]{11})/);
    if (match) return match[1];
  }

  return null;
}

function toIsoDuration(displayDuration: string): string {
  const clean = (displayDuration || '').trim();
  if (/^PT\d+/i.test(clean)) return clean.toUpperCase();
  const parts = clean.split(':').map(n => parseInt(n, 10));
  if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
    return parts[0] > 0 ? `PT${parts[0]}M${parts[1]}S` : `PT${parts[1]}S`;
  }
  const numeric = parseInt(clean, 10);
  if (!Number.isNaN(numeric) && numeric > 0) return `PT${numeric}S`;
  return 'PT55S';
}

function parseArgs(argv: string[]): { command: string; flags: Record<string, string> } {
  const args = argv.slice(2);
  let command = process.env.SHORT_ACTION || '';
  const flags: Record<string, string> = {};

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg.startsWith('--') && !command) {
      command = arg;
      continue;
    }
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = args[i + 1];
      if (next && !next.startsWith('--')) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = 'true';
      }
    }
  }

  return { command: command.toLowerCase(), flags };
}

function loadCatalog(): ShortsCatalog {
  const fallback: ShortsCatalog = {
    channelUrl: 'https://www.youtube.com/@CyberAiSecure',
    shorts: [],
  };
  if (!fs.existsSync(SHORTS_JSON_PATH)) return fallback;
  try {
    const parsed = JSON.parse(fs.readFileSync(SHORTS_JSON_PATH, 'utf-8'));
    return {
      channelUrl: typeof parsed?.channelUrl === 'string' ? parsed.channelUrl : fallback.channelUrl,
      shorts: Array.isArray(parsed?.shorts) ? parsed.shorts : [],
    };
  } catch {
    return fallback;
  }
}

function saveCatalog(catalog: ShortsCatalog) {
  fs.mkdirSync(path.dirname(SHORTS_JSON_PATH), { recursive: true });
  fs.writeFileSync(SHORTS_JSON_PATH, `${JSON.stringify(catalog, null, 2)}\n`, 'utf-8');
}

function validateRelatedSlug(slug: string): string | undefined {
  const clean = slug.trim().replace(/^\/?posts\//, '').replace(/\/+$/, '');
  if (!clean) return undefined;
  const expectedFile = path.join(POSTS_DIR, `${clean}.md`);
  if (!fs.existsSync(expectedFile)) {
    console.warn(`[admin-shorts] Warning: related post "${clean}" not found in content/posts/. Proceeding with slug.`);
  }
  return clean;
}

function main() {
  const { command, flags } = parseArgs(process.argv);
  const catalog = loadCatalog();

  if (command === 'list') {
    if (catalog.shorts.length === 0) {
      console.log('[admin-shorts] No YouTube Shorts published in content/shorts.json yet.');
      return;
    }
    console.log(`[admin-shorts] Published Shorts (${catalog.shorts.length}):`);
    for (const s of catalog.shorts) {
      console.log(`  - ${s.id} | ${s.uploadDate} | ${s.category} | ${s.title}`);
    }
    return;
  }

  if (command === 'remove') {
    const rawUrlOrId = flags.url || flags.id || process.env.SHORT_URL || '';
    const videoId = parseYouTubeId(rawUrlOrId);
    if (!videoId) {
      console.error('[admin-shorts] Error: Provide a valid YouTube Shorts URL or 11-char ID via --url or SHORT_URL.');
      process.exit(1);
    }
    const before = catalog.shorts.length;
    catalog.shorts = catalog.shorts.filter(s => s.id !== videoId);
    if (catalog.shorts.length === before) {
      console.error(`[admin-shorts] Short ID "${videoId}" was not found in content/shorts.json.`);
      process.exit(1);
    }
    saveCatalog(catalog);
    console.log(`[admin-shorts] Removed Short "${videoId}". Remaining Shorts: ${catalog.shorts.length}.`);
    return;
  }

  if (command === 'add') {
    const rawUrl = flags.url || process.env.SHORT_URL || '';
    const title = (flags.title || process.env.SHORT_TITLE || '').trim();
    const description = (flags.desc || flags.description || process.env.SHORT_DESC || '').trim();
    const rawCategory = (flags.category || process.env.SHORT_CATEGORY || 'AI Security').trim();
    const duration = (flags.duration || process.env.SHORT_DURATION || '0:55').trim();
    const uploadDate = (flags.date || process.env.SHORT_UPLOAD_DATE || new Date().toISOString().split('T')[0]).trim();
    const relatedRaw = flags.related || process.env.SHORT_RELATED || '';

    const videoId = parseYouTubeId(rawUrl);
    if (!videoId) {
      console.error('[admin-shorts] Error: Invalid YouTube Shorts URL or 11-character Video ID.');
      process.exit(1);
    }
    if (!title) {
      console.error('[admin-shorts] Error: A title is required (--title or SHORT_TITLE).');
      process.exit(1);
    }
    if (!description) {
      console.error('[admin-shorts] Error: A concise SEO description is required (--desc or SHORT_DESC).');
      process.exit(1);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(uploadDate)) {
      console.error('[admin-shorts] Error: Upload date must be formatted as YYYY-MM-DD.');
      process.exit(1);
    }

    const category = ALLOWED_CATEGORIES.has(rawCategory) ? rawCategory : rawCategory || 'AI Security';
    const relatedPostSlug = validateRelatedSlug(relatedRaw);

    const entry: ShortEntry = {
      id: videoId,
      title,
      description,
      category,
      duration,
      isoDuration: toIsoDuration(duration),
      uploadDate,
      youtubeUrl: `https://www.youtube.com/shorts/${videoId}`,
      ...(relatedPostSlug ? { relatedPostSlug } : {}),
    };

    catalog.shorts = [entry, ...catalog.shorts.filter(s => s.id !== videoId)];
    saveCatalog(catalog);

    console.log(`[admin-shorts] Published Short "${videoId}" ("${title}") to content/shorts.json. Total Shorts: ${catalog.shorts.length}.`);
    return;
  }

  console.error(
    'Usage:\n' +
      '  npm run short:list\n' +
      '  npm run short:add -- --url "https://www.youtube.com/shorts/VIDEO_ID" --title "..." --desc "..." --category "AI Security" --duration "0:55" [--related "article-slug"]\n' +
      '  npm run short:remove -- --url "https://www.youtube.com/shorts/VIDEO_ID"'
  );
  process.exit(1);
}

main();
