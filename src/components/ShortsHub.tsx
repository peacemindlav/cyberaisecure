import React, { useMemo, useState } from 'react';
import {
  Play,
  ExternalLink,
  BookOpen,
  ChevronRight,
  Film,
} from 'lucide-react';
import { BlogPost, YouTubeShort } from '../types';
import {
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
} from '../utils/shortsLoader';

interface ShortsHubProps {
  publishedShorts: YouTubeShort[];
  channelUrl: string;
  posts: BlogPost[];
  searchQuery: string;
  onSelectPost: (post: BlogPost) => void;
  onGoHome: () => void;
}

const SHORT_CATEGORIES = [
  'All',
  'AI Security',
  'CVE Alerts',
  'Cloud & DevSecOps',
  'Linux & Zero Trust',
];

function isPlainLeftClick(e: React.MouseEvent<HTMLAnchorElement>): boolean {
  return !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0;
}

export const ShortsHub: React.FC<ShortsHubProps> = ({
  publishedShorts,
  channelUrl,
  posts,
  searchQuery,
  onSelectPost,
  onGoHome,
}) => {
  const [selectedTopic, setSelectedTopic] = useState<string>('All');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});

  const topics = useMemo(() => {
    const set = new Set<string>(SHORT_CATEGORIES);
    publishedShorts.forEach(s => {
      if (s.category) set.add(s.category);
    });
    return Array.from(set);
  }, [publishedShorts]);

  const filteredShorts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return publishedShorts.filter(item => {
      const matchesTopic = selectedTopic === 'All' || item.category === selectedTopic;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesTopic && matchesQuery;
    });
  }, [publishedShorts, selectedTopic, searchQuery]);

  const postMap = useMemo(() => {
    const map = new Map<string, BlogPost>();
    posts.forEach(p => map.set(p.slug, p));
    return map;
  }, [posts]);

  return (
    <div className="space-y-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-mono text-slate-500 dark:text-slate-400">
        <a
          href="/"
          onClick={(e) => {
            if (isPlainLeftClick(e)) {
              e.preventDefault();
              onGoHome();
            }
          }}
          className="hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          Home
        </a>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
        <span className="text-slate-800 dark:text-slate-200" aria-current="page">
          Security Shorts
        </span>
      </nav>

      {/* Editorial Header */}
      <header className="pb-8 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-mono font-bold tracking-wider text-[#d92338] uppercase">
            60-Second Video Briefings
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight text-balance">
            CyberAiSecure Security Shorts
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Fast visual breakdowns of critical CVEs, OWASP AI &amp; MCP attack paths, Linux hardening, and zero-trust architecture—paired directly with our full written engineering blueprints.
          </p>
        </div>

        {channelUrl && (
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={channelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#d92338] hover:bg-[#b81d2e] text-white text-xs font-mono font-semibold transition-colors whitespace-nowrap"
            >
              <span>Subscribe on YouTube</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        )}
      </header>

      {/* Topic Filter Tabs */}
      {publishedShorts.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2 text-xs font-mono" role="tablist" aria-label="Filter Shorts by topic">
          {topics.map(topic => (
            <button
              key={topic}
              type="button"
              role="tab"
              aria-selected={selectedTopic === topic}
              onClick={() => setSelectedTopic(topic)}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedTopic === topic
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {topic}
            </button>
          ))}
        </div>
      )}

      {/* Vertical 9:16 Shorts Grid */}
      {filteredShorts.length > 0 ? (
        <section aria-label="YouTube Shorts Video Gallery" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredShorts.map(short => {
            const isPlaying = playingId === short.id;
            const relatedPost = short.relatedPostSlug ? postMap.get(short.relatedPostSlug) : undefined;
            const thumbFailed = failedThumbIds[short.id];

            return (
              <article
                key={short.id}
                id={`short-${short.id}`}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] overflow-hidden shadow-sm flex flex-col justify-between"
              >
                {/* 9:16 Facade / Click-to-Play Embed */}
                <div className="relative aspect-[9/16] bg-slate-950 overflow-hidden">
                  {isPlaying ? (
                    <iframe
                      src={getYouTubeEmbedUrl(short.id)}
                      title={short.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPlayingId(short.id)}
                      aria-label={`Play YouTube Short: ${short.title}`}
                      className="group relative w-full h-full block text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d92338]"
                    >
                      {!thumbFailed ? (
                        <img
                          src={getYouTubeThumbnailUrl(short.id)}
                          alt={short.title}
                          width={480}
                          height={854}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() => setFailedThumbIds(prev => ({ ...prev, [short.id]: true }))}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-slate-900 via-[#151c2c] to-slate-950 flex flex-col items-center justify-center p-6 text-center">
                          <Film className="w-10 h-10 text-slate-600 mb-3" aria-hidden="true" />
                          <span className="text-xs font-mono text-slate-400">YouTube Short</span>
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/15" />

                      {/* Center Play Button */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="w-14 h-14 rounded-full bg-[#d92338]/95 group-hover:bg-[#b81d2e] text-white flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform duration-150">
                          <Play className="w-6 h-6 fill-current ml-0.5" aria-hidden="true" />
                        </span>
                      </div>

                      {/* Bottom Metadata Scrim */}
                      <div className="absolute bottom-0 inset-x-0 p-4 text-white space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-200 tabular-nums">
                          <span>{short.category}</span>
                          <span>{short.duration}</span>
                        </div>
                        <p className="text-sm font-bold leading-snug line-clamp-2">{short.title}</p>
                      </div>
                    </button>
                  )}
                </div>

                {/* Editorial Details & Cross-Links */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>{short.uploadDate} · {short.duration}</span>
                      <span className="text-[#d92338] font-semibold">{short.category}</span>
                    </div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {short.title}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {short.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    {relatedPost && (
                      <a
                        href={`/posts/${relatedPost.slug}/`}
                        onClick={(e) => {
                          if (isPlainLeftClick(e)) {
                            e.preventDefault();
                            onSelectPost(relatedPost);
                          }
                        }}
                        className="flex items-center justify-between gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-[#d92338] dark:hover:text-rose-400 transition-colors"
                      >
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <BookOpen className="w-3.5 h-3.5 text-[#d92338] shrink-0" aria-hidden="true" />
                          <span className="truncate">Read full guide</span>
                        </span>
                        <span className="font-mono text-[#d92338] shrink-0">→</span>
                      </a>
                    )}

                    <div className="flex items-center justify-between text-xs font-mono">
                      <a
                        href={short.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#d92338] dark:text-rose-400 hover:underline inline-flex items-center gap-1"
                      >
                        <span>Watch on YouTube</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-8 sm:p-10 space-y-5">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {publishedShorts.length === 0
                ? 'New 60-Second Security Briefings Publishing Soon'
                : `No Shorts match "${searchQuery || selectedTopic}"`}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {publishedShorts.length === 0
                ? 'Our short-form vertical video briefings on AI security, OWASP LLM risks, critical CVE mitigations, and Linux hardening are curated directly by the CyberAiSecure editorial team. Explore our full written engineering blueprints below or follow our YouTube channel for new releases.'
                : 'Try clearing the search query or switching back to All topics.'}
            </p>
          </div>

          {publishedShorts.length > 0 ? (
            <button
              type="button"
              onClick={() => setSelectedTopic('All')}
              className="text-xs font-mono text-[#d92338] hover:underline cursor-pointer"
            >
              Reset Topic Filter
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              {channelUrl && (
                <a
                  href={channelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#d92338] hover:bg-[#b81d2e] text-white text-xs font-mono font-semibold transition-colors"
                >
                  <span>Visit YouTube Channel</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
              <a
                href="/"
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    onGoHome();
                  }
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-mono transition-colors"
              >
                <span>Browse All Written Guides</span>
              </a>
            </div>
          )}
        </section>
      )}

      {/* Companion Engineering Guides Section */}
      {posts.length > 0 && (
        <section aria-labelledby="companion-guides-heading" className="pt-8 border-t border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 id="companion-guides-heading" className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                Companion Deep-Dive Engineering Guides
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                Explore the full architectural code, mitigation scripts, and diagrams behind our video topics.
              </p>
            </div>
            <a
              href="/"
              onClick={(e) => {
                if (isPlainLeftClick(e)) {
                  e.preventDefault();
                  onGoHome();
                }
              }}
              className="text-xs font-mono text-[#d92338] hover:underline shrink-0"
            >
              View All {posts.length} Articles →
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {posts.slice(0, 6).map(post => (
              <a
                key={post.slug}
                href={`/posts/${post.slug}/`}
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    onSelectPost(post);
                  }
                }}
                className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-4 hover:border-slate-400 dark:hover:border-slate-600 transition-colors flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-1.5">
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    <span className="text-[#d92338] font-semibold">{post.category}</span> · {post.readTime}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#d92338] dark:group-hover:text-rose-400 leading-snug line-clamp-2">
                    {post.title}
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#d92338]">Read blueprint →</span>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
