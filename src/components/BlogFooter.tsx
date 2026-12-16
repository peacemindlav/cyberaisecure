import React from 'react';
import { ShieldCheck, ArrowUp, Rss } from 'lucide-react';

interface BlogFooterProps {
  onGoShorts?: () => void;
}

export const BlogFooter: React.FC<BlogFooterProps> = ({ onGoShorts }) => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="w-full bg-slate-900 text-slate-400 dark:bg-black dark:text-slate-500 border-t border-slate-800 mt-20 font-sans">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pb-8 border-b border-slate-800">
          <a href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-[#d92338] text-white flex items-center justify-center font-bold text-sm">
              <ShieldCheck className="w-4 h-4 text-white" aria-hidden="true" />
            </div>
            <span className="font-extrabold text-white text-base tracking-tight leading-none">
              CyberAi<span className="text-[#d92338] dark:text-rose-400">Secure</span>
            </span>
          </a>

          <div className="flex items-center gap-5 text-xs font-mono">
            <a
              href="/feed.xml"
              className="text-slate-300 hover:text-white transition-colors flex items-center gap-1.5"
            >
              <Rss className="w-3.5 h-3.5 text-[#d92338]" aria-hidden="true" />
              <span>RSS Feed</span>
            </a>
            <button
              type="button"
              onClick={scrollToTop}
              className="text-slate-300 hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Top</span>
            </button>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 font-mono">
          <p>© {new Date().getFullYear()} CyberAiSecure. All rights reserved. · cyberaisecure.com</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href="/shorts/"
              onClick={(e) => {
                if (onGoShorts && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) {
                  e.preventDefault();
                  onGoShorts();
                }
              }}
              className="text-slate-400 hover:text-white transition-colors"
            >
              Shorts
            </a>
            <span className="text-slate-700" aria-hidden="true">·</span>
            <a href="/about/" className="text-slate-400 hover:text-white transition-colors">About</a>
            <span className="text-slate-700" aria-hidden="true">·</span>
            <a href="/contact/" className="text-slate-400 hover:text-white transition-colors">Contact</a>
            <span className="text-slate-700" aria-hidden="true">·</span>
            <a href="/disclaimer/" className="text-slate-400 hover:text-white transition-colors">Disclaimer</a>
            <span className="text-slate-700" aria-hidden="true">·</span>
            <a href="/privacy/" className="text-slate-400 hover:text-white transition-colors">Privacy</a>
            <span className="text-slate-700" aria-hidden="true">·</span>
            <a href="/terms/" className="text-slate-400 hover:text-white transition-colors">Terms</a>
          </div>
        </div>
      </div>
    </footer>
  );
};
