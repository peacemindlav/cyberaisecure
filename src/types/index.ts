export interface BlogPost {
  id: string;
  title: string;
  seoTitle?: string;
  slug: string;
  date: string;
  excerpt: string;
  category: string;
  tags: string[];
  author: string;
  readTime: string;
  featured?: boolean;
  draft?: boolean;
  content: string;
}

export interface YouTubeShort {
  id: string;
  title: string;
  description: string;
  category: string;
  duration: string;
  isoDuration?: string;
  uploadDate: string;
  youtubeUrl: string;
  relatedPostSlug?: string;
  isLocalDraft?: boolean;
}

export interface ShortsCatalog {
  channelUrl?: string;
  shorts: YouTubeShort[];
}

export type ActiveView = 'home' | 'category' | 'post' | 'shorts';
