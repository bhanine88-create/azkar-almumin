import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Copy, Download, ExternalLink, Languages, Loader2, RefreshCw, Trash2, X } from 'lucide-react';
import { BackButton } from './ui/BackButton';
import { useAppContext } from '../AppContext';
import { useTranslation } from '../i18n';
import { cn, copyTextToClipboard } from '../lib/utils';
import { useAndroidBackClose } from '../hooks/useAndroidBackClose';
import { useProgressiveList } from '../lib/useProgressiveList';
import { SURAH_NAMES } from '../utils/quranUtils';
import { safeLocalStorageGetItem, safeLocalStorageSetItem } from '../utils/storage';
import {
  QURANENC_HOME,
  cachedCatalog,
  deleteTranslation,
  downloadWholeTranslation,
  getStoredTranslation,
  getSurah,
  loadCatalog,
  outdatedTranslations,
  quranEncPageUrl,
  type QuranEncSurah,
  type QuranEncTranslation,
  type StoredTranslation,
} from '../services/quranEncService';

const SELECTED_KEY = 'believer_quranenc_selected_v1';

/**
 * The translation shown first for an app language that has several.
 * (A suggestion pending the client's choice; the reader remembers the user's own pick.)
 */
const PREFERRED_DEFAULTS: Record<string, string> = {
  en: 'english_saheeh',
  fr: 'french_rashid',
  de: 'german_bubenheim',
  es: 'spanish_garcia',
  tr: 'turkish_shaban',
  id: 'indonesian_sabiq',
};

function languageName(code: string, uiLanguage: string): string {
  try {
    return new Intl.DisplayNames([uiLanguage], { type: 'language' }).of(code) || code;
  } catch {
    return code;
  }
}

/** Ayahs of one surah in the reading language, with Arabic, footnotes and the source line. */
export const QuranTranslationReader: React.FC = () => {
  const { settings } = useAppContext();
  const lang = settings.appLanguage;
  const { t, isRtl } = useTranslation(lang);
  const navigate = useNavigate();
  const params = useParams();
  const sura = Math.min(114, Math.max(1, parseInt(params.sura || '1', 10) || 1));

  const [catalog, setCatalog] = useState(() => cachedCatalog());
  const [catalogError, setCatalogError] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string>(() => safeLocalStorageGetItem(SELECTED_KEY) || '');
  const [surah, setSurah] = useState<QuranEncSurah | null>(null);
  const [loading, setLoading] = useState(false);
  const [surahError, setSurahError] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);
  const [openNotes, setOpenNotes] = useState<Set<number>>(new Set());
  const scroller = useRef<HTMLDivElement>(null);
  const copyTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);
  useAndroidBackClose(pickerOpen, () => setPickerOpen(false));

  // Catalogue: shown from the last copy at once, refreshed from the source.
  const refreshCatalog = useCallback(() => {
    setCatalogError(false);
    loadCatalog().then(setCatalog).catch(() => setCatalogError(true));
  }, []);
  useEffect(refreshCatalog, [refreshCatalog]);

  const items = catalog?.items ?? [];

  // A downloaded translation is replaced when the source publishes a newer version.
  useEffect(() => {
    if (!catalog || catalog.fromCache) return;
    let alive = true;
    (async () => {
      for (const item of await outdatedTranslations(catalog.items)) {
        if (!alive) return;
        await downloadWholeTranslation(item).catch(() => undefined);
      }
    })();
    return () => { alive = false; };
  }, [catalog]);
  const selected = useMemo(() => {
    const byKey = items.find((i) => i.key === selectedKey);
    if (byKey) return byKey;
    const preferred = items.find((i) => i.key === PREFERRED_DEFAULTS[lang]);
    return preferred ?? items.find((i) => i.language_iso_code === lang) ?? null;
  }, [items, selectedKey, lang]);

  const selectTranslation = (item: QuranEncTranslation) => {
    setSelectedKey(item.key);
    safeLocalStorageSetItem(SELECTED_KEY, item.key);
    setPickerOpen(false);
  };

  // The surah in the chosen translation.
  useEffect(() => {
    if (!selected) { setSurah(null); return; }
    let alive = true;
    setLoading(true);
    setSurahError(false);
    getSurah(selected, sura)
      .then((data) => { if (alive) { setSurah(data); setOpenNotes(new Set()); scroller.current?.scrollTo({ top: 0 }); } })
      .catch(() => { if (alive) { setSurah(null); setSurahError(true); } })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [selected, sura]);

  // A first visit with nothing to show: offer the choice at once.
  useEffect(() => {
    if (catalog && !selected && !pickerOpen) setPickerOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalog, selected]);

  const visibleCount = useProgressiveList(surah?.ayahs.length ?? 0, 12);
  const surahLabel = (n: number) => t(`ui_surah_${n}`, SURAH_NAMES[n - 1] || String(n));
  const go = (n: number) => navigate(`/quran-translation/${n}`, { replace: true });
  const dir = selected?.direction === 'rtl' ? 'rtl' : 'ltr';
  const Prev = isRtl ? ChevronRight : ChevronLeft;
  const Next = isRtl ? ChevronLeft : ChevronRight;

  const copyAyah = async (aya: QuranEncSurah['ayahs'][number]) => {
    if (!selected) return;
    const text = `${aya.arabic}\n\n${aya.translation}\n\n— ${surahLabel(sura)} ${sura}:${aya.aya}\nSource: QuranEnc.com — ${selected.title} — Version ${selected.version}`;
    if (!(await copyTextToClipboard(text))) return;
    setCopied(aya.aya);
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(null), 1800);
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="flex flex-col h-full w-full bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100" data-testid="quran-translation-reader">
      <header className="shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 px-3 py-3">
          <BackButton fallbackPath="/quran" />
          <div className="min-w-0 flex-1">
            <h1 className="text-base sm:text-lg font-black leading-tight truncate">{t('p8q_title', 'ترجمة معاني القرآن الكريم')}</h1>
            <p className="text-[11px] font-bold text-teal-700 dark:text-teal-300 truncate" data-testid="selected-translation">
              {selected ? selected.title : t('p8q_choose_prompt', 'اختر ترجمة')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            data-testid="open-translation-picker"
            className="shrink-0 min-h-[40px] px-3 rounded-xl bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-1.5 active:scale-95 transition-transform"
          >
            <Languages size={16} />
            <span>{t('p8q_translation', 'الترجمة')}</span>
          </button>
        </div>
        <div className="flex items-center gap-2 px-3 pb-3">
          <button type="button" onClick={() => go(sura - 1)} disabled={sura <= 1} aria-label={t('p8q_prev_surah', 'السورة السابقة')} className="w-10 h-10 shrink-0 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center disabled:opacity-30 active:scale-95">
            <Prev size={18} />
          </button>
          <label className="relative flex-1 min-w-0">
            <span className="sr-only">{t('p8q_surah', 'السورة')}</span>
            <select
              value={sura}
              onChange={(e) => go(Number(e.target.value))}
              data-testid="surah-select"
              className="w-full h-10 appearance-none rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 ps-3 pe-9 text-sm font-black"
            >
              {Array.from({ length: 114 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{n}. {surahLabel(n)}</option>
              ))}
            </select>
            <ChevronDown size={16} className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 opacity-60" />
          </label>
          <button type="button" onClick={() => go(sura + 1)} disabled={sura >= 114} aria-label={t('p8q_next_surah', 'السورة التالية')} className="w-10 h-10 shrink-0 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center disabled:opacity-30 active:scale-95">
            <Next size={18} />
          </button>
        </div>
      </header>

      <div ref={scroller} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-3 space-y-3" data-testid="ayah-list">
        {!catalog && !catalogError && (
          <div className="py-16 flex flex-col items-center gap-3 text-slate-500"><Loader2 className="animate-spin" /><span className="text-sm font-bold">{t('p8q_loading_catalog', 'جاري تحميل قائمة الترجمات...')}</span></div>
        )}
        {!catalog && catalogError && (
          <div className="py-12 text-center space-y-3">
            <p className="text-sm font-bold text-rose-700 dark:text-rose-300">{t('p8q_catalog_error', 'تعذر تحميل قائمة الترجمات. تحقق من الاتصال بالإنترنت.')}</p>
            <button type="button" onClick={refreshCatalog} className="px-4 min-h-[40px] rounded-xl bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-2"><RefreshCw size={14} />{t('p8q_retry', 'إعادة المحاولة')}</button>
          </div>
        )}
        {catalog && !selected && (
          <div className="py-12 text-center space-y-2">
            <p className="text-sm font-bold">{t('p8q_no_selection', 'اختر لغة الترجمة التي تريد قراءتها.')}</p>
            <button type="button" onClick={() => setPickerOpen(true)} className="px-4 min-h-[40px] rounded-xl bg-emerald-700 text-white text-xs font-black">{t('p8q_choose_translation', 'اختيار الترجمة')}</button>
          </div>
        )}
        {selected && loading && !surah && (
          <div className="py-16 flex flex-col items-center gap-3 text-slate-500"><Loader2 className="animate-spin" /><span className="text-sm font-bold">{t('p8q_loading_surah', 'جاري تحميل السورة...')}</span></div>
        )}
        {selected && surahError && !loading && (
          <div className="py-12 text-center space-y-3">
            <p className="text-sm font-bold text-rose-700 dark:text-rose-300">{t('p8q_surah_error', 'تعذر تحميل هذه السورة. تحقق من الاتصال، أو نزّل الترجمة كاملة لتعمل دون إنترنت.')}</p>
            <button type="button" onClick={() => go(sura)} className="px-4 min-h-[40px] rounded-xl bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-2"><RefreshCw size={14} />{t('p8q_retry', 'إعادة المحاولة')}</button>
          </div>
        )}

        {surah?.ayahs.slice(0, visibleCount).map((a) => (
          <article key={a.aya} id={`ayah-${a.aya}`} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm" data-testid="ayah-card">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="inline-flex items-center justify-center min-w-8 h-8 px-2 rounded-full bg-emerald-700 text-white text-xs font-black tabular-nums">{a.aya}</span>
              <button type="button" onClick={() => copyAyah(a)} aria-label={t('p8q_copy_ayah', 'نسخ الآية مع ترجمتها')} className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 active:scale-95">
                {copied === a.aya ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
              </button>
            </div>
            <p dir="rtl" lang="ar" className="font-amiri text-[1.55rem] leading-[2.3rem] text-slate-900 dark:text-white text-start" data-testid="ayah-arabic">{a.arabic}</p>
            <p dir={dir} lang={selected?.language_iso_code} className="mt-3 text-[15.5px] leading-relaxed text-slate-700 dark:text-slate-200 text-start whitespace-pre-line" data-testid="ayah-translation">{a.translation}</p>
            {a.footnotes && (
              <div className="mt-2">
                <button
                  type="button"
                  onClick={() => setOpenNotes((prev) => { const next = new Set(prev); if (next.has(a.aya)) next.delete(a.aya); else next.add(a.aya); return next; })}
                  aria-expanded={openNotes.has(a.aya)}
                  className="text-xs font-black text-teal-700 dark:text-teal-300 inline-flex items-center gap-1"
                >
                  <ChevronDown size={14} className={cn('transition-transform', openNotes.has(a.aya) && 'rotate-180')} />
                  {openNotes.has(a.aya) ? t('p8q_hide_notes', 'إخفاء الحواشي') : t('p8q_show_notes', 'الحواشي')}
                </button>
                {openNotes.has(a.aya) && (
                  <p dir={dir} lang={selected?.language_iso_code} className="mt-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300 text-start whitespace-pre-line" data-testid="ayah-footnotes">{a.footnotes}</p>
                )}
              </div>
            )}
          </article>
        ))}
      </div>

      {/* The source and version stay on screen wherever the translation is read. */}
      {selected && (
        <footer className="shrink-0 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-[11px] leading-snug font-bold text-slate-600 dark:text-slate-300" dir="ltr" data-testid="source-bar">
          <a href={quranEncPageUrl(selected.key)} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-1.5 text-start">
            <ExternalLink size={12} className="mt-0.5 shrink-0" />
            <span>Source: QuranEnc.com — {selected.title} — Version {selected.version}</span>
          </a>
        </footer>
      )}

      <TranslationPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        items={items}
        selected={selected}
        onSelect={selectTranslation}
        appLanguage={lang}
        isRtl={isRtl}
        t={t}
        catalogFromCache={!!catalog?.fromCache}
      />
    </div>
  );
};

type Translate = (key: string, fallback?: string, params?: Record<string, string | number>) => string;

const TranslationPicker: React.FC<{
  open: boolean;
  onClose: () => void;
  items: QuranEncTranslation[];
  selected: QuranEncTranslation | null;
  onSelect: (item: QuranEncTranslation) => void;
  appLanguage: string;
  isRtl: boolean;
  t: Translate;
  catalogFromCache: boolean;
}> = ({ open, onClose, items, selected, onSelect, appLanguage, isRtl, t, catalogFromCache }) => {
  const [chip, setChip] = useState<string>(() => selected?.language_iso_code || appLanguage);
  const [stored, setStored] = useState<Record<string, StoredTranslation | undefined>>({});
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [failed, setFailed] = useState<Record<string, boolean>>({});

  const languages = useMemo(() => {
    const codes = [...new Set(items.map((i) => i.language_iso_code))];
    const names = new Map(codes.map((c) => [c, languageName(c, appLanguage)]));
    return codes.sort((a, b) => (a === appLanguage ? -1 : b === appLanguage ? 1 : names.get(a)!.localeCompare(names.get(b)!, appLanguage))).map((code) => ({ code, name: names.get(code)! }));
  }, [items, appLanguage]);

  useEffect(() => { if (open) setChip(
    selected?.language_iso_code
      || (languages.some((l) => l.code === appLanguage) ? appLanguage : languages.some((l) => l.code === 'en') ? 'en' : languages[0]?.code || '')
  ); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const refreshStored = useCallback(async () => {
    const entries = await Promise.all(items.map(async (i) => [i.key, await getStoredTranslation(i.key)] as const));
    setStored(Object.fromEntries(entries));
  }, [items]);
  useEffect(() => { if (open) refreshStored(); }, [open, refreshStored]);

  const download = async (item: QuranEncTranslation) => {
    setFailed((f) => ({ ...f, [item.key]: false }));
    setProgress((p) => ({ ...p, [item.key]: 0 }));
    try {
      await downloadWholeTranslation(item, (done, total) => setProgress((p) => ({ ...p, [item.key]: Math.round((done / total) * 100) })));
    } catch {
      setFailed((f) => ({ ...f, [item.key]: true }));
    }
    setProgress((p) => { const next = { ...p }; delete next[item.key]; return next; });
    refreshStored();
  };
  const remove = async (item: QuranEncTranslation) => { await deleteTranslation(item.key); refreshStored(); };

  const ownLanguageMissing = !languages.some((l) => l.code === appLanguage);
  const visible = items.filter((i) => i.language_iso_code === chip);

  const body = (
    <AnimatePresence>
      {open && (
        <div key="picker" dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-[10040] flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" data-testid="translation-picker">
          <motion.div className="absolute inset-0 bg-slate-900/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} onClick={onClose} />
          <motion.div
            initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 32, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full sm:max-w-lg max-h-[88vh] flex flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl text-slate-800 dark:text-slate-100"
          >
            <div className="flex items-center gap-3 px-4 pt-4 pb-2 shrink-0">
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-black">{t('p8q_picker_title', 'ترجمات معاني القرآن')}</h2>
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">{t('p8q_picker_subtitle', 'من موقع QuranEnc.com بالشراكة مع IslamHouse، تُعرض كما نُشرت دون أي تعديل.')}</p>
              </div>
              <button type="button" onClick={onClose} aria-label={t('close', 'إغلاق')} className="w-9 h-9 shrink-0 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center"><X size={18} /></button>
            </div>

            {catalogFromCache && <p className="mx-4 mb-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-200 text-[11px] font-bold px-3 py-2">{t('p8q_offline_catalog', 'القائمة من آخر تحديث محفوظ لأن الاتصال غير متاح.')}</p>}
            {ownLanguageMissing && items.length > 0 && (
              <p className="mx-4 mb-2 rounded-xl bg-sky-50 dark:bg-sky-500/10 text-sky-800 dark:text-sky-200 text-[11px] font-bold px-3 py-2" data-testid="no-own-language">
                {t('p8q_no_own_language', 'لا توجد ترجمة رسمية بلغة التطبيق ({{language}}) في QuranEnc حالياً. يمكنك اختيار ترجمة بلغة أخرى.', { language: languageName(appLanguage, appLanguage) })}
              </p>
            )}

            <div className="flex gap-2 overflow-x-auto px-4 pb-2 shrink-0" role="tablist" aria-label={t('p8q_languages', 'لغات الترجمة')}>
              {languages.map((l) => (
                <button key={l.code} type="button" role="tab" aria-selected={chip === l.code} onClick={() => setChip(l.code)}
                  className={cn('shrink-0 min-h-[36px] px-3 rounded-full text-xs font-black border', chip === l.code ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700')}>
                  {l.name}
                </button>
              ))}
            </div>

            <ul className="flex-1 min-h-0 overflow-y-auto px-4 pb-4 space-y-2.5">
              {visible.map((item) => {
                const s = stored[item.key];
                const isSelected = selected?.key === item.key;
                const outdated = !!s && s.version !== item.version;
                const busy = progress[item.key] !== undefined;
                return (
                  <li key={item.key} className={cn('rounded-2xl border p-3', isSelected ? 'border-emerald-600 bg-emerald-50/60 dark:bg-emerald-500/10' : 'border-slate-200 dark:border-slate-700')} data-testid="translation-option">
                    <button type="button" onClick={() => onSelect(item)} className="w-full text-start" dir="ltr">
                      <span className="flex items-start justify-between gap-2">
                        <span className="text-sm font-black leading-snug">{item.title}</span>
                        {isSelected && <Check size={18} className="shrink-0 text-emerald-700" />}
                      </span>
                      <span className="mt-1 block text-[11px] font-bold text-slate-500 dark:text-slate-400">Version {item.version}</span>
                      <span className="mt-1 block text-[11.5px] leading-snug text-slate-600 dark:text-slate-300 line-clamp-3">{item.description}</span>
                    </button>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      {s?.complete && !outdated && <span className="text-[11px] font-black text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1"><Check size={13} />{t('p8q_downloaded', 'محفوظة للعمل دون إنترنت')}</span>}
                      {outdated && <span className="text-[11px] font-black text-amber-700 dark:text-amber-300">{t('p8q_update_available', 'يتوفر إصدار أحدث ({{version}})', { version: item.version })}</span>}
                      {failed[item.key] && <span className="text-[11px] font-black text-rose-700">{t('p8q_download_failed', 'تعذر التنزيل')}</span>}
                      {busy ? (
                        <span className="text-[11px] font-black inline-flex items-center gap-1.5" data-testid="download-progress"><Loader2 size={13} className="animate-spin" />{progress[item.key]}%</span>
                      ) : (
                        <>
                          {(!s?.complete || outdated) && (
                            <button type="button" onClick={() => download(item)} data-testid="download-translation" className="min-h-[34px] px-3 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[11px] font-black inline-flex items-center gap-1.5">
                              <Download size={13} />{outdated ? t('p8q_update', 'تحديث') : t('p8q_download', 'تنزيل للعمل دون إنترنت')}
                            </button>
                          )}
                          {s && (
                            <button type="button" onClick={() => remove(item)} className="min-h-[34px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-black inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                              <Trash2 size={13} />{t('p8q_remove', 'حذف')}
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="px-4 pb-3 text-[10.5px] font-bold text-slate-500 dark:text-slate-400" dir="ltr">Source: <a href={QURANENC_HOME} target="_blank" rel="noopener noreferrer" className="underline">QuranEnc.com</a></p>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
  return typeof document !== 'undefined' ? createPortal(body, document.body) : body;
};

export default QuranTranslationReader;
