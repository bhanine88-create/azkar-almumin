import React, { useLayoutEffect, useRef } from 'react';
import { Calendar, Sunrise, Moon, CheckCircle2 } from 'lucide-react';
import { useAppContext } from '../AppContext';
import { useTranslation } from '../i18n';
import { cn, getHijriDate, getGregorianDate } from '../lib/utils';
import { useSmartNavigation } from '../lib/navigation';
import { useSmartHeroUpdate } from './smart-hero-update/useSmartHeroUpdate';
import { TouchRippleOverlay, SmartTopHeaderStrip, SmartInteractiveTicker } from './smart-hero-update/SmartHeroOverlayAndTicker';

/**
 * Keeps the two date columns side by side: when their natural width is larger
 * than the capsule, the row's font shrinks (down to 60%) through the
 * --date-scale CSS variable. Written straight to the element so measuring never re-renders the
 * Home card.
 */
/** Two short columns can shrink further than one long line could (Russian at 320 px needs ~0.66). */
const MIN_DATE_SCALE = 0.6;

function useFitDateRow(contentKey: string) {
  const rowRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = rowRef.current;
    const content = contentRef.current;
    if (!row || !content) return;
    let frame = 0;
    const icon = content.querySelector<SVGElement>('[data-date-icon]');
    const fit = () => {
      row.style.setProperty('--date-scale', '1');
      const available = row.clientWidth;
      const needed = content.scrollWidth;
      // Every size in the row is in em, so the width scales linearly; the
      // extra 1% absorbs sub-pixel rounding. The content is at least as wide
      // as the row (min-width: 100%), so "fits" is needed <= available.
      const ideal = needed <= available ? 1 : Math.floor((available / needed) * 100) / 100 - 0.01;
      row.style.setProperty('--date-scale', String(Math.min(1, Math.max(MIN_DATE_SCALE, ideal))));
      return ideal >= MIN_DATE_SCALE;
    };
    const measure = () => {
      if (icon) icon.style.display = '';
      // Very long month names on the narrowest phones (Russian at 320 px):
      // drop the calendar icon before the text would have to get any smaller.
      if (!fit() && icon) {
        icon.style.display = 'none';
        fit();
      }
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    let alive = true;
    document.fonts?.ready.then(() => { if (alive) schedule(); }).catch(() => undefined);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    observer?.observe(row);
    if (!observer) window.addEventListener('resize', schedule);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      if (!observer) window.removeEventListener('resize', schedule);
    };
  }, [contentKey]);
  return { rowRef, contentRef };
}

export const HomeIdentityCard = React.memo(function HomeIdentityCard() {
  const { settings, isCategoryCompleted } = useAppContext();
  const { t, currentLang, isRtl } = useTranslation(settings.appLanguage);
  const { navigate } = useSmartNavigation();
  const { now, dayPhase, theme, prayerInfo, metrics, smartReminder, currentAyah, activeMode, cycleMode, ripples, cardRef, handleCardPointerDown } = useSmartHeroUpdate();
  const hijriDate = getHijriDate(now, settings.hijriOffset, currentLang);
  const gregorianDate = getGregorianDate(now, currentLang);
  const { rowRef: dateRowRef, contentRef: dateContentRef } = useFitDateRow(`${hijriDate}|${gregorianDate}`);
  return (<>
      {/* User ID Card (البطاقة التعريفية) */}
      <div className="px-1">
        <div
          ref={cardRef}
          data-testid="home-identity-card"
          onPointerDown={handleCardPointerDown}
          className={cn(
            "rounded-2xl p-3 text-white relative overflow-hidden transition-all duration-300 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.3)] min-h-[110px] flex flex-col justify-center",
            "bg-gradient-to-br", theme.cardBg,

          )}

        >
          <TouchRippleOverlay ripples={ripples} />
          {/* Decorative border */}
          <div className="absolute inset-0 rounded-2xl pointer-events-none border-[0.5px] border-white/20 shadow-[inset_0_2px_4px_rgba(255,255,255,0.4),inset_0_-4px_10px_rgba(0,0,0,0.4)]" />
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-white/0 via-white/10 to-white/0 opacity-50 pointer-events-none" />

          {/* Immersive Background Elements */}
          <div className="absolute inset-0 opacity-[0.15] mix-blend-overlay pointer-events-none bg-[url('/images/arabesque.png')] rounded-2xl overflow-hidden" />

          <div className="absolute inset-0 overflow-hidden rounded-2xl pointer-events-none">
            <div className="absolute -top-10 -right-10 w-48 h-48 text-white/20 rounded-full card-glow" />
            <div className="absolute -bottom-12 -left-12 w-40 h-40 text-emerald-400/20 rounded-full card-glow" />
          </div>

          {/* Header Area: Status - Centered Day Name (No Capsule) */}
          <div className="relative z-10 flex flex-col gap-1">
            <SmartTopHeaderStrip now={now} currentLang={currentLang} dayPhase={dayPhase} phaseLabel={theme.label} prayerInfo={prayerInfo} completedDhikrs={metrics.completedDhikrs} onNavigate={navigate} />

            {/* Header Area: Dates Display - Advanced Compact Glass Capsule */}
            <div
              onClick={() => navigate('/hijri-calendar')}
              role="button"
              className={cn(
                // No backdrop-blur here: both branches below set a fully opaque
                // bg-gradient, so the blur has nothing of the page showing
                // through to blur. It rendered nothing and still forced the
                // WebView to read back and blur the backdrop on every frame the
                // home screen scrolled.
                // Phase 6 (client screenshot): two columns, the Hijri date at the
                // start and the Gregorian at the end, each with its label under
                // it. The colours are unchanged. When the pair is wider than the
                // capsule (long month names, narrow phones, large system font)
                // the font scales down instead of wrapping; see useFitDateRow.
                "navigation-card flex items-center justify-center rounded-xl px-3 py-1.5 min-h-[44px]",
                "border relative overflow-hidden shadow-[inset_0_1.5px_6px_rgba(255,255,255,0.4)]",
                "cursor-pointer hover:opacity-95 active:scale-[0.98] transition-all select-none",
                "bg-gradient-to-br", theme.capsuleBg
              )}
              aria-label={`${t('hijri_date_title')}: ${hijriDate} — ${t('gregorian_title')}: ${gregorianDate}`}
            >
              {/* Light Reflection */}
              <div className="absolute top-0 left-0 w-full h-1/3 bg-gradient-to-b from-white/30 to-transparent pointer-events-none" />

              {/* Vibrant Glow Effect */}
              <div className="absolute inset-0 bg-gradient-to-br from-green-300/50 to-transparent pointer-events-none opacity-90 mix-blend-overlay" />

              <div ref={dateRowRef} className="relative z-10 flex min-w-0 w-full items-center justify-center overflow-hidden">
                <div
                  ref={dateContentRef}
                  className="flex items-center justify-between gap-[1.1em] whitespace-nowrap text-white drop-shadow-md"
                  style={{ fontSize: 'calc(15px * var(--date-scale, 1))', width: 'max-content', minWidth: '100%' }}
                >
                  <div className="flex flex-col items-start gap-[0.3em] leading-none">
                    <bdi className="font-black tracking-tight" data-testid="home-hijri-date">{hijriDate}</bdi>
                    <span className="text-[0.7em] font-bold text-white/80">{t('hijri_date_title')}</span>
                  </div>
                  <div className="flex flex-col items-end gap-[0.3em] leading-none">
                    <bdi className="font-black tracking-tight" data-testid="home-gregorian-date">{gregorianDate}</bdi>
                    <span className="inline-flex items-center gap-[0.35em] text-[0.7em] font-bold text-white/80">
                      {t('gregorian_title')}
                      <Calendar data-date-icon="" className="shrink-0 stroke-[2.5]" style={{ width: '1.15em', height: '1.15em' }} aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-2.5">
            <SmartInteractiveTicker activeMode={activeMode} isRtl={isRtl} smartReminder={smartReminder} currentAyah={currentAyah} metrics={metrics} onCycleMode={cycleMode} onNavigate={navigate} />
          </div>

          {/* Adhkar Categories - Floating Smart Navigation - More Compact */}
          <div className="relative z-10 flex gap-2 mt-3 ">
            {[
              {
                to: "/adhkar/morning",
                title: t('morning_label'),
                icon: <Sunrise size={18} className="text-amber-300 drop-shadow-[0_0_8px_rgba(252,211,77,0.5)]" />,
                isCompleted: isCategoryCompleted('morning'),
                color: "from-amber-400 to-orange-500",
                borderColor: "border-amber-400/35"
              },
              {
                to: "/adhkar/evening",
                title: t('evening_label'),
                icon: <Moon size={18} className="text-indigo-300 drop-shadow-[0_0_8px_rgba(165,180,252,0.5)]" />,
                isCompleted: isCategoryCompleted('evening'),
                color: "from-indigo-900 via-purple-900 to-slate-900",
                borderColor: "border-indigo-400/35"
              }
            ].map((item) => (
              <button
                key={item.to}
                onClick={() => navigate(item.to)}
                className={cn(
                  "navigation-card min-w-0 flex-1 flex items-center justify-center gap-3 p-2.5 rounded-2xl transition-all duration-300 group",
                  // As above: item.color is an opaque gradient in both cases, so
                  // the backdrop-blur that used to sit here was invisible and
                  // paid for twice over — once per button, every frame.
                  "border shadow-lg relative overflow-hidden bg-gradient-to-br min-h-[48px] cursor-pointer outline-none",
                  item.color,
                  item.borderColor
                )}
              >
                <div className="flex items-center gap-2.5 relative z-10">
                  <div className="shrink-0 group-hover:scale-110 transition-transform duration-200">
                    {item.icon}
                  </div>
                  <span className="font-black text-[15px] tracking-tight">{item.title}</span>
                  {item.isCompleted && (
                    <div
                      className="shrink-0"
                    >
                      <CheckCircle2 size={12} className="text-emerald-400" />
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

  </>);
});
