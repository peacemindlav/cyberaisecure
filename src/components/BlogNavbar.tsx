import React, { useState } from 'react';
import { ShieldCheck, Sun, Moon, Search, ChevronDown, Menu, X, BookOpen, Home, PlaySquare } from 'lucide-react';
import { ActiveView, BlogPost } from '../types';
import { categoryToSlug } from '../utils/shortsLoader';

interface BlogNavbarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  posts: BlogPost[];
  onSelectPost: (post: BlogPost) => void;
  onGoHome: () => void;
  onGoShorts: () => void;
  activeView: ActiveView;
}

function isPlainLeftClick(e: React.MouseEvent<HTMLAnchorElement>): boolean {
  return !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0;
}

export const BlogNavbar: React.FC<BlogNavbarProps> = ({
  searchQuery,
  onSearchChange,
  isDark,
  onToggleTheme,
  categories,
  selectedCategory,
  onSelectCategory,
  posts,
  onSelectPost,
  onGoHome,
  onGoShorts,
  activeView,
}) => {
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [postsDropdownOpen, setPostsDropdownOpen] = useState(false);

  const isHome = activeView === 'home' && selectedCategory === 'All' && !searchQuery;
  const isShorts = activeView === 'shorts';

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 dark:bg-[#0c1017]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors duration-150">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-4">
          {/* Brand Identity */}
          <a
            href="/"
            onClick={(e) => {
              if (isPlainLeftClick(e)) {
                e.preventDefault();
                onGoHome();
              }
            }}
            className="flex items-center gap-2.5 select-none group shrink-0 whitespace-nowrap"
            title="Go to CyberAiSecure Homepage"
          >
            <div className="w-8 h-8 rounded bg-[#d92338] text-white flex items-center justify-center font-black text-sm shadow-sm group-hover:bg-[#b81d2e] transition-colors">
              <ShieldCheck className="w-4 h-4 text-white" aria-hidden="true" />
            </div>
            <span className="font-extrabold text-lg sm:text-xl tracking-tight text-slate-900 dark:text-white leading-none">
              CyberAi<span className="text-[#d92338] dark:text-rose-400">Secure</span>
            </span>
          </a>

          {/* Crawlable Desktop Navigation */}
          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-1.5 text-xs font-mono">
            <a
              href="/"
              onClick={(e) => {
                if (isPlainLeftClick(e)) {
                  e.preventDefault();
                  onGoHome();
                }
              }}
              className={`px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                isHome
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Home className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Home</span>
            </a>

            {categories.filter(c => c !== 'All').slice(0, 3).map(cat => {
              const catHref = `/category/${categoryToSlug(cat)}/`;
              const isActive = activeView === 'category' && selectedCategory === cat;
              return (
                <a
                  key={cat}
                  href={catHref}
                  onClick={(e) => {
                    if (isPlainLeftClick(e)) {
                      e.preventDefault();
                      onSelectCategory(cat);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {cat}
                </a>
              );
            })}

            {/* YouTube Shorts Hub Link */}
            <a
              href="/shorts/"
              onClick={(e) => {
                if (isPlainLeftClick(e)) {
                  e.preventDefault();
                  onGoShorts();
                }
              }}
              className={`px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                isShorts
                  ? 'bg-[#d92338] text-white font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <PlaySquare className={`w-3.5 h-3.5 ${isShorts ? 'text-white' : 'text-[#d92338]'}`} aria-hidden="true" />
              <span>Shorts</span>
            </a>

            {/* Quick Articles Dropdown */}
            {posts.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setPostsDropdownOpen(!postsDropdownOpen)}
                  aria-expanded={postsDropdownOpen}
                  className="px-3 py-1.5 rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#d92338]" aria-hidden="true" />
                  <span>Articles ({posts.length})</span>
                  <ChevronDown className="w-3 h-3 ml-0.5" aria-hidden="true" />
                </button>

                {postsDropdownOpen && (
                  <div className="absolute left-0 mt-2 w-80 bg-white dark:bg-[#121824] rounded-lg border border-slate-200 dark:border-slate-800 shadow-xl py-2 z-50">
                    <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                      Published Technical Guides
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      {posts.map(p => (
                        <a
                          key={p.id}
                          href={`/posts/${p.slug}/`}
                          onClick={(e) => {
                            if (isPlainLeftClick(e)) {
                              e.preventDefault();
                              onSelectPost(p);
                              setPostsDropdownOpen(false);
                            }
                          }}
                          className="block px-3 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors"
                        >
                          <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {p.title}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                            {p.date} · {p.category}
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </nav>

          {/* Desktop Search */}
          <div className="hidden lg:flex flex-1 max-w-[220px] relative items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={isShorts ? 'Search shorts...' : 'Search posts...'}
              aria-label={isShorts ? 'Search security shorts' : 'Search blog posts'}
              className="w-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md py-1.5 pl-9 pr-3 text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-rose-500 focus:border-rose-500 font-sans transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                ×
              </button>
            )}
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowMobileSearch(!showMobileSearch)}
              className="lg:hidden p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors cursor-pointer"
              aria-label="Toggle search"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              className="p-2 text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
              aria-label="Toggle Theme"
            >
              {isDark ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
                  <span className="hidden sm:inline text-xs font-mono font-medium">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-slate-700" aria-hidden="true" />
                  <span className="hidden sm:inline text-xs font-mono font-medium">Dark</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md cursor-pointer"
              aria-label="Toggle mobile menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Search Drawer */}
        {showMobileSearch && (
          <div className="lg:hidden py-2.5 border-t border-slate-100 dark:border-slate-800">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={isShorts ? 'Search shorts...' : 'Search posts...'}
              className="w-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md py-2 px-3 text-xs text-slate-900 dark:text-white"
            />
          </div>
        )}

        {/* Mobile Nav Links */}
        {mobileMenuOpen && (
          <nav aria-label="Mobile Navigation" className="md:hidden py-3 border-t border-slate-100 dark:border-slate-800 space-y-1">
            <a
              href="/"
              onClick={(e) => {
                if (isPlainLeftClick(e)) {
                  e.preventDefault();
                  onGoHome();
                  setMobileMenuOpen(false);
                }
              }}
              className={`w-full text-left px-3 py-2 text-xs rounded-md font-mono flex items-center gap-2 ${
                isHome
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 font-semibold'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              <Home className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Home</span>
            </a>

            <a
              href="/shorts/"
              onClick={(e) => {
                if (isPlainLeftClick(e)) {
                  e.preventDefault();
                  onGoShorts();
                  setMobileMenuOpen(false);
                }
              }}
              className={`w-full text-left px-3 py-2 text-xs rounded-md font-mono flex items-center gap-2 ${
                isShorts
                  ? 'bg-[#d92338] text-white font-semibold'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              <PlaySquare className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Security Shorts</span>
            </a>

            <div className="text-[10px] font-mono text-slate-400 px-3 pt-2 pb-1">Categories</div>
            {categories.filter(c => c !== 'All').map(cat => (
              <a
                key={cat}
                href={`/category/${categoryToSlug(cat)}/`}
                onClick={(e) => {
                  if (isPlainLeftClick(e)) {
                    e.preventDefault();
                    onSelectCategory(cat);
                    setMobileMenuOpen(false);
                  }
                }}
                className={`block w-full text-left px-3 py-2 text-xs rounded-md ${
                  activeView === 'category' && selectedCategory === cat
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {cat}
              </a>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
};
