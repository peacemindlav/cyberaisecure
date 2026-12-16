/**
 * Client-side SEO & Social Meta Tag Sync
 * Synchronizes document.title, canonical links, OpenGraph, Twitter, robots, and Schema.org JSON-LD.
 */

import { ActiveView, BlogPost, YouTubeShort } from '../types';
import { categoryToSlug, getYouTubeEmbedUrl, getYouTubeThumbnailUrl, toIsoDuration } from './shortsLoader';

export function updatePageSEO(options: {
  view: ActiveView;
  post?: BlogPost;
  selectedCategory?: string;
  shorts?: YouTubeShort[];
}) {
  if (typeof document === 'undefined') return;

  const { view, post, selectedCategory, shorts = [] } = options;
  const baseUrl = 'https://cyberaisecure.com';
  const defaultImage = `${baseUrl}/og-default.png`;
  const siteTitle = 'AI & Cloud Security Engineering | CyberAiSecure';
  const siteDesc =
    'Technical engineering publication on artificial intelligence security, LLM vulnerabilities, cloud defense architectures, and zero-trust systems.';

  let title = siteTitle;
  let description = siteDesc;
  let url = `${baseUrl}/`;

  if (view === 'post' && post) {
    const rawShort = post.seoTitle || post.title;
    const truncated = rawShort.length > 45 ? `${rawShort.slice(0, 42).trim()}...` : rawShort;
    title = `${truncated} | CyberAiSecure`;
    description = post.excerpt;
    url = `${baseUrl}/posts/${post.slug}/`;
  } else if (view === 'shorts') {
    title = 'Security Shorts & Video Briefs | CyberAiSecure';
    description =
      'Watch 60-second YouTube Shorts on AI security, OWASP LLM risks, critical CVE mitigations, Linux hardening, and zero-trust cloud architecture.';
    url = `${baseUrl}/shorts/`;
  } else if (view === 'category' && selectedCategory && selectedCategory !== 'All') {
    const catSlug = categoryToSlug(selectedCategory);
    if (catSlug === 'cve-info') {
      title = 'CVE Info & Vulnerability Guides | CyberAiSecure';
      description = 'Critical CVE advisories, remote code execution mitigations, and emergency server hardening guides.';
    } else if (catSlug === 'security-insights') {
      title = 'Security Insights & Blueprints | CyberAiSecure';
      description = 'Architectural blueprints for AI security, OWASP LLM risks, zero-trust networking, and post-quantum readiness.';
    } else {
      title = `${selectedCategory.slice(0, 45)} | CyberAiSecure`;
    }
    url = `${baseUrl}/category/${catSlug}/`;
  }

  document.title = title;

  const setMeta = (nameOrProperty: string, content: string, isProperty = false) => {
    const attr = isProperty ? 'property' : 'name';
    let el = document.querySelector(`meta[${attr}="${nameOrProperty}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, nameOrProperty);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  setMeta('description', description);
  setMeta('robots', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  setMeta('og:title', title, true);
  setMeta('og:description', description, true);
  setMeta('og:url', url, true);
  setMeta('og:type', view === 'post' ? 'article' : 'website', true);
  setMeta('og:image', defaultImage, true);
  setMeta('og:site_name', 'CyberAiSecure', true);
  setMeta('twitter:card', 'summary_large_image');
  setMeta('twitter:title', title);
  setMeta('twitter:description', description);
  setMeta('twitter:image', defaultImage);

  if (view === 'post' && post?.date) {
    setMeta('article:published_time', post.date, true);
  }
  if (view === 'post' && post?.author) {
    setMeta('article:author', post.author, true);
  }
  if (view === 'post' && post?.category) {
    setMeta('article:section', post.category, true);
  }

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', url);

  let jsonLd = document.getElementById('schema-json-ld');
  if (!jsonLd) {
    jsonLd = document.createElement('script');
    jsonLd.id = 'schema-json-ld';
    jsonLd.setAttribute('type', 'application/ld+json');
    document.head.appendChild(jsonLd);
  }

  if (view === 'post' && post) {
    const catSlug = categoryToSlug(post.category);
    jsonLd.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'TechArticle',
          headline: post.title,
          description: post.excerpt,
          url,
          image: defaultImage,
          datePublished: post.date || new Date().toISOString().split('T')[0],
          dateModified: post.date || new Date().toISOString().split('T')[0],
          author: {
            '@type': 'Person',
            name: post.author || 'CyberAiSecure Team',
          },
          publisher: {
            '@type': 'Organization',
            name: 'CyberAiSecure',
            url: `${baseUrl}/`,
            logo: {
              '@type': 'ImageObject',
              url: `${baseUrl}/logo.svg`,
            },
          },
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': url,
          },
          keywords: post.tags ? post.tags.join(', ') : undefined,
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
            { '@type': 'ListItem', position: 2, name: post.category, item: `${baseUrl}/category/${catSlug}/` },
            { '@type': 'ListItem', position: 3, name: post.title, item: url },
          ],
        },
      ],
    });
  } else if (view === 'shorts') {
    const publishedShorts = shorts.filter(s => !s.isLocalDraft);
    const graph: Record<string, unknown>[] = [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#collection`,
        url,
        name: 'CyberAiSecure Security Shorts & 60-Second Video Briefings',
        description,
        isPartOf: { '@id': `${baseUrl}/#website` },
        ...(publishedShorts.length > 0
          ? {
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: publishedShorts.length,
                itemListElement: publishedShorts.map((short, idx) => ({
                  '@type': 'ListItem',
                  position: idx + 1,
                  item: {
                    '@type': 'VideoObject',
                    name: short.title,
                    description: short.description,
                    thumbnailUrl: [getYouTubeThumbnailUrl(short.id)],
                    uploadDate: short.uploadDate,
                    duration: short.isoDuration || toIsoDuration(short.duration),
                    embedUrl: getYouTubeEmbedUrl(short.id).replace('autoplay=1&', ''),
                    contentUrl: short.youtubeUrl,
                    publisher: {
                      '@type': 'Organization',
                      name: 'CyberAiSecure',
                      logo: { '@type': 'ImageObject', url: `${baseUrl}/logo.svg` },
                    },
                  },
                })),
              },
            }
          : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'Security Shorts', item: url },
        ],
      },
    ];
    jsonLd.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
  } else if (view === 'category' && selectedCategory && selectedCategory !== 'All') {
    jsonLd.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          '@id': `${url}#collection`,
          url,
          name: `${selectedCategory} | CyberAiSecure`,
          description,
          isPartOf: { '@id': `${baseUrl}/#website` },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
            { '@type': 'ListItem', position: 2, name: selectedCategory, item: url },
          ],
        },
      ],
    });
  } else {
    jsonLd.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          '@id': `${baseUrl}/#website`,
          name: 'CyberAiSecure',
          url: `${baseUrl}/`,
          description: siteDesc,
          potentialAction: {
            '@type': 'SearchAction',
            target: {
              '@type': 'EntryPoint',
              urlTemplate: `${baseUrl}/?q={search_term_string}`,
            },
            'query-input': 'required name=search_term_string',
          },
          publisher: {
            '@type': 'Organization',
            name: 'CyberAiSecure',
            url: `${baseUrl}/`,
            logo: {
              '@type': 'ImageObject',
              url: `${baseUrl}/logo.svg`,
            },
          },
        },
      ],
    });
  }
}
