import React from 'react';
import { Clock, Calendar, ArrowRight } from 'lucide-react';
import { BlogPost } from '../types';
import { categoryToSlug } from '../utils/shortsLoader';

interface BlogCardProps {
  post: BlogPost;
  onSelect: (post: BlogPost) => void;
  onSelectCategory?: (category: string) => void;
}

function isPlainLeftClick(e: React.MouseEvent<HTMLAnchorElement>): boolean {
  return !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0;
}

export const BlogCard: React.FC<BlogCardProps> = ({ post, onSelect, onSelectCategory }) => {
  const postHref = `/posts/${post.slug}/`;
  const categoryHref = `/category/${categoryToSlug(post.category)}/`;

  const handlePostClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (isPlainLeftClick(e)) {
      e.preventDefault();
      onSelect(post);
    }
  };

  const handleCategoryClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.stopPropagation();
    if (onSelectCategory && isPlainLeftClick(e)) {
      e.preventDefault();
      onSelectCategory(post.category);
    }
  };

  return (
    <article className="group bg-white dark:bg-[#121824] rounded-xl border border-slate-200 dark:border-slate-800 p-6 sm:p-7 hover:border-slate-400 dark:hover:border-slate-700 transition-all shadow-sm hover:shadow-md flex flex-col justify-between">
      <div>
        {/* Metadata Header */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono mb-2.5">
          <a
            href={categoryHref}
            onClick={handleCategoryClick}
            className="font-bold text-[#d92338] tracking-wider uppercase hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d92338]"
          >
            {post.category}
          </a>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
          <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1 tabular-nums">
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            {post.date}
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
          <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1 tabular-nums">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            {post.readTime}
          </span>
        </div>

        {/* Blog Title (Crawlable Semantic Anchor) */}
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white group-hover:text-[#d92338] dark:group-hover:text-rose-400 transition-colors leading-snug mb-2.5 font-sans">
          <a
            href={postHref}
            onClick={handlePostClick}
            className="hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d92338]"
          >
            {post.title}
          </a>
        </h2>

        {/* Excerpt */}
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-sans line-clamp-3 mb-4">
          {post.excerpt}
        </p>

        {/* Unboxed Tags */}
        {post.tags && post.tags.length > 0 && (
          <div className="flex flex-wrap gap-x-2 gap-y-1 mb-4">
            {post.tags.slice(0, 5).map(t => (
              <span key={t} className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                #{t}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Card Footer */}
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <div>
          By <strong className="text-slate-800 dark:text-slate-200">{post.author}</strong>
        </div>
        <a
          href={postHref}
          onClick={handlePostClick}
          className="text-[#d92338] dark:text-rose-400 font-semibold flex items-center gap-1 group-hover:translate-x-1 transition-transform whitespace-nowrap shrink-0"
        >
          <span>Read Article</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
};
