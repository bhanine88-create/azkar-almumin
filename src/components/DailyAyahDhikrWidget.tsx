import React, { useState, useEffect, useCallback, useMemo, useRef, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BookOpen,
  ScrollText,
  RefreshCw,
  Download,
  Share2,
  LayoutGrid,
  Loader2,
  Check,
} from 'lucide-react';
import { useTranslation } from '../i18n';
import { useAppContext } from '../AppContext';
import { INSPIRATIONS, Inspiration } from '../data/inspirations';
import { cn, triggerHaptic } from '../lib/utils';
import { lazyRetry } from '../lib/lazyRetry';

// Phase 6: the Islamic cards studio and its PNG export load on demand.
const IslamicCardsModal = lazyRetry(() => import('./IslamicCardsModal'), 'IslamicCardsModal');
const loadCardExport = () => import('../utils/islamicCardExport');

/** The 114 surah names in reading order, normalised (no diacritics, plain alif, ه for ة). */
const SURAH_NAMES_NORMALISED = 'الفاتحه|البقره|ال عمران|النساء|المائده|الانعام|الاعراف|الانفال|التوبه|يونس|هود|يوسف|الرعد|ابراهيم|الحجر|النحل|الاسراء|الكهف|مريم|طه|الانبياء|الحج|المؤمنون|النور|الفرقان|الشعراء|النمل|القصص|العنكبوت|الروم|لقمان|السجده|الاحزاب|سبا|فاطر|يس|الصافات|ص|الزمر|غافر|فصلت|الشوري|الزخرف|الدخان|الجاثيه|الاحقاف|محمد|الفتح|الحجرات|ق|الذاريات|الطور|النجم|القمر|الرحمن|الواقعه|الحديد|المجادله|الحشر|الممتحنه|الصف|الجمعه|المنافقون|التغابن|الطلاق|التحريم|الملك|القلم|الحاقه|المعارج|نوح|الجن|المزمل|المدثر|القيامه|الانسان|المرسلات|النبا|النازعات|عبس|التكوير|الانفطار|المطففين|الانشقاق|البروج|الطارق|الاعلي|الغاشيه|الفجر|البلد|الشمس|الليل|الضحي|الشرح|التين|العلق|القدر|البينه|الزلزله|العاديات|القارعه|التكاثر|العصر|الهمزه|الفيل|قريش|الماعون|الكوثر|الكافرون|النصر|المسد|الاخلاص|الفلق|الناس'.split('|');

const normaliseSurahName = (name: string) =>
  name
    .replace(/[ً-ٰٕ۟-ۭـ]/g, '')
    .replace(/ٱ/g, 'ا')
    .replace(/^سورة\s+/, '')
    .trim()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');

/** Other names some sources use for a surah. */
const SURAH_ALIASES: Record<string, number> = { 'الانشراح': 94, 'الشرح': 94, 'الاسراء': 17, 'بني اسرائيل': 17, 'غافر': 40, 'المؤمن': 40, 'فصلت': 41 };

/**
 * Localizes a verse reference like "سورة الحديد - 4" or "سورة الشرح: 5-6" for
 * non-Arabic UI languages; any other text is returned unchanged.
 */
export const localizeSurahRef = (
  source: string,
  t: (key: string, fallback?: string, params?: Record<string, any>) => string
): string => {
  const m = source.match(/^سورة\s+(.+?)\s*[-:]\s*(\d+(?:\s*[-–]\s*\d+)?)$/);
  if (!m) return source;
  const key = normaliseSurahName(m[1]);
  const num = SURAH_ALIASES[key] || SURAH_NAMES_NORMALISED.indexOf(key) + 1;
  if (!num) return source;
  const name = t(`ui_surah_${num}`, m[1].trim());
  return t('ui_surah_ref', 'سورة {{name}} - {{ayah}}', { name, ayah: m[2].replace(/\s+/g, '') });
};

const DailyAyahDhikrWidgetContent: React.FC = () => {
  const { settings } = useAppContext();
  const { t, isRtl } = useTranslation(settings.appLanguage);

  const verses = useMemo(() => INSPIRATIONS.filter((item) => item.type === 'verse'), []);
  const hadiths = useMemo(() => INSPIRATIONS.filter((item) => item.type === 'hadith'), []);

  const [ayahHistory, setAyahHistory] = useState<Inspiration[]>([]);
  const [ayahPos, setAyahPos] = useState(0);

  const [hadithHistory, setHadithHistory] = useState<Inspiration[]>([]);
  const [hadithPos, setHadithPos] = useState(0);

  const [activeTab, setActiveTab] = useState<'ayah' | 'hadith'>('ayah');
  const [isAnimating, setIsAnimating] = useState(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  // The studio (and html-to-image) load on first open, not with the Home screen.
  const [galleryMounted, setGalleryMounted] = useState(false);
  useEffect(() => {
    if (isGalleryOpen) setGalleryMounted(true);
  }, [isGalleryOpen]);
  const [cardBusyAction, setCardBusyAction] = useState<'download' | 'share' | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const pickRandom = (items: Inspiration[], excludeText?: string): Inspiration => {
    if (items.length <= 1) return items[0];
    let candidate = items[Math.floor(Math.random() * items.length)];
    let guard = 0;
    while (excludeText && candidate.text === excludeText && guard < 10) {
      candidate = items[Math.floor(Math.random() * items.length)];
      guard++;
    }
    return candidate;
  };

  useEffect(() => {
    if (verses.length > 0 && ayahHistory.length === 0) {
      setAyahHistory([pickRandom(verses)]);
      setAyahPos(0);
    }
    if (hadiths.length > 0 && hadithHistory.length === 0) {
      setHadithHistory([pickRandom(hadiths)]);
      setHadithPos(0);
    }
  }, [verses, hadiths, ayahHistory.length, hadithHistory.length]);

  const currentAyah = ayahHistory[ayahPos];
  const currentHadith = hadithHistory[hadithPos];
  const currentContent = activeTab === 'ayah' ? currentAyah : currentHadith;

  const getNextContent = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      if (isAnimating) return;
      triggerHaptic('light');
      setIsAnimating(true);

      setTimeout(() => {
        if (activeTab === 'ayah') {
          if (ayahPos < ayahHistory.length - 1) {
            setAyahPos((p) => p + 1);
          } else {
            const nextItem = pickRandom(verses, currentAyah?.text);
            setAyahHistory((prev) => [...prev.slice(-19), nextItem]);
            setAyahPos((p) => Math.min(p + 1, 19));
          }
        } else {
          if (hadithPos < hadithHistory.length - 1) {
            setHadithPos((p) => p + 1);
          } else {
            const nextItem = pickRandom(hadiths, currentHadith?.text);
            setHadithHistory((prev) => [...prev.slice(-19), nextItem]);
            setHadithPos((p) => Math.min(p + 1, 19));
          }
        }
        setIsAnimating(false);
      }, 180);
    },
    [
      isAnimating,
      activeTab,
      ayahPos,
      ayahHistory.length,
      verses,
      currentAyah,
      hadithPos,
      hadithHistory.length,
      hadiths,
      currentHadith,
    ]
  );

  const feedbackTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(feedbackTimer.current), []);
  const showTempFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    window.clearTimeout(feedbackTimer.current);
    feedbackTimer.current = window.setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  const handleDirectDownloadCard = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentContent || cardBusyAction) return;
    triggerHaptic('light');
    setCardBusyAction('download');
    try {
      const theme = currentContent.type === 'hadith' ? 'amber' : 'emerald';
      const { generateIslamicCardPngBlob, saveIslamicCardPng } = await loadCardExport();
      const blob = await generateIslamicCardPngBlob(null, {
        item: currentContent,
        theme,
        aspect: 'square',
        fontFamily: 'Amiri, serif',
        includeTafsir: true,
      });
      const filename =
        currentContent.type === 'verse'
          ? `athkar-ayah-${currentContent.surahNumber || 1}.png`
          : `athkar-hadith.png`;
      await saveIslamicCardPng(blob, filename, t('p6k_share_dialog', 'مشاركة البطاقة الإسلامية'));
      showTempFeedback(t('p6k_toast_saved', 'تم حفظ البطاقة'));
    } catch (err) {
      console.error('Failed to download card from widget:', err);
    } finally {
      setCardBusyAction(null);
    }
  };

  const handleDirectShareCard = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentContent || cardBusyAction) return;
    triggerHaptic('light');
    setCardBusyAction('share');
    try {
      const theme = currentContent.type === 'hadith' ? 'amber' : 'emerald';
      const { generateIslamicCardPngBlob, shareIslamicCardWithAppPromo } = await loadCardExport();
      const blob = await generateIslamicCardPngBlob(null, {
        item: currentContent,
        theme,
        aspect: 'square',
        fontFamily: 'Amiri, serif',
        includeTafsir: true,
      });
      const filename =
        currentContent.type === 'verse'
          ? `athkar-ayah-${currentContent.surahNumber || 1}.png`
          : `athkar-hadith.png`;
      const outcome = await shareIslamicCardWithAppPromo(blob, currentContent, filename, t('p6k_share_dialog', 'مشاركة البطاقة الإسلامية'));
      if (outcome === 'copied_and_downloaded') {
        showTempFeedback(t('p6k_toast_downloaded_copied_short', 'تم التنزيل والنسخ للمشاركة'));
      } else {
        showTempFeedback(t('p6k_toast_shared_short', 'تمت المشاركة'));
      }
    } catch (err) {
      console.error('Failed to share card from widget:', err);
    } finally {
      setCardBusyAction(null);
    }
  };

  if (!currentAyah || !currentHadith || !currentContent) return null;

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 20 },
        show: { opacity: 1, y: 0 },
      }}
      className="px-1 relative"
    >
      <div
        role="button"
        tabIndex={0}
        onClick={() => {
          triggerHaptic('light');
          setIsGalleryOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerHaptic('light');
            setIsGalleryOpen(true);
          }
        }}
        aria-label={t('p6k_open_gallery', 'اضغط لفتح معرض البطاقات الإسلامية للتحميل والمشاركة')}
        className={cn(
          'w-full relative rounded-3xl overflow-hidden shadow-xl border p-4 transition-colors duration-700 group cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-white/80',
          activeTab === 'ayah'
            ? 'bg-gradient-to-br from-teal-900 via-emerald-800 to-teal-950 border-emerald-500/30 shadow-emerald-900/20'
            : 'bg-gradient-to-br from-amber-900 via-orange-800 to-amber-950 border-amber-500/30 shadow-amber-900/20',
          isRtl ? 'text-right' : 'text-left'
        )}
      >
        {/* Decorative Background Elements */}
        <div
          className="absolute inset-0 opacity-[0.05] mix-blend-overlay pointer-events-none"
          style={{ backgroundImage: "url('/images/arabesque.png')" }}
        />
        <div
          className={cn(
            'absolute -top-20 -right-20 w-64 h-64 rounded-full blur-3xl pointer-events-none transition-colors duration-700 mix-blend-screen opacity-50',
            activeTab === 'ayah' ? 'bg-emerald-400/20' : 'bg-amber-400/20'
          )}
        />
        <div
          className={cn(
            'absolute -bottom-20 -left-20 w-64 h-64 rounded-full blur-3xl pointer-events-none transition-colors duration-700 mix-blend-screen opacity-50',
            activeTab === 'ayah' ? 'bg-teal-400/20' : 'bg-orange-400/20'
          )}
        />

        <div className="relative z-10 flex flex-col min-h-[180px] justify-between">
          {/* Header Controls */}
          <div className="flex items-center justify-between gap-2 mb-2">
            <div
              onClick={(e) => e.stopPropagation()}
              className={cn(
                'flex items-center gap-1 min-w-0 bg-black/20 backdrop-blur-md p-1 rounded-2xl border border-white/10',
                isRtl ? 'flex-row' : 'flex-row-reverse'
              )}
            >
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setActiveTab('ayah');
                }}
                className={cn(
                  'px-2.5 min-[380px]:px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all duration-300 flex items-center gap-1.5 cursor-pointer min-w-0',
                  activeTab === 'ayah'
                    ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/25'
                    : 'text-emerald-100/50 hover:text-emerald-100/80'
                )}
              >
                <BookOpen size={14} className="shrink-0" />
                <span className="truncate">{t('quranic_verses')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setActiveTab('hadith');
                }}
                className={cn(
                  'px-2.5 min-[380px]:px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all duration-300 flex items-center gap-1.5 cursor-pointer min-w-0',
                  activeTab === 'hadith'
                    ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/25'
                    : 'text-amber-100/50 hover:text-amber-100/80'
                )}
              >
                <ScrollText size={14} className="shrink-0" />
                <span className="truncate">{t('prophetic_hadiths')}</span>
              </button>
            </div>

            {/* Compact Header Action Buttons (No Height Increase) */}
            <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={handleDirectDownloadCard}
                disabled={cardBusyAction !== null}
                title={t('p6k_download_direct', 'تحميل البطاقة مباشرة')}
                aria-label={t('p6k_download_direct', 'تحميل البطاقة مباشرة')}
                className={cn(
                  'w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md border border-white/20 transition-all duration-300 shadow-sm active:scale-95 cursor-pointer',
                  activeTab === 'ayah'
                    ? 'bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/40'
                    : 'bg-amber-500/20 text-amber-100 hover:bg-amber-500/40'
                )}
              >
                {cardBusyAction === 'download' ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : feedbackMsg ? (
                  <Check size={15} className="text-emerald-200" />
                ) : (
                  <Download size={15} />
                )}
              </button>

              <button
                type="button"
                onClick={handleDirectShareCard}
                disabled={cardBusyAction !== null}
                title={t('p6k_share_card_app', 'مشاركة البطاقة والتطبيق')}
                aria-label={t('p6k_share_card_app', 'مشاركة البطاقة والتطبيق')}
                className={cn(
                  'w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md border border-white/20 transition-all duration-300 shadow-sm active:scale-95 cursor-pointer',
                  activeTab === 'ayah'
                    ? 'bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/40'
                    : 'bg-amber-500/20 text-amber-100 hover:bg-amber-500/40'
                )}
              >
                {cardBusyAction === 'share' ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Share2 size={15} />
                )}
              </button>

              <button
                type="button"
                onClick={getNextContent}
                disabled={isAnimating}
                title={t('p6k_refresh', 'تحديث')}
                aria-label={t('p6k_refresh', 'تحديث')}
                className={cn(
                  'w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md border border-white/20 transition-all duration-300 shadow-sm active:scale-95 disabled:opacity-50 cursor-pointer',
                  activeTab === 'ayah'
                    ? 'bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/40 hover:border-emerald-400/50'
                    : 'bg-amber-500/20 text-amber-100 hover:bg-amber-500/40 hover:border-amber-400/50'
                )}
              >
                <RefreshCw size={16} className={cn(isAnimating && 'animate-spin')} />
              </button>
            </div>
          </div>

          {/* Content Area (Original Compact Layout & Typography) */}
          <div className="flex-1 flex flex-col justify-center items-center text-center relative mt-2 px-2">
            <AnimatePresence mode="wait">
              {!isAnimating && (
                <motion.div
                  key={currentContent.text}
                  initial={{ opacity: 0, y: 15, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -15, scale: 0.98 }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                  className="w-full flex flex-col items-center"
                >
                  <LayoutGrid
                    size={15}
                    className={cn(
                      'mb-3 opacity-60',
                      activeTab === 'ayah' ? 'text-emerald-300' : 'text-amber-300'
                    )}
                  />
                  <p
                    dir="rtl"
                    className={cn(
                      'text-lg sm:text-xl font-bold text-white leading-relaxed drop-shadow-md',
                      isRtl ? 'font-amiri' : 'font-sans'
                    )}
                  >
                    "{currentContent.text}"
                  </p>

                  <div className="mt-4 flex items-center justify-center w-full">
                    <div
                      className={cn(
                        'h-px flex-1 max-w-[40px] opacity-30',
                        activeTab === 'ayah' ? 'bg-emerald-200' : 'bg-amber-200'
                      )}
                    />
                    <p
                      className={cn(
                        'px-3 text-[10px] sm:text-xs font-bold uppercase tracking-widest opacity-90',
                        activeTab === 'ayah' ? 'text-emerald-200' : 'text-amber-200'
                      )}
                    >
                      {activeTab === 'ayah' ? localizeSurahRef(currentContent.source, t) : currentContent.source}
                    </p>
                    <div
                      className={cn(
                        'h-px flex-1 max-w-[40px] opacity-30',
                        activeTab === 'ayah' ? 'bg-emerald-200' : 'bg-amber-200'
                      )}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {galleryMounted && (
        <Suspense fallback={null}>
          <IslamicCardsModal
            isOpen={isGalleryOpen}
            onClose={() => setIsGalleryOpen(false)}
            initialItem={currentContent}
            isRtl={isRtl}
          />
        </Suspense>
      )}
    </motion.div>
  );
};

// Takes no props: memoised, the home menu re-rendering leaves it alone.
export const DailyAyahDhikrWidget = React.memo(DailyAyahDhikrWidgetContent);
