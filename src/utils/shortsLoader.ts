import rawCatalog from '../../content/shorts.json';
import { ShortsCatalog, YouTubeShort } from '../types';

export function categoryToSlug(category: string): string {
  return category
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Extracts a valid 11-character YouTube Video ID from Shorts, Watch, Embed, or youtu.be URLs.
 */
export function parseYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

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
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) {
        return v;
      }
    }
  } catch {
    // Fallback regex for pasted text containing a YouTube URL
    const match = trimmed.match(/(?:shorts\/|youtu\.be\/|v=|embed\/)([a-zA-Z0-9_-]{11})/);
    if (match) return match[1];
  }

  return null;
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export function getYouTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
}

export function getYouTubeShortsUrl(videoId: string): string {
  return `https://www.youtube.com/shorts/${videoId}`;
}

export function toIsoDuration(displayDuration: string): string {
  const clean = displayDuration.trim();
  if (/^PT\d+/.test(clean)) return clean;
  const parts = clean.split(':').map(n => parseInt(n, 10));
  if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
    const mins = parts[0];
    const secs = parts[1];
    return mins > 0 ? `PT${mins}M${secs}S` : `PT${secs}S`;
  }
  const numeric = parseInt(clean, 10);
  if (!Number.isNaN(numeric) && numeric > 0) {
    return `PT${numeric}S`;
  }
  return 'PT60S';
}

export function loadShortsCatalog(): ShortsCatalog {
  const data = rawCatalog as Partial<ShortsCatalog>;
  const items = Array.isArray(data?.shorts) ? data.shorts : [];
  const validItems: YouTubeShort[] = items
    .map(item => {
      const parsedId = parseYouTubeId(item.id || item.youtubeUrl || '');
      if (!parsedId) return null;
      return {
        ...item,
        id: parsedId,
        youtubeUrl: item.youtubeUrl || getYouTubeShortsUrl(parsedId),
        duration: item.duration || '0:55',
        isoDuration: item.isoDuration || toIsoDuration(item.duration || '0:55'),
        uploadDate: item.uploadDate || new Date().toISOString().split('T')[0],
      } as YouTubeShort;
    })
    .filter((s): s is YouTubeShort => s !== null);

  return {
    channelUrl: data?.channelUrl || 'https://www.youtube.com/@CyberAiSecure',
    shorts: validItems,
  };
}
