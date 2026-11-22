import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, ChevronLeft, Search, Users, Crown, Book, History, Sparkles, Clock, CheckCircle2, SlidersHorizontal } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';
import { BackButton } from './ui/BackButton';
import { ISLAMIC_STORIES } from '../data/islamicStories';
import { useTranslation } from '../i18n';
import { useAppContext } from '../AppContext';
import { getStoriesPreferences, getReadStoryIds, getTodayCompletedStoriesCount, type StoriesPreferences } from '../utils/storiesStorage';
import { STORY_THEMES, STORY_FONTS } from '../utils/storiesTheme';
import { StorySettingsModal } from './StorySettingsModal';

export const STORY_CATEGORIES = [
  { id: 'all', label: 'الكل', icon: Sparkles },
  { id: 'prophets', label: 'قصص الأنبياء', icon: Crown },
  { id: 'companions', label: 'قصص الصحابة', icon: Users },
  { id: 'biography', label: 'السيرة النبوية', icon: Book },
  { id: 'quran', label: 'قصص القرآن', icon: BookOpen },
  { id: 'wisdom', label: 'حكم وعبر', icon: Sparkles },
  { id: 'history', label: 'التاريخ الإسلامي', icon: History },
];

export const IslamicStoriesList: React.FC = () => {
  const navigate = useNavigate();
  const { settings } = useAppContext();
  const { t, isRtl } = useTranslation(settings.appLanguage);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('prophets');
  const [prefs, setPrefs] = useState<StoriesPreferences>(getStoriesPreferences);
  const [todayCompleted, setTodayCompleted] = useState(getTodayCompletedStoriesCount);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [readStories] = useState(getReadStoryIds);
  const themeDef = STORY_THEMES[prefs.theme];
  const fontDef = STORY_FONTS[prefs.fontFamily];
  useEffect(() => {
    const refresh = () => { if (!document.hidden) setTodayCompleted(getTodayCompletedStoriesCount()); };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, []);
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: ISLAMIC_STORIES.length };
    for (const story of ISLAMIC_STORIES) counts[story.category] = (counts[story.category] || 0) + 1;
    return counts;
  }, []);
  const filteredStories = useMemo(() => ISLAMIC_STORIES.filter(story =>
    (activeCategory === 'all' || story.category === activeCategory) &&
    (!searchQuery.trim() || `${story.title} ${story.content}`.includes(searchQuery.trim()))
  ), [searchQuery, activeCategory]);

  return (
    <div data-testid="stories-list" dir={isRtl ? 'rtl' : 'ltr'} className={cn('min-h-full pb-12 text-start', themeDef.isDark ? 'force-dark' : 'force-light', themeDef.pageClass)}>
      {prefs.warmEyeCare && <div className="fixed inset-0 bg-amber-500/[0.06] pointer-events-none z-50" aria-hidden="true" />}
      <header className={cn('sticky top-0 z-30 border-b', themeDef.headerClass)}>
        <div className="flex items-center justify-between gap-2 px-3 py-3">
          <div className="min-w-0 flex items-center gap-2"><BackButton fallbackPath="/library" /><div className="min-w-0"><h1 className="font-black text-lg">{t('sq_title', 'قصص إسلامية')}</h1><p className={cn('text-xs', themeDef.mutedTextClass)}>{t('sq_stories_count', '{{count}} قصة', { count: ISLAMIC_STORIES.length })}</p></div></div>
          <button data-testid="stories-settings" type="button" onClick={() => setIsSettingsOpen(true)} className={cn('flex shrink-0 items-center gap-1.5 rounded-xl border p-2.5 text-xs font-bold cursor-pointer', themeDef.cardClass)}><SlidersHorizontal size={16} /><span>{t('settings')}</span></button>
        </div>
        <nav aria-label={t('sq_categories', 'تصنيفات القصص')} className="flex gap-1.5 overflow-x-auto no-scrollbar px-3 pb-2">
          {STORY_CATEGORIES.map(({ id, label, icon: Icon }) => <button key={id} data-category={id} aria-pressed={activeCategory === id} type="button" onClick={event => { setActiveCategory(id); event.currentTarget.closest('main')?.scrollTo({ top: 0, behavior: 'instant' }); }} className={cn('flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer', activeCategory === id ? themeDef.accentBgClass : themeDef.cardClass)}><Icon size={14} />{t(`sq_cat_${id}`, label)} <span className="opacity-75">({categoryCounts[id] || 0})</span></button>)}
        </nav>
      </header>
      <div className="max-w-4xl mx-auto px-3 sm:px-5 py-4 space-y-4">
        <label className="relative block"><Search className={cn('absolute start-3 top-1/2 -translate-y-1/2', themeDef.mutedTextClass)} size={17} /><input aria-label={t('sq_search_placeholder')} value={searchQuery} onChange={event => setSearchQuery(event.target.value)} placeholder={t('sq_search_placeholder')} className={cn('w-full rounded-2xl border py-3 ps-10 pe-3 text-sm outline-none', themeDef.cardClass)} /></label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredStories.map(story => {
            const read = readStories.includes(story.id);
            const minutes = Math.max(1, Math.ceil(story.content.trim().split(/\s+/).length / 180));
            return <button type="button" key={story.id} data-testid="story-card" onClick={() => navigate(`/stories/${story.id}`)} className={cn('group flex flex-col text-start rounded-2xl border p-4 sm:p-5 shadow-sm cursor-pointer', themeDef.cardClass, themeDef.cardHoverClass)}>
              <div className={cn('mb-3 flex items-center justify-between gap-2 text-xs font-bold', themeDef.mutedTextClass)}><span>{t(`sq_cat_${story.category}`)}</span><span className="flex items-center gap-1"><Clock size={12} />{t('sq_minutes', { count: minutes })}</span></div>
              <h2 dir="rtl" className="text-lg sm:text-xl font-black leading-snug mb-2" style={{ fontFamily: fontDef.cssFamily }}>{story.title}</h2>
              {!prefs.focusMode && prefs.showCardSummary && <p dir="rtl" className={cn('text-base leading-[1.8] line-clamp-4 mb-5', themeDef.isDark ? 'text-slate-200' : 'text-stone-800')} style={{ fontFamily: fontDef.cssFamily }}>{story.content}</p>}
              <div className={cn('mt-auto pt-3.5 border-t flex items-center justify-between gap-2 w-full text-sm sm:text-[15px] font-bold', themeDef.hairlineClass)}><span className="flex items-center gap-1">{read && <CheckCircle2 size={14} />}{t(read ? 'sq_read_done' : 'sq_ready_to_read', read ? 'تمت قراءتها' : 'جاهزة للقراءة')}</span><span className={cn('flex items-center gap-1', themeDef.accentTextClass)}>{t('sq_read_full')}<ChevronLeft size={16} className="ltr:rotate-180" /></span></div>
            </button>;
          })}
        </div>
        {!filteredStories.length && <p className={cn('p-8 text-center font-bold', themeDef.mutedTextClass)}>{t('no_search_results')}</p>}
      </div>
      <StorySettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} prefs={prefs} onChange={setPrefs} todayCompletedCount={todayCompleted} />
    </div>
  );
};
