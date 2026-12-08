import { StorySettingsModal } from './StorySettingsModal';
import { STORY_THEMES, STORY_FONTS, LINE_SPACING_MAP } from '../utils/storiesTheme';
import { getStoriesPreferences, saveStoriesPreferences, getTodayCompletedStoriesCount, getTodayCompletedStoryIds, recordDailyStoryCompletion, recordStoryRead, type StoriesPreferences } from '../utils/storiesStorage';
import React, { useMemo, useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Share2,
  Heart,
  Clock,
  Users,
  Crown,
  Book,
  BookOpen,
  History,
  Sparkles,
  Check,
  BookOpenText,
  BookmarkCheck,
  Award,
  SlidersHorizontal,
  Copy,
  List,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { cn, copyTextToClipboard, triggerHaptic } from '../lib/utils';
import { BackButton } from './ui/BackButton';
import { shareContent } from '../lib/utils';
import { ISLAMIC_STORIES } from '../data/islamicStories';
import { useAppContext } from '../AppContext';
import { useTranslation } from '../i18n';

const CATEGORIES = [
  { id: 'all', label: 'الكل', icon: Sparkles, color: 'from-amber-500 to-orange-600' },
  { id: 'prophets', label: 'قصص الأنبياء', icon: Crown, color: 'from-emerald-500 to-teal-600' },
  { id: 'companions', label: 'قصص الصحابة', icon: Users, color: 'from-blue-500 to-indigo-600' },
  { id: 'biography', label: 'السيرة النبوية', icon: Book, color: 'from-rose-500 to-pink-600' },
  { id: 'quran', label: 'قصص القرآن', icon: BookOpen, color: 'from-purple-500 to-fuchsia-600' },
  { id: 'history', label: 'التاريخ الإسلامي', icon: History, color: 'from-cyan-500 to-blue-600' },
];

const getCategoryDetails = (categoryId: string) => {
  return CATEGORIES.find(c => c.id === categoryId) || CATEGORIES[0];
};

const getReadingTime = (text: string, t: (k: string, d?: string, p?: any) => string) => {
  const words = text.trim().split(/\s+/).length;
  const minutes = Math.max(1, Math.ceil(words / 180));
  return t('sq_minutes', '{{count}} دقيقة', { count: minutes });
};

export const IslamicStoryDetail: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { toggleFavoriteUnified, progress, addPoints, settings } = useAppContext();
  const { t, isRtl } = useTranslation(settings.appLanguage);
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(copyTimer.current), []);
  const copyWithFeedback = async (key: string, text: string) => {
    if (!(await copyTextToClipboard(text))) return;
    triggerHaptic('light');
    setCopiedKey(key);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopiedKey(null), 2000);
  };

  // Font size state
  const [prefs, setPrefs] = useState<StoriesPreferences>(getStoriesPreferences);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [todayCompleted, setTodayCompleted] = useState(getTodayCompletedStoriesCount);
  const [reflectionAnswer, setReflectionAnswer] = useState<string | null>(null);
  const celebrationTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(celebrationTimer.current), []);
  const themeDef = STORY_THEMES[prefs.theme];
  const fontDef = STORY_FONTS[prefs.fontFamily];
  const fontSize = prefs.fontSize;
  const setFontSize = (change: number | ((previous: number) => number)) => {
    setPrefs(previous => {
      const next = { ...previous, fontSize: Math.min(28, Math.max(16, typeof change === 'function' ? change(previous.fontSize) : change)) };
      saveStoriesPreferences(next);
      return next;
    });
  }; // default 20px for high readability

  // Scroll Progress
  const [scrollProgress, setScrollProgress] = useState<number>(0);

  // Mark as Read state
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [celebrate, setCelebrate] = useState<boolean>(false);

  const storyIndex = useMemo(() => ISLAMIC_STORIES.findIndex(s => s.id === id), [id]);
  const story = storyIndex >= 0 ? ISLAMIC_STORIES[storyIndex] : undefined;
  const prevStory = storyIndex > 0 ? ISLAMIC_STORIES[storyIndex - 1] : undefined;
  const nextStory = storyIndex >= 0 && storyIndex < ISLAMIC_STORIES.length - 1 ? ISLAMIC_STORIES[storyIndex + 1] : undefined;

  const isFavorite = useMemo(() => {
    return (progress.favorites || []).some(fav => fav.id === id && fav.type === 'story');
  }, [progress.favorites, id]);

  // Load completion status and handle scroll listener
  useEffect(() => {
    if (!story) return;

    // Load completed state
    setIsCompleted(getTodayCompletedStoryIds().includes(story.id));
    setReflectionAnswer(null);
    setQuizAnswer(null);
    setCelebrate(false);
    document.querySelector('main')?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });

    // The app scrolls its <main>, rather than window. One passive listener and one frame.
    const main = document.querySelector('main');
    let frame = 0;
    const updateProgress = () => {
      frame = 0;
      if (!main) return;
      const range = main.scrollHeight - main.clientHeight;
      setScrollProgress(range > 0 ? Math.min(100, Math.max(0, main.scrollTop / range * 100)) : 100);
    };
    const handleScroll = () => { if (!frame) frame = requestAnimationFrame(updateProgress); };
    updateProgress();
    main?.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      main?.removeEventListener('scroll', handleScroll);
      cancelAnimationFrame(frame);
    };
  }, [story]);

  if (!story) {
    return (
      <div className="min-h-screen bg-white dark:bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 bg-slate-100 dark:bg-slate-900 rounded-full flex items-center justify-center text-slate-400 mb-4">
          <BookOpen size={32} />
        </div>
        <h2 className="text-2xl font-black text-slate-800 dark:text-white mb-2">{t('sq_not_found_title', 'القصة غير موجودة')}</h2>
        <p className="text-slate-500 dark:text-slate-400 mb-6 font-bold">{t('sq_not_found_desc', 'عذراً، لم نتمكن من العثور على القصة التي تبحث عنها.')}</p>
        <button
          onClick={() => navigate('/stories')}
          className="bg-amber-500 hover:bg-amber-400 text-white px-6 py-3.5 rounded-2xl font-black shadow-lg shadow-amber-500/20 cursor-pointer"
        >
          {t('sq_back_to_list', 'العودة لقائمة القصص')}
        </button>
      </div>
    );
  }

  const categoryDetails = getCategoryDetails(story.category);
  const Icon = categoryDetails.icon;
  const readingTime = getReadingTime(story.content, t);

  // Share story
  const handleShare = async () => {
    const text = t('sq_share_text', '📖 *{{title}}*\n\nاقرأ هذه القصة الملهمة وغيرها من السير والقصص الإسلامية عبر تطبيق أذكار المؤمن.\n\nرابط القصة:', { title: story.title });
    await shareContent(story.title, text, window.location.href);
  };

  // Toggle Completed status and reward points
  const handleMarkAsCompleted = () => {
    if (getTodayCompletedStoryIds().includes(story.id)) return;
    const firstRead = recordStoryRead(story.id);
    recordDailyStoryCompletion(story.id);
    setTodayCompleted(getTodayCompletedStoriesCount());
    setIsCompleted(true);
    if (firstRead) {
      addPoints(30);
      setCelebrate(true);
      clearTimeout(celebrationTimer.current);
      celebrationTimer.current = setTimeout(() => setCelebrate(false), 4000);
    }
  };

  return (
    <div data-testid="story-detail" className={cn('min-h-full pb-12 text-start', themeDef.pageClass, themeDef.isDark ? 'force-dark' : 'force-light')}>
      {prefs.warmEyeCare && <div className="fixed inset-0 bg-amber-500/[0.06] pointer-events-none z-50" aria-hidden="true" />}
      
      {/* Sticky Top Header */}
      <div className={cn("sticky top-0 z-40 border-b", themeDef.headerClass)}>
        <div className="px-3 sm:px-4 py-3.5 flex items-center justify-between gap-2 w-full">
          <div className="flex items-center gap-1 min-w-0">
            <BackButton />
            <span className={cn('text-xs font-black hidden sm:inline truncate', themeDef.mutedTextClass)}>{t('sq_story_details', 'تفاصيل القصة')}</span>
          </div>

          {/* Scroll progress bar */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-100 dark:bg-slate-800 pointer-events-none">
            <div className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-75" style={{ width: `${scrollProgress}%` }} />
          </div>

          {/* Clean reading toolbar: font size, reader settings, favorite, share (no audio controls) */}
          <div className="flex items-center gap-1 sm:gap-2">
            <div className={cn('flex items-center rounded-xl border p-0.5', themeDef.cardClass, themeDef.hairlineClass)}>
              <button
                type="button"
                onClick={() => setFontSize(prev => Math.max(16, prev - 2))}
                disabled={fontSize <= 16}
                className="min-w-[34px] min-h-[36px] text-xs font-bold disabled:opacity-30 cursor-pointer"
                title={t('sq_font_decrease', 'تصغير الخط')}
                aria-label={t('sq_font_decrease', 'تصغير الخط')}
              >
                أ-
              </button>
              <button
                type="button"
                onClick={() => setFontSize(prev => Math.min(28, prev + 2))}
                disabled={fontSize >= 28}
                className="min-w-[34px] min-h-[36px] text-xs font-bold disabled:opacity-30 cursor-pointer"
                title={t('sq_font_increase', 'تكبير الخط')}
                aria-label={t('sq_font_increase', 'تكبير الخط')}
              >
                أ+
              </button>
            </div>

            <button
              type="button"
              data-testid="story-detail-settings"
              onClick={() => setIsSettingsOpen(true)}
              className={cn(
                'min-h-[38px] px-2.5 rounded-xl border text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors',
                themeDef.cardClass,
                themeDef.cardHoverClass
              )}
              title={t('settings')}
              aria-label={t('settings')}
            >
              <SlidersHorizontal size={14} className={themeDef.accentTextClass} />
              <span className="hidden sm:inline">{t('settings')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                toggleFavoriteUnified({
                  id: story.id,
                  type: 'story',
                  title: story.title,
                  subtitle: t(`sq_cat_${story.category}`, getCategoryDetails(story.category).label),
                  route: `/stories/${story.id}`
                });
              }}
              aria-pressed={isFavorite}
              className={cn(
                'min-w-[38px] min-h-[38px] rounded-xl border flex items-center justify-center cursor-pointer transition-colors active:scale-90',
                themeDef.hairlineClass,
                isFavorite
                  ? 'text-rose-600 bg-rose-500/10 border-rose-500/30'
                  : themeDef.mutedTextClass
              )}
              title={t('sq_add_favorite', 'أضف للمفضلة')}
              aria-label={t('sq_add_favorite', 'أضف للمفضلة')}
            >
              <Heart size={16} className={isFavorite ? 'fill-current' : ''} />
            </button>

            <button
              type="button"
              onClick={handleShare}
              className={cn(
                'min-w-[38px] min-h-[38px] rounded-xl border flex items-center justify-center cursor-pointer transition-colors active:scale-90',
                themeDef.hairlineClass,
                themeDef.mutedTextClass
              )}
              title={t('sq_share_story', 'مشاركة القصة')}
              aria-label={t('sq_share_story', 'مشاركة القصة')}
            >
              <Share2 size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Hero Header with category specific color */}
      <div className={cn("pt-8 pb-12 px-6 bg-gradient-to-br text-white relative overflow-hidden shadow-inner", categoryDetails.color)}>
        <div className="absolute inset-0 bg-[url('/images/arabesque.png')] opacity-10 mix-blend-overlay"></div>
        <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="w-full relative z-10 space-y-3">
          <span className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-md px-3.5 py-1.5 rounded-xl text-xs font-black shadow-sm border border-white/10 uppercase">
            <Icon size={12} />
            {t(`sq_cat_${story.category}`, categoryDetails.label)}
          </span>
          
          <h1 dir="rtl" className="text-3xl sm:text-4xl md:text-5xl font-black leading-tight drop-shadow-md text-start">
            {story.title}
          </h1>
          {(story.epithet || story.eraAndPlace) && (
            <div dir="rtl" className="space-y-1 text-start">
              {story.epithet && <p className="text-sm sm:text-base font-bold text-white/90">{story.epithet}</p>}
              {story.eraAndPlace && <p className="text-xs font-bold text-white/75">{story.eraAndPlace}</p>}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 text-white/90 text-xs font-bold pt-2">
            <span className="flex items-center gap-1.5 bg-black/10 px-3 py-1.5 rounded-xl backdrop-blur-sm">
              <Clock size={13} />
              <span>{t('sq_reading_time', 'وقت القراءة: {{time}}', { time: readingTime })}</span>
            </span>
            <span className="flex items-center gap-1.5 bg-black/10 px-3 py-1.5 rounded-xl backdrop-blur-sm">
              <BookOpenText size={13} />
              <span>{t('sq_word_count', 'عدد الكلمات: {{count}} كلمة', { count: story.content.trim().split(/\s+/).length })}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Content Area */}

      <div className="px-3 sm:px-6 mt-5 w-full space-y-5">
        
        {/* Story completed notification banner */}
        <AnimatePresence>
          {celebrate && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white p-4.5 rounded-2xl text-center shadow-lg flex flex-col items-center justify-center gap-2"
            >
              <Award size={32} className="text-amber-300 animate-bounce" />
              <h4 className="text-lg font-black">{t('sq_congrats', 'تهانينا! لقد أتممت قراءة القصة بنجاح')}</h4>
              <p className="text-xs text-emerald-50 font-bold">{t('sq_points_added', 'تمت إضافة +30 نقطة إيمانية إلى رصيدك وزيادة مستوى تقدمك!')}</p>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className={cn("rounded-3xl p-4 sm:p-8 shadow-md border relative", themeDef.cardClass)}
        >
          {/* Main paragraphs */}
          {story.chapters?.length ? (
            <div
              data-testid="story-reading-text" className="text-start space-y-5" dir="rtl"
              style={{
                fontSize: `${fontSize}px`,
                lineHeight: LINE_SPACING_MAP[prefs.lineSpacing].value,
                fontFamily: fontDef.cssFamily
              }}
            >
              {story.summary && !prefs.focusMode && (
                <p data-testid="story-summary" className={cn('rounded-2xl border px-4 py-3 text-[0.9em] font-bold', themeDef.ayahBoxClass)}>
                  {story.summary}
                </p>
              )}

              {story.chapters.length > 1 && !prefs.focusMode && (
                <nav aria-label={t('p6s_chapters_index', 'فهرس الفصول')} className="space-y-2" style={{ fontSize: '14px', lineHeight: 1.5 }}>
                  <p className={cn('flex items-center gap-1.5 text-xs font-black', themeDef.mutedTextClass)} dir={isRtl ? 'rtl' : 'ltr'}>
                    <List size={14} /> {t('p6s_chapters_index', 'فهرس الفصول')}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {story.chapters.map((chapter) => (
                      <button
                        key={chapter.id}
                        type="button"
                        onClick={() => document.getElementById(`story-chapter-${chapter.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                        className={cn('rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer text-start', themeDef.cardClass, themeDef.cardHoverClass)}
                      >
                        {chapter.title}
                      </button>
                    ))}
                  </div>
                </nav>
              )}

              {story.chapters.map((chapter) => (
                <section key={chapter.id} id={`story-chapter-${chapter.id}`} data-testid="story-chapter" className="scroll-mt-24 space-y-3">
                  <h2 className={cn('text-[1.08em] font-black leading-snug', themeDef.accentTextClass)}>{chapter.title}</h2>
                  {chapter.body.split('\n\n').map((para, i) => <p key={i}>{para}</p>)}
                  {chapter.ayahText && (
                    <div className={cn('rounded-2xl border-s-4 px-3 py-2.5', prefs.highlightVerses ? themeDef.ayahBoxClass : 'border-current/20')}>
                      <p className={cn('font-extrabold', prefs.highlightVerses && themeDef.accentTextClass)}>﴿{chapter.ayahText}﴾</p>
                      <div className="mt-1.5 flex items-center justify-between gap-2" style={{ fontSize: '12px', lineHeight: 1.4 }}>
                        {chapter.ayahRef ? <span className={cn('font-bold', themeDef.mutedTextClass)}>{chapter.ayahRef}</span> : <span />}
                        <button
                          type="button"
                          onClick={() => copyWithFeedback(`ayah-${chapter.id}`, `﴿${chapter.ayahText}﴾${chapter.ayahRef ? ` [${chapter.ayahRef}]` : ''}`)}
                          className={cn('flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 font-bold cursor-pointer', themeDef.cardClass)}
                        >
                          {copiedKey === `ayah-${chapter.id}` ? <Check size={12} /> : <Copy size={12} />}
                          {copiedKey === `ayah-${chapter.id}` ? t('p6s_copied', 'تم النسخ') : t('p6s_copy_ayah', 'نسخ الآية')}
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              ))}

              {story.lessons && story.lessons.length > 0 && (
                <section data-testid="story-lessons" className={cn('rounded-2xl border p-4 space-y-2', themeDef.cardClass)}>
                  <div className="flex items-center justify-between gap-2" style={{ fontSize: '14px', lineHeight: 1.5 }}>
                    <h3 className="flex items-center gap-1.5 font-black" dir={isRtl ? 'rtl' : 'ltr'}><Lightbulb size={16} className="text-amber-500" />{t('p6s_lessons', 'دروس وعبر')}</h3>
                    <button
                      type="button"
                      onClick={() => copyWithFeedback('lessons', `${story.title}\n\n${story.lessons!.map((l) => `• ${l}`).join('\n')}`)}
                      className={cn('flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-xs font-bold cursor-pointer', themeDef.cardClass)}
                    >
                      {copiedKey === 'lessons' ? <Check size={12} /> : <Copy size={12} />}
                      {copiedKey === 'lessons' ? t('p6s_copied', 'تم النسخ') : t('p6s_copy_lessons', 'نسخ الدروس')}
                    </button>
                  </div>
                  <ul className="space-y-1.5 list-disc ps-5 text-[0.92em]">
                    {story.lessons.map((lesson, i) => <li key={i}>{lesson}</li>)}
                  </ul>
                </section>
              )}
            </div>
          ) : (
          <div 
            data-testid="story-reading-text" className="text-start whitespace-pre-line" dir="rtl"
            style={{ 
              fontSize: `${fontSize}px`, 
              lineHeight: LINE_SPACING_MAP[prefs.lineSpacing].value,
              fontFamily: fontDef.cssFamily
            }}
          >
            {story.content.split('\n\n').map((para, i) => {
              // Beautify quotes or Quranic verses if we detect quotes
              const isQuote = para.trim().startsWith('"') || para.trim().startsWith('«') || para.trim().startsWith('قوله تعالى:');
              return (
                <p 
                  key={i} 
                  className={cn(
                    "mb-4", 
                    isQuote && prefs.highlightVerses
                      ? cn("px-3 py-2.5 rounded-2xl border-s-4 font-extrabold", themeDef.ayahBoxClass, themeDef.accentTextClass)
                      : ""
                  )}
                >
                  {para}
                </p>
              );
            })}
          </div>
          )}

          {/* Ending Advice Box */}
          {prefs.showQuiz && story.quiz && <section data-testid="story-quiz" className={cn('mt-6 rounded-2xl border p-4 space-y-3', themeDef.ayahBoxClass)}>
            <h3 className="font-black">{t('p6s_quiz_title', 'سؤال للتدبر')}</h3>
            <p dir="rtl" className="font-bold">{story.quiz.question}</p>
            <div className="grid gap-2">{story.quiz.options.map((option, index) => <button type="button" key={index} dir="rtl" onClick={() => setQuizAnswer(index)} aria-pressed={quizAnswer === index} className={cn('border rounded-xl px-3 py-2 text-sm font-bold cursor-pointer text-start', quizAnswer === index ? (index === story.quiz!.correctIndex ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-rose-500/15 border-rose-500/40') : themeDef.cardClass)}>{option}</button>)}</div>
            {quizAnswer !== null && <div role="status" className="space-y-1"><p className="font-bold">{t(quizAnswer === story.quiz.correctIndex ? 'sq_reflection_correct' : 'p6s_quiz_retry', quizAnswer === story.quiz.correctIndex ? 'أحسنت! إجابة صحيحة.' : 'إجابة غير صحيحة، حاول مرة أخرى.')}</p>{quizAnswer === story.quiz.correctIndex && story.quiz.explanation && <p dir="rtl" className="text-sm">{story.quiz.explanation}</p>}</div>}
          </section>}

          {prefs.showQuiz && !story.quiz && <section data-testid="story-reflection" className={cn('mt-6 rounded-2xl border p-4 space-y-3', themeDef.ayahBoxClass)}>
            <h3 className="font-black">{t('sq_reflection_question', 'إلى أي قسم تنتمي هذه القصة؟')}</h3>
            <div className="flex flex-wrap gap-2">{['prophets', 'companions', 'biography', 'quran', 'history', 'wisdom'].map(category => <button type="button" key={category} onClick={() => setReflectionAnswer(category)} aria-pressed={reflectionAnswer === category} className={cn('border rounded-xl px-3 py-2 text-sm font-bold cursor-pointer', reflectionAnswer === category ? themeDef.accentBgClass : themeDef.cardClass)}>{t(`sq_cat_${category}`)}</button>)}</div>
            {reflectionAnswer && <p role="status" className="font-bold">{t(reflectionAnswer === story.category ? 'sq_reflection_correct' : 'sq_reflection_retry', reflectionAnswer === story.category ? 'أحسنت! إجابة صحيحة.' : 'حاول مرة أخرى، واستعن بعنوان القصة ومضمونها.')}</p>}
          </section>}

          <div className="mt-12 p-6 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-850 dark:to-slate-900 border border-slate-200/50 dark:border-slate-800 text-center text-slate-600 dark:text-slate-300">
            <Sparkles size={24} className="mx-auto mb-3 text-amber-500 opacity-70 animate-pulse" />
            <p className="italic font-black text-base sm:text-lg text-slate-700 dark:text-slate-300">
              "لَقَدْ كَانَ فِي قَصَصِهِمْ عِبْرَةٌ لِأُولِي الْأَلْبَابِ"
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 font-bold mt-2">سورة يوسف - الآية ١١١</p>
          </div>

          {/* Interactive Mark as Completed Button */}
          <div className="mt-10 pt-8 border-t border-slate-100 dark:border-slate-800/60 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-start">
              <h5 className="text-sm font-black text-slate-700 dark:text-slate-300">{t('sq_finished_q', 'هل أكملت القراءة؟')}</h5>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 font-bold">{t('sq_finished_hint', 'اضغط لتسجيل قراءة القصة والحصول على نقاط المكافأة')}</p>
            </div>

            {isCompleted ? (
              <div className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 font-black px-5 py-3 rounded-2xl border border-emerald-500/10 text-xs shadow-inner">
                <Check size={16} className="stroke-[3]" />
                <span>{t('sq_recorded_today', 'سُجلت قراءة القصة اليوم')}</span>
              </div>
            ) : (
              <button
                onClick={handleMarkAsCompleted}
                className="w-full sm:w-auto bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white px-6 py-4 rounded-2xl font-black text-xs shadow-lg shadow-emerald-600/20 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <BookmarkCheck size={16} />
                <span>{t('sq_record_today', 'تسجيل قراءة اليوم')}</span>
              </button>
            )}
          </div>
        </motion.div>

        {(prevStory || nextStory) && (
          <nav aria-label={t('p6s_more_stories', 'قصص أخرى')} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {prevStory ? (
              <button type="button" data-testid="story-prev" onClick={() => navigate(`/stories/${prevStory.id}`, { replace: true })} className={cn('flex items-center gap-3 rounded-2xl border p-4 text-start cursor-pointer', themeDef.cardClass, themeDef.cardHoverClass)}>
                {isRtl ? <ChevronRight size={20} className="shrink-0" /> : <ChevronLeft size={20} className="shrink-0" />}
                <span className="min-w-0"><span className={cn('block text-xs font-bold', themeDef.mutedTextClass)}>{t('p6s_prev_story', 'القصة السابقة')}</span><span dir="rtl" className="block font-black leading-snug">{prevStory.title}</span></span>
              </button>
            ) : <span className="hidden sm:block" />}
            {nextStory && (
              <button type="button" data-testid="story-next" onClick={() => navigate(`/stories/${nextStory.id}`, { replace: true })} className={cn('flex items-center justify-between gap-3 rounded-2xl border p-4 text-start cursor-pointer', themeDef.cardClass, themeDef.cardHoverClass)}>
                <span className="min-w-0"><span className={cn('block text-xs font-bold', themeDef.mutedTextClass)}>{t('p6s_next_story', 'القصة التالية')}</span><span dir="rtl" className="block font-black leading-snug">{nextStory.title}</span></span>
                {isRtl ? <ChevronLeft size={20} className="shrink-0" /> : <ChevronRight size={20} className="shrink-0" />}
              </button>
            )}
          </nav>
        )}
      </div>
      <StorySettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} prefs={prefs} onChange={setPrefs} todayCompletedCount={todayCompleted} />
    </div>
  );
};
