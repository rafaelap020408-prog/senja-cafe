import React from 'react';
import { ArrowUp } from 'lucide-react';

export const Footer: React.FC = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="w-full bg-[#FAF6F1] border-t border-[#D8CFC4] py-4 px-4 sm:px-6 mt-auto pb-20 lg:pb-4">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between text-center sm:text-left text-xs text-stone-600 gap-2">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1">
          <span>&copy; 2026 Senja Cafe. Sistem POS internal.</span>
          <span className="hidden sm:inline text-stone-300">&bull;</span>
          <span className="text-stone-500 text-[11px]">
            Project: Rafael Aristoteles Purnomo (NIM: 131620260023)
          </span>
        </div>
        <button
          onClick={scrollToTop}
          type="button"
          className="inline-flex items-center gap-1 min-h-[36px] px-2 text-[#8B5E3C] hover:text-[#5B3E27] font-medium hover:underline cursor-pointer shrink-0"
        >
          <span>Kembali ke atas</span>
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
      </div>
    </footer>
  );
};
