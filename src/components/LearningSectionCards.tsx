import React from "react";
import { Link } from "react-router-dom";
import { BookmarkCheck, Heart, Sprout } from "lucide-react";
import { useAppContext } from "../AppContext";
import { useTranslation } from "../i18n";
import { littleMuslimText as lm } from "../i18n/littleMuslimText";
import {
  readLittleMuslimProgress,
  littleMuslimStars,
} from "../services/littleMuslimProgress";
import { cn } from "../lib/utils";

/** Shared entrance cards keep the Home and Adhkar menus visually consistent. */
export function LearningSectionCards({
  showPersonalAwrad = true,
  showLittleMuslim = true,
}: {
  showPersonalAwrad?: boolean;
  showLittleMuslim?: boolean;
}) {
  const { settings, progress, toggleFavoriteUnified } = useAppContext();
  const { t } = useTranslation(settings.appLanguage);
  const child = readLittleMuslimProgress();
  const cards = [
    {
      visible: showPersonalAwrad,
      route: "/personal-awrad",
      title: t("pa_title", "أذكاري الخاصة"),
      description: t(
        "pa_hub_description",
        "مساحتك الخاصة لإضافة ومتابعة أذكارك وأدعيتك القرآنية والنبوية"
      ),
      icon: BookmarkCheck,
      gradient: "from-rose-600 via-rose-700 to-red-950",
      testId: "personal-awrad-entry-card",
    },
    {
      visible: showLittleMuslim,
      route: "/little-muslim",
      title: t("lm_title", "المسلم الصغير"),
      description: lm(
        "{{stars}} نجمة • {{surahs}} سور و{{adhkar}} أذكار محفوظة",
        {
          stars: littleMuslimStars(child),
          surahs: child.memorizedSurahIds.length,
          adhkar: child.masteredDhikrIds.length,
        }
      ),
      icon: Sprout,
      gradient: "from-blue-800 via-blue-900 to-slate-950",
      testId: "little-muslim-entry-card",
    },
  ].filter((card) => card.visible);

  return (
    <div
      className={cn(
        "grid gap-3 px-1 w-full",
        cards.length === 2 ? "grid-cols-2" : "grid-cols-1"
      )}
      data-testid="learning-section-cards"
    >
      {cards.map((card) => {
        const favoriteId = `adhkar_${card.route.slice(1)}`;
        const favorite = progress.favorites?.some(
          (item) => item.id === favoriteId && item.type === "adhkar"
        );
        return (
          <div
            key={card.route}
            className={cn(
              "relative min-w-0 rounded-[28px] border-2 border-white/90 overflow-hidden bg-gradient-to-br shadow-xl shadow-slate-900/25",
              card.gradient
            )}
          >
            <Link
              to={card.route}
              data-testid={card.testId}
              className="navigation-card relative min-h-[180px] sm:min-h-[210px] h-full p-3 pt-5 flex flex-col items-center justify-center gap-2 text-center text-white active:scale-[0.98] transition-transform"
            >
              <div
                className="absolute inset-0 opacity-[0.07] mix-blend-overlay pointer-events-none"
                style={{ backgroundImage: "url('/images/arabesque.png')" }}
              />
              <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center">
                <card.icon size={26} />
              </div>
              <h3 className="relative text-base sm:text-xl font-black leading-snug break-words">
                {card.title}
              </h3>
              <p className="relative text-[11px] sm:text-sm text-white/85 font-bold leading-relaxed break-words">
                {card.description}
              </p>
            </Link>
            <button
              type="button"
              aria-label={
                favorite
                  ? t("remove_from_favorites", "إزالة من المفضلة")
                  : t("add_to_favorites", "إضافة للمفضلة")
              }
              onClick={() =>
                toggleFavoriteUnified({
                  id: favoriteId,
                  type: "adhkar",
                  title: card.title,
                  subtitle: card.description,
                  route: card.route,
                })
              }
              className="absolute top-1 start-1 w-9 h-9 flex items-center justify-center text-white/60 hover:text-rose-200"
            >
              <Heart
                size={17}
                className={favorite ? "fill-rose-300 text-rose-300" : ""}
              />
            </button>
          </div>
        );
      })}
    </div>
  );
}
