import React, { useState } from 'react';
import { Newspaper, ExternalLink, Flame, MessageCircle, Clock, ChevronDown, ChevronUp, Sparkles, Filter } from 'lucide-react';
import { NewsResponse, NewsHeadlineItem } from '../lib/externalApis';

interface NewsCardProps {
  news: NewsResponse;
}

export const NewsCard: React.FC<NewsCardProps> = ({ news }) => {
  const [expanded, setExpanded] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<string>('all');

  if (!news || !news.headlines || news.headlines.length === 0) return null;

  const { category, headlines, query } = news;

  const filteredHeadlines = selectedFilter === 'all'
    ? headlines
    : selectedFilter === 'hn'
    ? headlines.filter((h) => h.id.startsWith('hn_') || h.source.toLowerCase().includes('hacker news'))
    : headlines.filter((h) => !h.id.startsWith('hn_'));

  const displayList = expanded ? filteredHeadlines : filteredHeadlines.slice(0, 4);

  const categoryName = category.charAt(0).toUpperCase() + category.slice(1);

  return (
    <div className="mt-3 mb-2 rounded-2xl border border-slate-700/60 bg-gradient-to-br from-slate-900/90 via-slate-800/80 to-slate-900/90 p-4 sm:p-5 shadow-xl backdrop-blur-md text-slate-100">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
            <Newspaper className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-base font-bold text-white tracking-tight">
                {query ? `News for "${query}"` : `${categoryName} Headlines`}
              </h4>
              <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-semibold text-indigo-300 border border-indigo-500/30">
                LIVE
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {headlines.length} real-time verified stories from Google News & Hacker News
            </p>
          </div>
        </div>

        {/* Source Filter Switch */}
        {category === 'technology' && (
          <div className="flex items-center rounded-lg bg-black/40 p-0.5 border border-white/10 text-xs">
            <button
              type="button"
              onClick={() => setSelectedFilter('all')}
              className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
                selectedFilter === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setSelectedFilter('hn')}
              className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
                selectedFilter === 'hn'
                  ? 'bg-orange-500 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              HN Top
            </button>
          </div>
        )}
      </div>

      {/* Headlines List */}
      <div className="divide-y divide-white/5 mt-2">
        {displayList.map((item: NewsHeadlineItem) => {
          const isHn = item.id.startsWith('hn_');
          return (
            <div
              key={item.id}
              className="py-3 first:pt-2 last:pb-1 group hover:bg-white/[0.02] rounded-xl px-2 -mx-2 transition"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-sm text-slate-100 hover:text-indigo-300 group-hover:underline flex items-start gap-1.5 transition-colors leading-snug"
                  >
                    <span>{item.title}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 opacity-60 group-hover:opacity-100 shrink-0 mt-0.5" />
                  </a>

                  {item.snippet && item.snippet !== item.title && (
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                      {item.snippet}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] text-slate-400">
                    <span className="font-semibold text-slate-300 bg-white/5 px-2 py-0.5 rounded-md border border-white/5">
                      {item.source}
                    </span>

                    <span className="flex items-center gap-1 text-slate-400">
                      <Clock className="w-3 h-3 text-slate-500" />
                      {item.timeAgo}
                    </span>

                    {item.points !== undefined && (
                      <span className="flex items-center gap-1 text-amber-400 font-medium">
                        <Flame className="w-3 h-3" />
                        {item.points} pts
                      </span>
                    )}

                    {item.commentsCount !== undefined && item.commentsCount > 0 && (
                      <span className="flex items-center gap-1 text-slate-400">
                        <MessageCircle className="w-3 h-3" />
                        {item.commentsCount} comments
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer / Expand Button */}
      {filteredHeadlines.length > 4 && (
        <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-1 text-indigo-400 hover:text-indigo-300 font-medium transition"
          >
            {expanded ? (
              <>
                <ChevronUp className="w-4 h-4" />
                Show Fewer Headlines
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" />
                View All {filteredHeadlines.length} Headlines
              </>
            )}
          </button>
          <span className="text-[11px] text-slate-500">Live External Feeds</span>
        </div>
      )}
    </div>
  );
};
