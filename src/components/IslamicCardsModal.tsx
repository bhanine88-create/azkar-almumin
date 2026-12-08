import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Download,
  Share2,
  Copy,
  Check,
  Search,
  LayoutGrid,
  Sparkles,
  Loader2,
  ChevronRight,
  ChevronLeft,
  Send,
  MessageCircle,
  ExternalLink,
} from 'lucide-react';
import { INSPIRATIONS, Inspiration } from '../data/inspirations';
import { useSmartNavigation } from '../lib/navigation';
import { cn, copyTextToClipboard, triggerHaptic } from '../lib/utils';
import { normalizeArabicForSearch } from '../lib/arabicSearch';
import { useAppContext } from '../AppContext';
import { useTranslation } from '../i18n';
import { useAndroidBackClose } from '../hooks/useAndroidBackClose';
import {
  CARD_THEMES,
  IslamicCardThemeId,
  IslamicCardAspect,
  IslamicCardFont,
  generateIslamicCardPngBlob,
  saveIslamicCardPng,
  shareIslamicCardWithAppPromo,
  buildCardShareCaption,
  buildSocialShareUrls,
} from '../utils/islamicCardExport';

interface IslamicCardsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialItem: Inspiration | null;
  isRtl: boolean;
}

const FONT_OPTIONS: { id: IslamicCardFont; key: string; label: string }[] = [
  { id: 'Amiri, serif', key: 'p6k_font_amiri', label: 'أميري' },
  { id: 'Scheherazade New, serif', key: 'p6k_font_scheherazade', label: 'شهرزاد' },
  { id: 'Cairo, sans-serif', key: 'p6k_font_cairo', label: 'كايرو' },
  { id: 'Tajawal, sans-serif', key: 'p6k_font_tajawal', label: 'تجوّال' },
];

export const IslamicCardsModal: React.FC<IslamicCardsModalProps> = ({
  isOpen,
  onClose,
  initialItem,
  isRtl,
}) => {
  const { navigate } = useSmartNavigation();
  const { settings } = useAppContext();
  const { t } = useTranslation(settings.appLanguage);
  useAndroidBackClose(isOpen, onClose);
  const previewCardRef = useRef<HTMLDivElement>(null);

  const cardItems = useMemo(
    () => INSPIRATIONS.filter((i) => i.type === 'verse' || i.type === 'hadith'),
    []
  );

  const [viewMode, setViewMode] = useState<'studio' | 'gallery'>('studio');
  const [filterType, setFilterType] = useState<'all' | 'verse' | 'hadith'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<Inspiration>(
    () => initialItem || cardItems[0]
  );

  const [cardTheme, setCardTheme] = useState<IslamicCardThemeId>(() =>
    initialItem?.type === 'hadith' ? 'amber' : 'emerald'
  );
  const [aspectRatio, setAspectRatio] = useState<IslamicCardAspect>('square');
  const [fontFamily, setFontFamily] = useState<IslamicCardFont>('Amiri, serif');
  const [includeTafsir, setIncludeTafsir] = useState(true);

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Sync with newly tapped initialItem whenever the modal opens
  useEffect(() => {
    if (isOpen && initialItem) {
      setSelectedItem(initialItem);
      setCardTheme(initialItem.type === 'hadith' ? 'amber' : 'emerald');
      setViewMode('studio');
      setStatusFeedback(null);
    }
  }, [isOpen, initialItem]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const filteredCards = useMemo(() => {
    const q = normalizeArabicForSearch(searchQuery.trim());
    return cardItems.filter((item) => {
      if (filterType !== 'all' && item.type !== filterType) return false;
      if (!q) return true;
      return normalizeArabicForSearch(
        [item.text, item.source, item.surahName, item.tafsir, item.narrator].filter(Boolean).join(' ')
      ).includes(q);
    });
  }, [cardItems, filterType, searchQuery]);

  const currentCardIndex = useMemo(() => {
    const idx = filteredCards.findIndex(
      (c) => c.text === selectedItem.text && c.source === selectedItem.source
    );
    return idx >= 0 ? idx : 0;
  }, [filteredCards, selectedItem]);

  const showToast = (msg: string) => {
    setStatusFeedback(msg);
    setTimeout(() => {
      setStatusFeedback((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const getSafeFilename = (item: Inspiration, idx: number) =>
    item.type === 'verse'
      ? `athkar-ayah-${item.surahNumber || idx + 1}-${item.ayahNumber || 1}.png`
      : `athkar-hadith-${idx + 1}.png`;

  const handleDownloadSelected = async () => {
    if (busyAction) return;
    triggerHaptic('light');
    setBusyAction('download');
    try {
      const blob = await generateIslamicCardPngBlob(previewCardRef.current, {
        item: selectedItem,
        theme: cardTheme,
        aspect: aspectRatio,
        fontFamily,
        includeTafsir,
      });
      const saved = await saveIslamicCardPng(blob, getSafeFilename(selectedItem, currentCardIndex), t('p6k_share_dialog', 'مشاركة البطاقة الإسلامية'));
      if (saved === 'saved_device') showToast(t('p6k_toast_saved_device', 'حُفظت البطاقة في مجلد المستندات (AzkarAlmumin)'));
      else if (saved === 'downloaded') showToast(t('p6k_toast_downloaded', 'تم تحميل البطاقة الإسلامية بنجاح'));
    } catch (err) {
      console.error('Download failed:', err);
      showToast(t('p6k_toast_download_failed_retry', 'تعذر تحميل البطاقة، حاول مجدداً'));
    } finally {
      setBusyAction(null);
    }
  };

  const handleShareSelected = async () => {
    if (busyAction) return;
    triggerHaptic('light');
    setBusyAction('share');
    try {
      const blob = await generateIslamicCardPngBlob(previewCardRef.current, {
        item: selectedItem,
        theme: cardTheme,
        aspect: aspectRatio,
        fontFamily,
        includeTafsir,
      });
      const result = await shareIslamicCardWithAppPromo(
        blob,
        selectedItem,
        getSafeFilename(selectedItem, currentCardIndex),
        t('p6k_share_dialog', 'مشاركة البطاقة الإسلامية')
      );
      if (result === 'copied_and_downloaded') {
        showToast(t('p6k_toast_downloaded_copied', 'تم تحميل الصورة ونسخ النص مع رابط التطبيق للمشاركة'));
      } else {
        showToast(t('p6k_toast_shared', 'تمت المشاركة مع رابط تطبيق أذكار المؤمن'));
      }
    } catch (err) {
      console.error('Share failed:', err);
      showToast(t('p6k_toast_share_ready', 'تم تجهيز النص والرابط للمشاركة'));
    } finally {
      setBusyAction(null);
    }
  };

  const handleQuickGalleryDownload = async (item: Inspiration, idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const key = `dl-${idx}`;
    if (busyAction) return;
    triggerHaptic('light');
    setBusyAction(key);
    try {
      const quickTheme: IslamicCardThemeId = item.type === 'hadith' ? 'amber' : 'emerald';
      const blob = await generateIslamicCardPngBlob(null, {
        item,
        theme: quickTheme,
        aspect: 'square',
        fontFamily: 'Amiri, serif',
        includeTafsir: true,
      });
      const saved = await saveIslamicCardPng(blob, getSafeFilename(item, idx), t('p6k_share_dialog', 'مشاركة البطاقة الإسلامية'));
      if (saved === 'saved_device') showToast(t('p6k_toast_saved_device', 'حُفظت البطاقة في مجلد المستندات (AzkarAlmumin)'));
      else if (saved === 'downloaded') showToast(t('p6k_toast_downloaded_quick', 'تم تحميل البطاقة مباشرة'));
    } catch (err) {
      console.error('Quick download failed:', err);
      showToast(t('p6k_toast_download_failed', 'تعذر تحميل البطاقة'));
    } finally {
      setBusyAction(null);
    }
  };

  const handleQuickGalleryShare = async (item: Inspiration, idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const key = `sh-${idx}`;
    if (busyAction) return;
    triggerHaptic('light');
    setBusyAction(key);
    try {
      const quickTheme: IslamicCardThemeId = item.type === 'hadith' ? 'amber' : 'emerald';
      const blob = await generateIslamicCardPngBlob(null, {
        item,
        theme: quickTheme,
        aspect: 'square',
        fontFamily: 'Amiri, serif',
        includeTafsir: true,
      });
      const result = await shareIslamicCardWithAppPromo(
        blob,
        item,
        getSafeFilename(item, idx),
        t('p6k_share_dialog', 'مشاركة البطاقة الإسلامية')
      );
      if (result === 'copied_and_downloaded') {
        showToast(t('p6k_toast_downloaded_link_copied', 'تم تحميل البطاقة ونسخ رابط التطبيق'));
      }
    } catch (err) {
      console.error('Quick share failed:', err);
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyCaption = async () => {
    triggerHaptic('light');
    const caption = buildCardShareCaption(selectedItem);
    const ok = await copyTextToClipboard(caption);
    if (ok) {
      setCopiedId(selectedItem.text);
      showToast(t('p6k_toast_copied', 'تم نسخ البطاقة مع رابط نشر التطبيق'));
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const stepCard = (dir: -1 | 1) => {
    if (filteredCards.length === 0) return;
    triggerHaptic('light');
    const nextIdx = (currentCardIndex + dir + filteredCards.length) % filteredCards.length;
    const nextItem = filteredCards[nextIdx];
    setSelectedItem(nextItem);
  };

  if (typeof document === 'undefined') return null;

  const activeTheme = CARD_THEMES[cardTheme];
  const socialLinks = buildSocialShareUrls(selectedItem);

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center"
          dir={isRtl ? 'rtl' : 'ltr'}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ y: 36, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 36, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="islamic-cards-studio-title"
            className="relative z-10 w-full sm:max-w-3xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92dvh] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 sm:px-6 pt-3 pb-3.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div className="w-10 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mx-auto mb-3 sm:hidden" />

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2
                    id="islamic-cards-studio-title"
                    className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white"
                  >
                    {t('p6k_title', 'معرض البطاقات الإسلامية')}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {t('p6k_subtitle', 'آيات قرآنية وأحاديث نبوية جاهزة للتحميل والمشاركة لنشر الخير')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t('close', 'إغلاق')}
                  className="w-10 h-10 shrink-0 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Switch between Live Studio & All Cards Gallery */}
              <div className="mt-3 grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => setViewMode('studio')}
                  data-testid="islamic-cards-tab-studio"
                  className={cn(
                    'min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer min-w-0',
                    viewMode === 'studio'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  )}
                >
                  <Sparkles size={14} className="shrink-0" />
                  <span className="truncate">{t('p6k_tab_studio', 'تصميم البطاقة')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('gallery')}
                  data-testid="islamic-cards-tab-gallery"
                  className={cn(
                    'min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer min-w-0',
                    viewMode === 'gallery'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  )}
                >
                  <LayoutGrid size={14} className="shrink-0" />
                  <span className="truncate">{t('p6k_tab_gallery', 'كل البطاقات ({{n}})', { n: cardItems.length })}</span>
                </button>
              </div>

              {/* Toast Feedback */}
              <AnimatePresence>
                {statusFeedback && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="mt-2.5 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2"
                    role="status"
                  >
                    <Check size={14} className="shrink-0" />
                    <span>{statusFeedback}</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-5">
              {viewMode === 'studio' ? (
                <>
                  {/* Card Selector Navigation Bar */}
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => stepCard(-1)}
                      className="min-h-[42px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer"
                    >
                      {isRtl ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                      <span>{t('p6k_prev', 'السابقة')}</span>
                    </button>

                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>{selectedItem.type === 'verse' ? t('quranic_verses', 'آيات قرآنية') : t('prophetic_hadiths', 'أحاديث نبوية')}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {currentCardIndex + 1} / {filteredCards.length}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => stepCard(1)}
                      className="min-h-[42px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer"
                    >
                      <span>{t('p6k_next', 'التالية')}</span>
                      {isRtl ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
                    </button>
                  </div>

                  {/* Exportable Live Card Stage */}
                  <div className="flex justify-center">
                    <div
                      ref={previewCardRef}
                      dir="rtl"
                      className={cn(
                        'w-full rounded-3xl border bg-gradient-to-br relative overflow-hidden shadow-xl flex flex-col justify-between transition-all duration-300',
                        activeTheme.previewBgClass,
                        aspectRatio === 'story'
                          ? 'max-w-[360px] min-h-[480px] p-6 sm:p-7'
                          : 'max-w-[440px] min-h-[380px] p-6 sm:p-7'
                      )}
                    >
                      {/* Inline Vector Islamic Geometric Border & Lattice */}
                      <svg
                        className="absolute inset-0 w-full h-full opacity-[0.06] pointer-events-none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <defs>
                          <pattern
                            id="islamic-card-lattice"
                            width="60"
                            height="60"
                            patternUnits="userSpaceOnUse"
                          >
                            <path
                              d="M30 0 L60 30 L30 60 L0 30 Z"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1"
                            />
                          </pattern>
                        </defs>
                        <rect width="100%" height="100%" fill="url(#islamic-card-lattice)" />
                      </svg>

                      <div
                        className={cn(
                          'absolute inset-3 rounded-2xl border pointer-events-none',
                          activeTheme.isLight ? 'border-amber-700/20' : 'border-white/15'
                        )}
                      />

                      {/* Card Top Category Header */}
                      <div className="relative z-10 text-center space-y-2 pt-1">
                        <p
                          className={cn(
                            'text-xs font-extrabold tracking-wide',
                            activeTheme.isLight ? 'text-amber-800' : 'text-emerald-200'
                          )}
                          style={{
                            color: activeTheme.textSecondary,
                          }}
                        >
                          {selectedItem.type === 'verse' ? 'آية قرآنية كريمة' : 'حديث نبوي شريف'}
                        </p>
                        <div
                          className="w-16 h-px mx-auto opacity-50"
                          style={{ backgroundColor: activeTheme.accentColor }}
                        />
                      </div>

                      {/* Card Central Calligraphic Quote */}
                      <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center py-5 px-2">
                        <p
                          className={cn(
                            'font-bold leading-[1.85]',
                            selectedItem.text.length > 85 ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-[27px]'
                          )}
                          style={{
                            fontFamily,
                            color: activeTheme.textPrimary,
                          }}
                        >
                          «{selectedItem.text}»
                        </p>

                        <div
                          className="mt-3.5 text-xs sm:text-sm font-bold flex flex-wrap items-center justify-center gap-x-2"
                          style={{ color: activeTheme.textSecondary }}
                        >
                          <span>{selectedItem.source}</span>
                          {selectedItem.narrator && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>رواية {selectedItem.narrator}</span>
                            </>
                          )}
                        </div>

                        {includeTafsir && selectedItem.tafsir && (
                          <p
                            className="mt-3 text-xs sm:text-[13px] leading-relaxed max-w-md opacity-90"
                            style={{
                              color: activeTheme.isLight ? '#1f2937' : 'rgba(255,255,255,0.86)',
                            }}
                          >
                            {selectedItem.tafsir}
                          </p>
                        )}
                      </div>

                      {/* App Promotion Footer inside the Exported Image */}
                      <div
                        className={cn(
                          'relative z-10 pt-3 border-t flex items-center justify-between gap-2',
                          activeTheme.isLight ? 'border-amber-800/20' : 'border-white/15'
                        )}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src="/logo-official-512.png"
                            crossOrigin="anonymous"
                            alt="شعار أذكار المؤمن"
                            className="w-8 h-8 rounded-lg object-cover shrink-0 shadow-sm"
                          />
                          <div className="min-w-0 text-right">
                            <p
                              className="text-xs font-extrabold truncate"
                              style={{ color: activeTheme.textPrimary }}
                            >
                              تطبيق أذكار المؤمن
                            </p>
                            <p
                              className="text-[10px] font-medium truncate opacity-85"
                              style={{ color: activeTheme.textSecondary }}
                            >
                              حمّله مجاناً عبر Google Play
                            </p>
                          </div>
                        </div>

                        <span
                          className="text-[11px] font-bold shrink-0"
                          style={{ color: activeTheme.accentColor }}
                        >
                          شاركها تؤجر
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Customization Toolbar */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      {/* Themes */}
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                          {t('p6k_design', 'التصميم:')}
                        </span>
                        {(Object.keys(CARD_THEMES) as IslamicCardThemeId[]).map((tid) => {
                          const th = CARD_THEMES[tid];
                          const active = cardTheme === tid;
                          return (
                            <button
                              key={tid}
                              type="button"
                              onClick={() => setCardTheme(tid)}
                              title={t(`p6k_theme_${tid}`, th.name)}
                              aria-label={t(`p6k_theme_${tid}`, th.name)}
                              className={cn(
                                'w-8 h-8 rounded-full border-2 transition-transform cursor-pointer',
                                th.swatchClass,
                                active && 'scale-110 ring-2 ring-offset-2 ring-emerald-500 dark:ring-offset-slate-900'
                              )}
                            />
                          );
                        })}
                      </div>

                      {/* Aspect Ratio */}
                      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                        <button
                          type="button"
                          onClick={() => setAspectRatio('square')}
                          className={cn(
                            'min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer',
                            aspectRatio === 'square'
                              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                              : 'text-slate-600 dark:text-slate-300'
                          )}
                        >
                          {t('p6k_square', 'مربع 1:1')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setAspectRatio('story')}
                          className={cn(
                            'min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer',
                            aspectRatio === 'story'
                              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                              : 'text-slate-600 dark:text-slate-300'
                          )}
                        >
                          {t('p6k_story', 'ستوري 3:4')}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {/* Font Choices */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                          {t('p6k_font', 'الخط:')}
                        </span>
                        {FONT_OPTIONS.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setFontFamily(f.id)}
                            style={{ fontFamily: f.id }}
                            className={cn(
                              'min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer',
                              fontFamily === f.id
                                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            )}
                          >
                            {t(f.key, f.label)}
                          </button>
                        ))}
                      </div>

                      {/* Toggle Tafsir */}
                      {selectedItem.tafsir && (
                        <button
                          type="button"
                          onClick={() => setIncludeTafsir((v) => !v)}
                          className={cn(
                            'min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer',
                            includeTafsir
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-700 dark:text-emerald-300'
                              : 'border-slate-200 dark:border-slate-700 text-slate-500'
                          )}
                        >
                          {includeTafsir ? t('p6k_tafsir_on', 'الشرح ظاهر ✓') : t('p6k_tafsir_off', 'إظهار الشرح')}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Primary Direct Download & Share CTAs */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handleDownloadSelected}
                      disabled={busyAction !== null}
                      className="min-h-[48px] px-4 py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-extrabold flex items-center justify-center gap-2 shadow-md transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {busyAction === 'download' ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <Download size={18} />
                      )}
                      <span>
                        {busyAction === 'download' ? t('p6k_preparing_image', 'جاري تجهيز الصورة...') : t('p6k_download_png', 'تحميل البطاقة مباشرة (PNG)')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleShareSelected}
                      disabled={busyAction !== null}
                      className="min-h-[48px] px-4 py-3 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 text-sm font-extrabold flex items-center justify-center gap-2 shadow-md transition-opacity disabled:opacity-60 cursor-pointer"
                    >
                      {busyAction === 'share' ? (
                        <Loader2 size={18} className="animate-spin" />
                      ) : (
                        <Share2 size={18} />
                      )}
                      <span>
                        {busyAction === 'share' ? t('p6k_preparing_share', 'جاري التحضير للمشاركة...') : t('p6k_share_image_link', 'مشاركة الصورة ورابط التطبيق')}
                      </span>
                    </button>
                  </div>

                  {/* Direct Social Media App-Promotion Bar */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                        {t('p6k_social_title', 'انشرها مباشرة عبر مواقع التواصل (مرفقة برابط التطبيق):')}
                      </span>
                      {selectedItem.type === 'verse' && selectedItem.surahNumber && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            navigate(
                              `/quran/${selectedItem.surahNumber}${selectedItem.ayahNumber ? `?ayah=${selectedItem.ayahNumber}` : ''}`
                            );
                          }}
                          className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <span>{t('p6k_read_surah', 'قراءة السورة')}</span>
                          <ExternalLink size={12} />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      <a
                        href={socialLinks.whatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors"
                      >
                        <MessageCircle size={15} />
                        <span>{t('p6k_whatsapp', 'واتساب')}</span>
                      </a>

                      <a
                        href={socialLinks.telegram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-3 py-2 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-200 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-sky-100 dark:hover:bg-sky-900/60 transition-colors"
                      >
                        <Send size={15} />
                        <span>{t('p6k_telegram', 'تيليجرام')}</span>
                      </a>

                      <a
                        href={socialLinks.x}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                      >
                        <span className="font-black text-sm leading-none">𝕏</span>
                        <span>{t('p6k_x', 'منصة X')}</span>
                      </a>

                      <a
                        href={socialLinks.facebook}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-3 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
                      >
                        <span className="font-black text-sm leading-none">f</span>
                        <span>{t('social_facebook', 'فيسبوك')}</span>
                      </a>

                      <button
                        type="button"
                        onClick={handleCopyCaption}
                        className="col-span-2 sm:col-span-1 min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        {copiedId === selectedItem.text ? (
                          <Check size={14} className="text-emerald-600" />
                        ) : (
                          <Copy size={14} />
                        )}
                        <span>{copiedId === selectedItem.text ? t('p6k_copied', 'تم النسخ') : t('p6k_copy_text', 'نسخ النص')}</span>
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                /* Full Visual Gallery of Ready-to-Download Islamic Cards */
                <div className="space-y-4">
                  {/* Search & Filter Row */}
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <div className="relative flex-1">
                      <Search
                        size={16}
                        className="absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t('p6k_search_placeholder', 'ابحث عن آية أو حديث أو سورة...')}
                        className="w-full min-h-[44px] ps-10 pe-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl shrink-0">
                      {[
                        { id: 'all', label: t('p6k_filter_all', 'الكل') },
                        { id: 'verse', label: t('quranic_verses', 'آيات قرآنية') },
                        { id: 'hadith', label: t('prophetic_hadiths', 'أحاديث نبوية') },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setFilterType(tab.id as any)}
                          className={cn(
                            'min-h-[38px] px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap',
                            filterType === tab.id
                              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                              : 'text-slate-600 dark:text-slate-300'
                          )}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Cards Grid */}
                  {filteredCards.length === 0 ? (
                    <div className="py-12 text-center text-slate-500 dark:text-slate-400 text-sm">
                      {t('p6k_no_results', 'لا توجد بطاقات مطابقة لبحثك.')}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {filteredCards.map((item, idx) => {
                        const isVerse = item.type === 'verse';
                        const isSelected =
                          item.text === selectedItem.text && item.source === selectedItem.source;
                        return (
                          <div
                            key={`${item.source}-${idx}`}
                            onClick={() => {
                              triggerHaptic('light');
                              setSelectedItem(item);
                              setCardTheme(isVerse ? 'emerald' : 'amber');
                              setViewMode('studio');
                            }}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedItem(item);
                                setCardTheme(isVerse ? 'emerald' : 'amber');
                                setViewMode('studio');
                              }
                            }}
                            className={cn(
                              'rounded-2xl p-4 border text-white bg-gradient-to-br flex flex-col justify-between gap-3 cursor-pointer transition-transform active:scale-[0.99] relative overflow-hidden',
                              isVerse
                                ? 'from-teal-900 via-emerald-800 to-teal-950 border-emerald-500/35'
                                : 'from-amber-900 via-orange-800 to-amber-950 border-amber-500/35',
                              isSelected && 'ring-2 ring-emerald-400'
                            )}
                          >
                            <div className="space-y-2">
                              <div className="flex items-center justify-between text-[11px] font-bold">
                                <span className={isVerse ? 'text-emerald-200' : 'text-amber-200'}>
                                  {isVerse ? t('p6k_verse', 'آية قرآنية') : t('p6k_hadith', 'حديث نبوي')}
                                </span>
                                <span className="text-white/75 truncate max-w-[65%]">
                                  {item.source}
                                </span>
                              </div>

                              <p dir="rtl" className="font-amiri text-lg font-bold leading-relaxed text-white line-clamp-3">
                                «{item.text}»
                              </p>
                            </div>

                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="pt-2.5 border-t border-white/15 flex items-center justify-between gap-2"
                            >
                              <button
                                type="button"
                                onClick={(e) => handleQuickGalleryDownload(item, idx, e)}
                                disabled={busyAction !== null}
                                className="flex-1 min-h-[38px] px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                {busyAction === `dl-${idx}` ? (
                                  <Loader2 size={14} className="animate-spin" />
                                ) : (
                                  <Download size={14} />
                                )}
                                <span>{t('p6k_download', 'تحميل')}</span>
                              </button>

                              <button
                                type="button"
                                onClick={(e) => handleQuickGalleryShare(item, idx, e)}
                                disabled={busyAction !== null}
                                className="flex-1 min-h-[38px] px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                {busyAction === `sh-${idx}` ? (
                                  <Loader2 size={14} className="animate-spin" />
                                ) : (
                                  <Share2 size={14} />
                                )}
                                <span>{t('p6k_share', 'مشاركة')}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedItem(item);
                                  setCardTheme(isVerse ? 'emerald' : 'amber');
                                  setViewMode('studio');
                                }}
                                className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-black/25 hover:bg-black/35 text-white text-xs font-bold flex items-center justify-center cursor-pointer"
                              >
                                {t('p6k_customize', 'تخصيص')}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};
