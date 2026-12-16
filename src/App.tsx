/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { BlogNavbar } from './components/BlogNavbar';
import { BlogCard } from './components/BlogCard';
import { BlogReader } from './components/BlogReader';
import { BlogFooter } from './components/BlogFooter';
import { ShortsHub } from './components/ShortsHub';
import { loadAllMarkdownPosts } from './utils/markdownLoader';
import {
  categoryToSlug,
  getYouTubeThumbnailUrl,
  loadShortsCatalog,
} from './utils/shortsLoader';
import { ActiveView, BlogPost, ShortsCatalog } from './types';
import { updatePageSEO } from './utils/seo';
import { Mail, CheckCircle2, ArrowRight, PlaySquare, Play } from 'lucide-react';

function isPlainLeftClick(e: React.MouseEvent<HTMLAnchorElement>): boolean {
  return !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0;
}

function getPostFromLocation(allPosts: BlogPost[]): BlogPost | null {
  try {
    const pathname = window.location.pathname;
    const search = window.location.search;
    const hash = window.location.hash;

    let targetSlug = '';

    if (pathname.includes('/posts/')) {
      targetSlug = pathname.split('/posts/')[1]?.split(/[?#/]/)[0] || '';
    } else if (search.includes('/posts/')) {
      targetSlug = search.split('/posts/')[1]?.split(/[?&#/]/)[0] || '';
    } else if (hash.includes('/posts/')) {
      targetSlug = hash.split('/posts/')[1]?.split(/[?&#/]/)[0] || '';
    }

    if (targetSlug) {
      const decoded = decodeURIComponent(targetSlug).trim();
      return allPosts.find(p => p.slug === decoded || p.id === decoded) || null;
    }
  } catch {}
  return null;
}

function getCategoryFromLocation(allPosts: BlogPost[]): string | null {
  try {
    const pathname = window.location.pathname;
    if (pathname.includes('/category/')) {
      const catSlug = pathname.split('/category/')[1]?.split(/[?#/]/)[0] || '';
      const matched = allPosts.find(p => categoryToSlug(p.category) === catSlug);
      if (matched) return matched.category;
      if (catSlug === 'cve-info') return 'CVE Info';
      if (catSlug === 'security-insights') return 'Security Insights';
    }
  } catch {}
  return null;
}

function isShortsLocation(): boolean {
  try {
    const pathname = window.location.pathname.replace(/\/+$/, '');
    return pathname === '/shorts' || pathname.startsWith('/shorts/');
  } catch {
    return false;
  }
}

function resolveRouteState(allPosts: BlogPost[]): {
  view: ActiveView;
  post: BlogPost | null;
  category: string;
} {
  if (isShortsLocation()) {
    return { view: 'shorts', post: null, category: 'All' };
  }
  const matchedPost = getPostFromLocation(allPosts);
  if (matchedPost) {
    return { view: 'post', post: matchedPost, category: 'All' };
  }
  const matchedCategory = getCategoryFromLocation(allPosts);
  if (matchedCategory) {
    return { view: 'category', post: null, category: matchedCategory };
  }
  return { view: 'home', post: null, category: 'All' };
}

export default function App() {
  // Theme Management: Light by Default, Persistent with localStorage
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const savedTheme = localStorage.getItem('cas_theme');
      return savedTheme === 'dark';
    } catch {
      return false;
    }
  });

  // Load posts and Shorts catalog synchronously on first render so hydration never flashes `/` or overwrites canonical URLs
  const [posts] = useState<BlogPost[]>(() => loadAllMarkdownPosts());
  const [shortsCatalog] = useState<ShortsCatalog>(() => loadShortsCatalog());

  const initialRoute = useMemo(() => resolveRouteState(posts), [posts]);

  const [activeView, setActiveView] = useState<ActiveView>(initialRoute.view);
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(initialRoute.post);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialRoute.category);
  const [searchQuery, setSearchQuery] = useState<string>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('q') || '';
    } catch {
      return '';
    }
  });

  // Newsletter states
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubmitted, setNewsletterSubmitted] = useState(false);
  const [isSubmittingNewsletter, setIsSubmittingNewsletter] = useState(false);

  const GOOGLE_FORM_ACTION_URL =
    'https://docs.google.com/forms/d/e/1FAIpQLScirOBi5wCJFF9Qk5G9p6aM5sElrPOAdGiteDt0ng6g6oH9Xw/formResponse';
  const GOOGLE_FORM_EMAIL_ENTRY_ID = 'entry.349413289';

  // Apply dark class to <html> root whenever theme changes
  useEffect(() => {
    try {
      if (isDark) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('cas_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('cas_theme', 'light');
      }
    } catch {}
  }, [isDark]);

  const toggleTheme = () => {
    setIsDark(prev => !prev);
  };

  // Sync with browser back/forward history
  useEffect(() => {
    const handlePopState = () => {
      const next = resolveRouteState(posts);
      setActiveView(next.view);
      setSelectedPost(next.post);
      setSelectedCategory(next.category);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [posts]);

  // Synchronize document title, canonical link, OpenGraph, Twitter, robots, and JSON-LD
  useEffect(() => {
    updatePageSEO({
      view: activeView,
      post: selectedPost || undefined,
      selectedCategory,
      shorts: shortsCatalog.shorts,
    });
  }, [activeView, selectedPost, selectedCategory, shortsCatalog.shorts]);

  const handleSelectPost = (post: BlogPost) => {
    setSelectedPost(post);
    setActiveView('post');
    try {
      window.history.pushState({ postSlug: post.slug }, '', `/posts/${post.slug}/`);
    } catch {}
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategory = (category: string) => {
    setSelectedPost(null);
    if (!category || category === 'All') {
      setSelectedCategory('All');
      setActiveView('home');
      try {
        window.history.pushState(null, '', '/');
      } catch {}
    } else {
      setSelectedCategory(category);
      setActiveView('category');
      try {
        window.history.pushState({ category }, '', `/category/${categoryToSlug(category)}/`);
      } catch {}
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoShorts = () => {
    setSelectedPost(null);
    setSelectedCategory('All');
    setActiveView('shorts');
    try {
      window.history.pushState({ view: 'shorts' }, '', '/shorts/');
    } catch {}
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToPosts = () => {
    setSelectedPost(null);
    if (selectedCategory && selectedCategory !== 'All') {
      setActiveView('category');
      try {
        window.history.pushState({ category: selectedCategory }, '', `/category/${categoryToSlug(selectedCategory)}/`);
      } catch {}
    } else {
      setActiveView('home');
      try {
        window.history.pushState(null, '', '/');
      } catch {}
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoHome = () => {
    setSelectedPost(null);
    setSearchQuery('');
    setSelectedCategory('All');
    setActiveView('home');
    try {
      window.history.pushState(null, '', '/');
    } catch {}
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail || !newsletterEmail.includes('@') || isSubmittingNewsletter) return;

    setIsSubmittingNewsletter(true);
    try {
      const formData = new FormData();
      formData.append(GOOGLE_FORM_EMAIL_ENTRY_ID, newsletterEmail);

      await fetch(GOOGLE_FORM_ACTION_URL, {
        method: 'POST',
        mode: 'no-cors',
        body: formData,
      });

      setNewsletterSubmitted(true);
    } catch {
      setNewsletterSubmitted(true);
    } finally {
      setIsSubmittingNewsletter(false);
    }
  };

  const categories = useMemo(() => {
    const set = new Set<string>();
    posts.forEach(p => {
      if (p.category) set.add(p.category);
    });
    return ['All', ...Array.from(set)];
  }, [posts]);

  const filteredPosts = useMemo(() => {
    return posts.filter(p => {
      const matchCat = selectedCategory === 'All' || p.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.tags.some(t => t.toLowerCase().includes(q));

      return matchCat && matchSearch;
    });
  }, [posts, selectedCategory, searchQuery]);

  const isCategoryView = activeView === 'category' && selectedCategory !== 'All';
  const headerEyebrow = isCategoryView ? `CATEGORY · ${selectedCategory.toUpperCase()}` : 'CYBERAISECURE';
  const headerTitle = isCategoryView
    ? `${selectedCategory} Engineering Briefings`
    : 'Architecture, Engineering & Security Insights';
  const headerSubtitle = isCategoryView
    ? categoryToSlug(selectedCategory) === 'cve-info'
      ? 'Critical CVE advisories, remote code execution mitigations, and emergency server hardening guides from CyberAiSecure.'
      : 'Architectural blueprints for AI security, OWASP LLM risks, zero-trust networking, and post-quantum readiness.'
    : 'Technical articles, system designs, and security engineering practices written for practitioners.';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#0c1017] dark:text-slate-100 transition-colors duration-150 font-sans selection:bg-[#d92338]/20 selection:text-[#d92338]">
      {/* Blog Navigation Header */}
      <BlogNavbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={handleSelectCategory}
        posts={posts}
        onSelectPost={handleSelectPost}
        onGoHome={handleGoHome}
        onGoShorts={handleGoShorts}
        activeView={activeView}
      />

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {activeView === 'shorts' ? (
          <ShortsHub
            publishedShorts={shortsCatalog.shorts}
            channelUrl={shortsCatalog.channelUrl || 'https://www.youtube.com/@CyberAiSecure'}
            posts={posts}
            searchQuery={searchQuery}
            onSelectPost={handleSelectPost}
            onGoHome={handleGoHome}
          />
        ) : activeView === 'post' && selectedPost ? (
          <BlogReader
            post={selectedPost}
            allPosts={posts}
            onBack={handleBackToPosts}
            onSelectPost={handleSelectPost}
            onSelectCategory={handleSelectCategory}
          />
        ) : (
          <div className="space-y-10">
            {/* Editorial Header */}
            <div className="max-w-3xl space-y-3 pb-8 border-b border-slate-200 dark:border-slate-800">
              <span className="text-xs font-mono font-bold tracking-widest text-[#d92338] uppercase">
                {headerEyebrow}
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
                {headerTitle}
              </h1>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 font-sans leading-relaxed">
                {headerSubtitle}
              </p>
            </div>

            {/* Category Filter Tabs (Crawlable Anchors) */}
            {categories.length > 1 && (
              <nav aria-label="Article Categories" className="flex items-center gap-2 overflow-x-auto pb-2 text-xs font-mono">
                {categories.map(cat => {
                  const href = cat === 'All' ? '/' : `/category/${categoryToSlug(cat)}/`;
                  const isActive = selectedCategory === cat;
                  return (
                    <a
                      key={cat}
                      href={href}
                      onClick={(e) => {
                        if (isPlainLeftClick(e)) {
                          e.preventDefault();
                          handleSelectCategory(cat);
                        }
                      }}
                      className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      {cat}
                    </a>
                  );
                })}
                <a
                  href="/shorts/"
                  onClick={(e) => {
                    if (isPlainLeftClick(e)) {
                      e.preventDefault();
                      handleGoShorts();
                    }
                  }}
                  className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[#d92338] dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-semibold transition-colors whitespace-nowrap"
                >
                  <PlaySquare className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Watch Shorts</span>
                </a>
              </nav>
            )}

            {/* Post Feed */}
            {posts.length === 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-8 sm:p-12 shadow-sm text-center max-w-2xl mx-auto">
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-3">
                  No Blog Posts Published Yet
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-sans">
                  Add your <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">.md</code> files into <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">content/posts/</code> to publish articles.
                </p>
              </div>
            ) : filteredPosts.length === 0 ? (
              <div className="p-12 text-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] shadow-sm">
                <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  No blog posts found matching &quot;{searchQuery}&quot;
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    handleSelectCategory('All');
                  }}
                  className="mt-3 text-xs font-mono text-[#d92338] hover:underline cursor-pointer"
                >
                  Reset Search Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredPosts.map(post => (
                  <BlogCard
                    key={post.id}
                    post={post}
                    onSelect={handleSelectPost}
                    onSelectCategory={handleSelectCategory}
                  />
                ))}
              </div>
            )}

            {/* Security Shorts Spotlight Strip */}
            <section
              aria-labelledby="shorts-spotlight-heading"
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-6 sm:p-8 shadow-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold tracking-widest uppercase text-[#d92338]">
                    <PlaySquare className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>YOUTUBE SHORTS HUB</span>
                  </span>
                  <h2
                    id="shorts-spotlight-heading"
                    className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight"
                  >
                    60-Second Security Briefings &amp; Exploit Walk-Throughs
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
                    Watch concise vertical video breakdowns on OWASP LLM risks, MCP server hardening, critical CVEs, and Linux defense—linked directly to full architecture guides.
                  </p>
                </div>
                <a
                  href="/shorts/"
                  onClick={(e) => {
                    if (isPlainLeftClick(e)) {
                      e.preventDefault();
                      handleGoShorts();
                    }
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#d92338] hover:bg-[#b81d2e] text-white text-xs font-mono font-semibold transition-colors whitespace-nowrap self-start sm:self-auto"
                >
                  <span>Explore Security Shorts</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>

              {shortsCatalog.shorts.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6">
                  {shortsCatalog.shorts.slice(0, 3).map(short => (
                    <a
                      key={short.id}
                      href="/shorts/"
                      onClick={(e) => {
                        if (isPlainLeftClick(e)) {
                          e.preventDefault();
                          handleGoShorts();
                        }
                      }}
                      className="group rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-950/60 hover:border-[#d92338]/60 transition-all flex flex-col"
                    >
                      <div className="relative aspect-[9/16] max-h-64 w-full bg-slate-950 overflow-hidden">
                        <img
                          src={getYouTubeThumbnailUrl(short.id)}
                          alt={short.title}
                          loading="lazy"
                          decoding="async"
                          width={480}
                          height={360}
                          className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent flex items-center justify-center">
                          <span className="w-11 h-11 rounded-full bg-[#d92338]/95 text-white flex items-center justify-center shadow-lg">
                            <Play className="w-5 h-5 ml-0.5 fill-current" aria-hidden="true" />
                          </span>
                        </div>
                      </div>
                      <div className="p-4 space-y-1">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-[#d92338] font-bold">
                          {short.category}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#d92338] transition-colors line-clamp-2">
                          {short.title}
                        </h3>
                      </div>
                    </a>
                  ))}
                </div>
              ) : (
                <div className="pt-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400">
                  <p>
                    Explore our 60-second vertical security briefings covering AI threat modeling, critical CVE mitigations, and Linux defense—each linked to a full engineering blueprint.
                  </p>
                  <a
                    href="/shorts/"
                    onClick={(e) => {
                      if (isPlainLeftClick(e)) {
                        e.preventDefault();
                        handleGoShorts();
                      }
                    }}
                    className="font-mono font-semibold text-[#d92338] hover:underline whitespace-nowrap"
                  >
                    Visit Security Shorts Hub →
                  </a>
                </div>
              )}
            </section>

            {/* Newsletter Section (Direct to Google Forms) */}
            <div className="rounded-2xl bg-slate-900 text-white dark:bg-[#121824] border border-slate-800 p-8 sm:p-10 shadow-sm mt-12">
              <div className="max-w-2xl mx-auto text-center space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-slate-800 text-xs font-mono text-[#d92338]">
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>CYBERAISECURE NEWSLETTER</span>
                </div>

                <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                  Stay Ahead with Technical Deep-Dives
                </h2>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-sans max-w-lg mx-auto">
                  Subscribe to receive our latest engineering blogs, architecture breakdowns, and security insights directly in your inbox.
                </p>

                {newsletterSubmitted ? (
                  <div className="p-3 bg-emerald-950/80 border border-emerald-500/40 rounded-lg text-emerald-300 text-xs font-mono flex items-center justify-center gap-2 max-w-md mx-auto">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                    <span>Subscribed! Thank you for following CyberAiSecure.</span>
                  </div>
                ) : (
                  <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-2 max-w-md mx-auto pt-2">
                    <input
                      type="email"
                      required
                      value={newsletterEmail}
                      onChange={e => setNewsletterEmail(e.target.value)}
                      placeholder="engineer@enterprise.corp"
                      aria-label="Email address for CyberAiSecure Newsletter"
                      className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#d92338] font-mono"
                    />
                    <button
                      type="submit"
                      disabled={isSubmittingNewsletter}
                      className="bg-[#d92338] hover:bg-[#b81d2e] disabled:opacity-75 text-white font-semibold px-4 py-2 rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {isSubmittingNewsletter ? 'Subscribing...' : 'Subscribe'}
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Blog Footer */}
      <BlogFooter onGoShorts={handleGoShorts} />
    </div>
  );
}
