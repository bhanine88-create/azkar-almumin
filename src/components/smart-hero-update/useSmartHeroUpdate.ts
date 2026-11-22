import { useTranslation } from '../../i18n';
import { phase04Text as lm } from '../../i18n/phase04Text';
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import moment from 'moment-hijri';
import { calculatePrayerTimesForDate } from '../../services/prayerSchedule';
import { prayerTimeline } from '../../services/prayerTimeline';
import { PRAYER_LOCATION_EVENT } from '../../services/prayerLocation';
import { useAppContext } from '../../AppContext';
import { useAdhkarCounts } from '../../context/AdhkarCountsContext';
import { safeLocalStorageGetItem } from '../../utils/storage';
import { INSPIRATIONS } from '../../data/inspirations';
import { triggerHaptic } from '../../lib/utils';

export type DayPhase = 'fajr' | 'morning' | 'afternoon' | 'evening' | 'night';
export type SmartMode = 'insight' | 'ayah' | 'stats';

export const MODES_ORDER: SmartMode[] = ['insight', 'ayah', 'stats'];

export interface TouchRipple {
  id: number;
  x: number;
  y: number;
}

const PHASE_VERSES: { phase: DayPhase; text: string; source: string }[] = [
  { phase: 'fajr', text: 'وَقُرْآنَ الْفَجْرِ ۖ إِنَّ قُرْآنَ الْفَجْرِ كَانَ مَشْهُودًا', source: 'الإسراء 78' },
  { phase: 'fajr', text: 'وَبِالْأَسْحَارِ هُمْ يَسْتَغْفِرُونَ', source: 'الذاريات 18' },
  { phase: 'morning', text: 'وَسَبِّحْ بِحَمْدِ رَبِّكَ قَبْلَ طُلُوعِ الشَّمْسِ', source: 'طه 130' },
  { phase: 'afternoon', text: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', source: 'الرعد 28' },
  { phase: 'evening', text: 'فَسُبْحَانَ اللَّهِ حِينَ تُمْسُونَ وَحِينَ تُصْبِحُونَ', source: 'الروم 17' },
  { phase: 'night', text: 'تَتَجَافَىٰ جُنُوبُهُمْ عَنِ الْمَضَاجِعِ يَدْعُونَ رَبَّهُمْ', source: 'السجدة 16' },
];

export const PHASE_THEMES: Record<DayPhase, { cardBg: string; capsuleBg: string; label: string }> = {
  fajr: {
    cardBg: 'from-slate-950 via-teal-900 to-emerald-950 shadow-teal-950/35',
    capsuleBg: 'from-teal-600 via-emerald-700 to-teal-900 border-teal-300/40',
    label: 'وقت الفجر',
  },
  morning: {
    cardBg: 'from-indigo-900 via-purple-800 to-fuchsia-900 shadow-purple-900/40',
    capsuleBg: 'from-amber-500 via-orange-600 to-rose-700 border-amber-300/50',
    label: 'الصباح والضحى',
  },
  afternoon: {
    cardBg: 'from-indigo-900 via-blue-900 to-slate-950 shadow-indigo-950/40',
    capsuleBg: 'from-sky-600 via-blue-700 to-indigo-900 border-sky-300/40',
    label: 'ساعات النهار',
  },
  evening: {
    cardBg: 'from-indigo-950 via-purple-900 to-rose-950 shadow-purple-950/40',
    capsuleBg: 'from-rose-600 via-purple-800 to-indigo-950 border-rose-300/40',
    label: 'أصيل المساء',
  },
  night: {
    cardBg: 'from-slate-950 via-indigo-950 to-purple-950 shadow-indigo-950/40',
    capsuleBg: 'from-indigo-900 via-purple-900 to-slate-900 border-indigo-400/45',
    label: 'سكون الليل',
  },
};

export function useSmartHeroUpdate() {
  const { progress, isCategoryCompleted, settings, adhkarData } = useAppContext();
  const { counts } = useAdhkarCounts();
  const { t } = useTranslation(settings.appLanguage);

  const [now, setNow] = useState(() => new Date());
  const [activeMode, setActiveMode] = useState<SmartMode>('insight');
  const [ripples, setRipples] = useState<TouchRipple[]>([]);
  const cardRef = useRef<HTMLDivElement>(null);
  const rippleIdRef = useRef(0);

  const rippleTimers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const refresh = () => {
      clearInterval(timer);
      if (document.hidden) return;
      setNow(new Date());
      timer = setInterval(() => setNow(new Date()), 30_000);
    };
    refresh();
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener(PRAYER_LOCATION_EVENT, refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener(PRAYER_LOCATION_EVENT, refresh);
      rippleTimers.current.forEach(clearTimeout);
      rippleTimers.current.clear();
    };
  }, []);

  const prayerInfo = useMemo(() => {
    const lat = Number(safeLocalStorageGetItem('prayer_lat') ?? NaN);
    const lng = Number(safeLocalStorageGetItem('prayer_lng') ?? NaN);
    const manual = settings.prayerManualMode && settings.prayerManualTimes;
    if (!manual && (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)) return null;
    try {
      const names: Record<string, string> = { Fajr: lm("الفجر"), Dhuhr: lm("الظهر"), Asr: lm("العصر"), Maghrib: lm("المغرب"), Isha: lm("العشاء") };
      if (manual) {
        const timeline = prayerTimeline(manual, now);
        if (!timeline) return null;
        const diffMins = Math.max(1, Math.ceil(timeline.remainingMs / 60000));
        return { phase: null, nextName: names[timeline.nextPrayerKey], hours: Math.floor(diffMins / 60), minutes: diffMins % 60 };
      }
      const times = calculatePrayerTimesForDate(now, lat, lng, settings.prayerCalcMethod || '4', settings.prayerAsrMethod || '0', settings.prayerOffsets, settings.prayerDaylightSaving);
      const schedule = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'].map(key => ({ key, time: times[key] })).filter(item => item.time);
      let next = schedule.find(item => item.time.getTime() > now.getTime());
      if (!next) {
        const tomorrow = new Date(now); tomorrow.setDate(tomorrow.getDate() + 1);
        const future = calculatePrayerTimesForDate(tomorrow, lat, lng, settings.prayerCalcMethod || '4', settings.prayerAsrMethod || '0', settings.prayerOffsets, settings.prayerDaylightSaving);
        if (!future.Fajr) return null;
        next = { key: 'Fajr', time: future.Fajr };
      }
      const cur = now.getTime();
      let phase: DayPhase = 'night';
      if (times.Fajr && times.Sunrise && cur >= +times.Fajr - 45 * 60000 && cur < +times.Sunrise + 20 * 60000) phase = 'fajr';
      else if (times.Sunrise && times.Dhuhr && cur >= +times.Sunrise + 20 * 60000 && cur < +times.Dhuhr) phase = 'morning';
      else if (times.Dhuhr && times.Maghrib && cur >= +times.Dhuhr && cur < +times.Maghrib - 25 * 60000) phase = 'afternoon';
      else if (times.Maghrib && times.Isha && cur >= +times.Maghrib - 25 * 60000 && cur < +times.Isha + 30 * 60000) phase = 'evening';
      const diffMins = Math.max(1, Math.ceil((+next.time - cur) / 60000));
      return { phase, nextName: names[next.key], hours: Math.floor(diffMins / 60), minutes: diffMins % 60 };
    } catch { return null; }
  }, [now, settings.prayerManualMode, settings.prayerManualTimes, settings.prayerCalcMethod, settings.prayerAsrMethod, settings.prayerOffsets, settings.prayerDaylightSaving, t]);

  const dayPhase: DayPhase = useMemo(() => {
    if (prayerInfo?.phase) return prayerInfo.phase;
    const mins = now.getHours() * 60 + now.getMinutes();
    if (mins >= 210 && mins < 360) return 'fajr';
    if (mins >= 360 && mins < 705) return 'morning';
    if (mins >= 705 && mins < 1020) return 'afternoon';
    if (mins >= 1020 && mins < 1200) return 'evening';
    return 'night';
  }, [now, prayerInfo]);

  const theme = { ...PHASE_THEMES[dayPhase], label: lm(PHASE_THEMES[dayPhase].label) };
  const isMorningDone = useMemo(() => isCategoryCompleted('morning'), [isCategoryCompleted]);
  const isEveningDone = useMemo(() => isCategoryCompleted('evening'), [isCategoryCompleted]);

  // حساب الأذكار والتسبيحات المنجزة اليوم فعلياً
  const metrics = useMemo(() => {
    const morningItems = adhkarData?.find((c) => c.category === 'morning')?.items || [];
    const eveningItems = adhkarData?.find((c) => c.category === 'evening')?.items || [];

    const morningDoneCount = isMorningDone
      ? morningItems.length
      : morningItems.filter((item) => (counts[item.id] || 0) >= item.count).length;
    const eveningDoneCount = isEveningDone
      ? eveningItems.length
      : eveningItems.filter((item) => (counts[item.id] || 0) >= item.count).length;

    let completedDhikrs = 0;
    (adhkarData || []).forEach((cat) => {
      if (cat.category === 'favorites') return;
      const done = isCategoryCompleted(cat.category);
      cat.items.forEach((item) => {
        if (done || (counts[item.id] || 0) >= item.count) completedDhikrs += 1;
      });
    });

    const completedAwrad = (progress.personalAwrad || []).filter((w) => w.currentCount >= w.targetCount).length;
    completedDhikrs += completedAwrad;

    const todayKey = now.toISOString().split('T')[0];
    const todayTasbih = progress.dailyStats?.[todayKey]?.tasbih || 0;
    const streakDays = progress.streak?.current || 0;

    return {
      morningTotal: morningItems.length,
      morningDoneCount,
      eveningTotal: eveningItems.length,
      eveningDoneCount,
      completedDhikrs,
      todayTasbih,
      streakDays,
    };
  }, [adhkarData, counts, isMorningDone, isEveningDone, isCategoryCompleted, progress.personalAwrad, progress.dailyStats, progress.streak, now]);

  // التنبيه الإيماني الذكي المتغير حسب الوقت والتقويم الهجري
  const smartReminder = useMemo(() => {
    const m = moment(now);
    if (settings.hijriOffset) m.add(settings.hijriOffset, 'days');
    const hDay = m.iDate();
    const hMonth = m.iMonth();
    const wDay = now.getDay();

    if ((dayPhase === 'fajr' || dayPhase === 'morning') && !isMorningDone) {
      return {
        text: metrics.morningDoneCount > 0
          ? lm("أكمل أذكار الصباح ({{value0}}/{{value1}})", {value0: metrics.morningDoneCount, value1: metrics.morningTotal})
          : lm("ابدأ يومك بحصن أذكار الصباح"),
        route: '/adhkar/morning',
      };
    }
    if ((dayPhase === 'evening' || dayPhase === 'night') && !isEveningDone) {
      return {
        text: metrics.eveningDoneCount > 0
          ? lm("أكمل أذكار المساء ({{value0}}/{{value1}})", {value0: metrics.eveningDoneCount, value1: metrics.eveningTotal})
          : lm("أدركت المساء — حصّن قلبك بأذكار المساء"),
        route: '/adhkar/evening',
      };
    }
    if (wDay === 5) return { text: lm("سُنة الجمعة: سورة الكهف والصلاة على النبي ﷺ"), route: '/quran/18' };
    if (hMonth === 8) return { text: lm("شهر رمضان: اغتنم وقتك بتلاوة القرآن والدعاء"), route: '/quran' };
    if (hDay >= 13 && hDay <= 15) return { text: lm("الأيام البيض ({{value0}} هـ) — يُسن صيام اليوم", {value0: hDay}), route: '/fasting-tracker' };
    if ((wDay === 1 || wDay === 4) && (dayPhase === 'fajr' || dayPhase === 'morning')) {
      return { text: wDay === 1 ? lm("سُنة الإثنين: يُستحب صيام اليوم") : lm("سُنة الخميس: يُستحب صيام اليوم"), route: '/fasting-tracker' };
    }
    if (dayPhase === 'night') return { text: lm("ختام اليوم: سورة الملك وأذكار النوم والوتر"), route: '/adhkar/sleeping' };
    return { text: lm("أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ — سبّح الآن"), route: '/tasbih' };
  }, [now, settings.hijriOffset, dayPhase, isMorningDone, isEveningDone, metrics, t]);

  // آية الوقت المختارة
  const currentAyah = useMemo(() => {
    const phaseMatch = PHASE_VERSES.filter((v) => v.phase === dayPhase);
    const verses = [...phaseMatch, ...INSPIRATIONS.filter((i) => i.type === 'verse')];
    const dayOfYear = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86400000);
    return verses[dayOfYear % verses.length];
  }, [dayPhase, now]);

  // تأثير الموجة الضوئية الخفيف عند اللمس
  const handleCardPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const id = ++rippleIdRef.current;
    setRipples((prev) => [...prev.slice(-2), { id, x: e.clientX - rect.left, y: e.clientY - rect.top }]);
    const timer = setTimeout(() => {
      rippleTimers.current.delete(timer);
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 480);
    rippleTimers.current.add(timer);
  }, []);

  const cycleMode = useCallback(() => {
    triggerHaptic('light');
    setActiveMode((prev) => MODES_ORDER[(MODES_ORDER.indexOf(prev) + 1) % MODES_ORDER.length]);
  }, []);

  return {
    now,
    dayPhase,
    theme,
    prayerInfo,
    metrics,
    smartReminder,
    currentAyah,
    activeMode,
    cycleMode,
    ripples,
    cardRef,
    handleCardPointerDown,
  };
}
