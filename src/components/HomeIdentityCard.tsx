import React from 'react';
import { Calendar, Sunrise, Moon, CheckCircle2 } from 'lucide-react';
import { useAppContext } from '../AppContext';
import { useTranslation } from '../i18n';
import { cn, getHijriDate, getGregorianDate } from '../lib/utils';
import { useSmartNavigation } from '../lib/navigation';
import { useSmartHeroUpdate } from './smart-hero-update/useSmartHeroUpdate';
import { TouchRippleOverlay, SmartTopHeaderStrip, SmartInteractiveTicker } from './smart-hero-update/SmartHeroOverlayAndTicker';

export const HomeIdentityCard = React.memo(function HomeIdentityCard() {
  const { settings, isCategoryCompleted } = useAppContext();
  const { t, currentLang, isRtl } = useTranslation(settings.appLanguage);
  const { navigate } = useSmartNavigation();
  const { now, dayPhase, theme, prayerInfo, metrics, smartReminder, currentAyah, activeMode, cycleMode, ripples, cardRef, handleCardPointerDown } = useSmartHeroUpdate();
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
                // flex-wrap: at larger system font sizes the two dates no longer
                // fit side by side. Without it each date wrapped mid-string —
                // "هـ" alone on its own line — and the divider drifted off
                // centre. Now each date stays on one line (whitespace-nowrap
                // below) and the pair stacks when it must.
                "navigation-card flex flex-wrap gap-x-5 gap-y-1.5 items-center justify-between rounded-2xl px-3.5 py-1.5 tracking-tight",
                "border relative overflow-hidden shadow-[inset_0_1.5px_6px_rgba(255,255,255,0.4)]",
                "cursor-pointer hover:opacity-95 active:scale-[0.98] transition-all select-none",
                "bg-gradient-to-br", theme.capsuleBg
              )}
            >
              {/* Light Reflection */}
              <div className="absolute top-0 left-0 w-full h-1/3 bg-gradient-to-b from-white/30 to-transparent pointer-events-none" />

              {/* Vibrant Glow Effect */}
              <div className="absolute inset-0 bg-gradient-to-br from-green-300/50 to-transparent pointer-events-none opacity-90 mix-blend-overlay" />

              <div className="flex flex-col text-start relative z-10">
                <span className="text-[17px] font-black tracking-tight leading-none drop-shadow-md mb-0.5 text-white whitespace-nowrap">{getHijriDate(now, settings.hijriOffset, currentLang)}</span>
                <div className="flex items-center gap-1.5 opacity-90">
                  <div className="w-1 h-1 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,1)]" />
                  <span className="text-[10px] font-bold text-white/90 uppercase tracking-widest drop-shadow-sm">{t('hijri_date_title')}</span>
                </div>
              </div>

              {/*
                No divider element between the two dates. As a third flex item it
                had nowhere sensible to go once the dates wrapped onto two rows at
                larger font sizes: justify-between parked it alone at the far edge
                of the first row as a stray vertical line. The gap-x on the
                container keeps the dates apart when they share a row.
              */}

              <div className="flex flex-col items-end relative z-10">
                <span className="text-[15px] font-black text-white leading-none tracking-tight mb-0.5 drop-shadow-md whitespace-nowrap">{getGregorianDate(now, currentLang)}</span>
                <div className="flex items-center gap-1 text-white/90 opacity-90">
                  <Calendar size={11} className="stroke-[3] drop-shadow-sm" />
                  <span className="text-[9px] font-black uppercase tracking-widest drop-shadow-sm">{t('gregorian_title')}</span>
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
