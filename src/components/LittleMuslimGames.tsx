import {
  littleMuslimText as lm,
  localizeLittleMuslimData,
} from "../i18n/littleMuslimText";
import { useTranslation } from "../i18n";
import React, {
  useState,
  useMemo,
  useCallback,
  useRef,
  useEffect,
} from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Puzzle,
  Layers,
  CheckCircle2,
  RotateCcw,
  Star,
  Trophy,
  Lightbulb,
  Sparkles,
  ArrowLeftRight,
  GraduationCap,
  ChevronLeft,
} from "lucide-react";
import { cn, triggerHaptic } from "../lib/utils";
import { SCHOOL_LIFE_SCENARIOS as BASE_SCHOOL_LIFE_SCENARIOS } from "../data/littleMuslimCurriculum";

type GameKind = "match" | "pillars_order" | "school_scenarios";
type MatchSubMode = "connect" | "memory";

export interface LittleMuslimGamesProps {
  activeFontStack: string;
  fontSize: string;
  dhikrTextClass: string;
  renderDhikrText: (text: string) => React.ReactNode;
  hapticEnabled: boolean;
  completedGameRounds: number;
  onGameRoundWon: (bonusStars: number, toastMessage: string) => void;
}

interface DhikrMatchPair {
  id: string;
  situationTitle: string;
  situationHint: string;
  dhikrText: string;
  category: "daily" | "home" | "mosque" | "manners";
  scene:
    | "morning"
    | "food_before"
    | "food_after"
    | "sleep"
    | "clothes"
    | "mosque"
    | "mosque_exit"
    | "home"
    | "home_enter"
    | "study"
    | "riding"
    | "rain"
    | "sneeze"
    | "mirror"
    | "anger"
    | "gift";
  accentClass: string;
}

interface PillarOrderItem {
  order: number;
  id: string;
  title: string;
  shortNote: string;
  clue: string;
  gradient: string;
  iconKey: "shahada" | "salah" | "zakah" | "sawm" | "hajj";
}

const BASE_MATCH_PAIRS: DhikrMatchPair[] = [
  // المجموعة ١: اليومي والطعام
  {
    id: "mp_morning",
    situationTitle: "عند الاستيقاظ صباحاً",
    situationHint: "شروق الشمس وبداية يوم مبارك جديد",
    dhikrText:
      "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ",
    category: "daily",
    scene: "morning",
    accentClass: "from-amber-400 to-orange-500",
  },
  {
    id: "mp_eat_before",
    situationTitle: "قبل البدء بالطعام والشراب",
    situationHint: "أمام المائدة وباليد اليمنى",
    dhikrText: "بِسْمِ اللَّهِ",
    category: "daily",
    scene: "food_before",
    accentClass: "from-lime-500 to-emerald-600",
  },
  {
    id: "mp_eat_after",
    situationTitle: "بعد الشبع والانتهاء من الطعام",
    situationHint: "شكر الله تعالى والاعتراف بفضله ونعمته",
    dhikrText:
      "الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ",
    category: "daily",
    scene: "food_after",
    accentClass: "from-emerald-500 to-teal-700",
  },
  {
    id: "mp_sleep",
    situationTitle: "عند الذهاب إلى النوم",
    situationHint: "الاستلقاء بطهارة على الشق الأيمن",
    dhikrText: "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا",
    category: "daily",
    scene: "sleep",
    accentClass: "from-violet-500 to-indigo-700",
  },

  // المجموعة ٢: البيت والتنقل
  {
    id: "mp_home_leave",
    situationTitle: "عند الخروج من البيت",
    situationHint: "التوكل على الله وحفظه في الطريق",
    dhikrText:
      "بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
    category: "home",
    scene: "home",
    accentClass: "from-sky-400 to-blue-600",
  },
  {
    id: "mp_home_enter",
    situationTitle: "عند الدخول إلى البيت",
    situationHint: "ذكر الله والسلام على أهل البيت",
    dhikrText:
      "بِسْمِ اللَّهِ وَلَجْنَا، وَبِسْمِ اللَّهِ خَرَجْنَا، وَعَلَى اللَّهِ رَبِّنَا تَوَكَّلْنَا",
    category: "home",
    scene: "home_enter",
    accentClass: "from-emerald-400 to-teal-600",
  },
  {
    id: "mp_riding",
    situationTitle: "عند ركوب السيارة أو الحافلة",
    situationHint: "دعاء الركوب والسفر لحفظ الله ورعايته",
    dhikrText:
      "سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ، وَإِنَّا إِلَىٰ رَبِّنَا لَمُنقَلِبُونَ",
    category: "home",
    scene: "riding",
    accentClass: "from-amber-500 to-yellow-600",
  },
  {
    id: "mp_mirror",
    situationTitle: "عند النظر في المرآة",
    situationHint: "سؤال الله تجميل الأخلاق وحسن الهيئة",
    dhikrText: "اللَّهُمَّ كَمَا حَسَّنْتَ خَلْقِي فَحَسِّنْ خُلُقِي",
    category: "home",
    scene: "mirror",
    accentClass: "from-purple-500 to-pink-600",
  },

  // المجموعة ٣: المسجد والعلم
  {
    id: "mp_mosque",
    situationTitle: "عند دخول المسجد",
    situationHint: "بالقدم اليمنى وسؤال الله من رحمته",
    dhikrText: "اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ",
    category: "mosque",
    scene: "mosque",
    accentClass: "from-teal-500 to-cyan-700",
  },
  {
    id: "mp_mosque_exit",
    situationTitle: "عند الخروج من المسجد",
    situationHint: "بالقدم اليسرى وسؤال فضل الله العظيم",
    dhikrText: "اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ",
    category: "mosque",
    scene: "mosque_exit",
    accentClass: "from-cyan-500 to-blue-600",
  },
  {
    id: "mp_rain",
    situationTitle: "عند نزول المطر والخير",
    situationHint: "الدعاء بالبركة والخير النافع عند الغيث",
    dhikrText: "اللَّهُمَّ صَيِّبًا نَافِعًا",
    category: "mosque",
    scene: "rain",
    accentClass: "from-blue-400 to-indigo-600",
  },
  {
    id: "mp_study",
    situationTitle: "قبل المذاكرة والقراءة",
    situationHint: "طلب العلم والفهم والتوفيق من الله",
    dhikrText:
      "اللَّهُمَّ انْفَعْنِي بِمَا عَلَّمْتَنِي، وَعَلِّمْنِي مَا يَنْفَعُنِي، وَزِدْنِي عِلْمًا",
    category: "mosque",
    scene: "study",
    accentClass: "from-amber-500 to-emerald-700",
  },

  // المجموعة ٤: الآداب والأخلاق
  {
    id: "mp_clothes",
    situationTitle: "عند لبس ثوب جديد",
    situationHint: "شكر الله على ستره وزينته",
    dhikrText:
      "الْحَمْدُ لِلَّهِ الَّذِي كَسَانِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ",
    category: "manners",
    scene: "clothes",
    accentClass: "from-pink-500 to-rose-600",
  },
  {
    id: "mp_sneeze",
    situationTitle: "عند العطاس وتشميت العاطس",
    situationHint: "حمد الله، وقول السامع يرحمك الله",
    dhikrText:
      "يقول العاطس: «الْحَمْدُ لِلَّهِ»، ويقول له جليسه: «يَرْحَمُكَ اللَّهُ»، فيرد: «يَهْدِيكُمُ اللَّهُ وَيُصْلِحُ بَالَكُمْ»",
    category: "manners",
    scene: "sneeze",
    accentClass: "from-emerald-500 to-green-600",
  },
  {
    id: "mp_anger",
    situationTitle: "عند الغضب أو الانفعال",
    situationHint: "الاستعاذة بالله من الشيطان لتهدئة النفس",
    dhikrText: "أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ",
    category: "manners",
    scene: "anger",
    accentClass: "from-rose-500 to-red-600",
  },
  {
    id: "mp_gift",
    situationTitle: "عند الشكر وإسداء معروف",
    situationHint: "الدعاء بأحسن الجزاء لمن صنع إليك معروفاً",
    dhikrText: "جَزَاكَ اللَّهُ خَيْرًا",
    category: "manners",
    scene: "gift",
    accentClass: "from-teal-500 to-emerald-700",
  },
];

const BASE_ORDERED_ISLAM_PILLARS: PillarOrderItem[] = [
  {
    order: 1,
    id: "p1",
    title: "الشهادتان",
    shortNote: "أشهد أن لا إله إلا الله وأن محمداً رسول الله ﷺ",
    clue: "هو الأساس الأول الذي يدخل به الإنسان في الإسلام",
    gradient: "from-emerald-500 to-teal-700",
    iconKey: "shahada",
  },
  {
    order: 2,
    id: "p2",
    title: "إقام الصلاة",
    shortNote: "أداء الصلوات الخمس في أوقاتها بخشوع",
    clue: "الركن الثاني وهو صلة يومية بالله خمس مرات",
    gradient: "from-sky-500 to-blue-700",
    iconKey: "salah",
  },
  {
    order: 3,
    id: "p3",
    title: "إيتاء الزكاة",
    shortNote: "إخراج حق الفقراء والمحتاجين من المال بمحبة",
    clue: "الركن الثالث وفيه عون للفقراء وبركة في المال",
    gradient: "from-amber-500 to-orange-600",
    iconKey: "zakah",
  },
  {
    order: 4,
    id: "p4",
    title: "صوم رمضان",
    shortNote: "الصيام من الفجر حتى المغرب في الشهر المبارك",
    clue: "الركن الرابع ويكون في شهر القرآن الكريم",
    gradient: "from-violet-500 to-indigo-700",
    iconKey: "sawm",
  },
  {
    order: 5,
    id: "p5",
    title: "حج البيت",
    shortNote: "زيارة بيت الله الحرام في مكة لمن استطاع",
    clue: "الركن الخامس والأخير في شهر ذي الحجة",
    gradient: "from-rose-500 to-red-700",
    iconKey: "hajj",
  },
];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Simple Kid-Friendly Vector Scene Illustrations (Crisp at any DPI) */
const SituationSceneSvg: React.FC<{ scene: DhikrMatchPair["scene"] }> = ({
  scene,
}) => {
  switch (scene) {
    case "morning":
      return (
        <svg
          viewBox="0 0 64 64"
          className="w-12 h-12 shrink-0"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="16" fill="#FEF3C7" />
          <path
            d="M8 50 Q24 38 36 44 Q48 48 56 42 L56 54 L8 54 Z"
            fill="#10B981"
            opacity="0.85"
          />
          <circle cx="32" cy="28" r="11" fill="#F59E0B" />
          <g stroke="#F59E0B" strokeWidth="2.8" strokeLinecap="round">
            <line x1="32" y1="9" x2="32" y2="14" />
            <line x1="17" y1="15" x2="21" y2="19" />
            <line x1="47" y1="15" x2="43" y2="19" />
            <line x1="12" y1="28" x2="17" y2="28" />
            <line x1="47" y1="28" x2="52" y2="28" />
          </g>
        </svg>
      );
    case "food_before":
      return (
        <svg
          viewBox="0 0 64 64"
          className="w-12 h-12 shrink-0"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="16" fill="#ECFDF5" />
          <circle
            cx="30"
            cy="34"
            r="16"
            fill="#FFFFFF"
            stroke="#059669"
            strokeWidth="3"
          />
          <circle cx="30" cy="34" r="10" fill="#D1FAE5" />
          <circle cx="27" cy="33" r="3" fill="#F59E0B" />
          <circle cx="33" cy="36" r="2.5" fill="#10B981" />
          <rect x="49" y="18" width="4" height="28" rx="2" fill="#047857" />
          <circle cx="51" cy="18" r="4.5" fill="#047857" />
        </svg>
      );
    case "food_after":
      return (
        <svg
          viewBox="0 0 64 64"
          className="w-12 h-12 shrink-0"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="16" fill="#D1FAE5" />
          <circle
            cx="32"
            cy="34"
            r="16"
            fill="#FFFFFF"
            stroke="#047857"
            strokeWidth="3"
          />
          <path
            d="M25 34 L30 39 L40 29"
            fill="none"
            stroke="#059669"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M48 14 L50 18 L54 20 L50 22 L48 26 L46 22 L42 20 L46 18 Z"
            fill="#F59E0B"
          />
        </svg>
      );
    case "sleep":
      return (
        <svg
          viewBox="0 0 64 64"
          className="w-12 h-12 shrink-0"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="16" fill="#312E81" />
          <path
            d="M36 16 A13 13 0 1 0 49 32 A10 10 0 1 1 36 16 Z"
            fill="#FBBF24"
          />
          <circle cx="18" cy="20" r="2" fill="#FDE68A" />
          <circle cx="24" cy="14" r="1.5" fill="#FDE68A" />
          <rect x="12" y="40" width="40" height="12" rx="6" fill="#E0E7FF" />
          <rect x="14" y="36" width="14" height="7" rx="3.5" fill="#FFFFFF" />
        </svg>
      );
    case "clothes":
      return (
        <svg
          viewBox="0 0 64 64"
          className="w-12 h-12 shrink-0"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="16" fill="#FCE7F3" />
          <path
            d="M22 15 L11 23 L16 32 L21 28 L21 50 L43 50 L43 28 L48 32 L53 23 L42 15 Q32 21 22 15 Z"
            fill="#EC4899"
          />
          <path
            d="M27 16 Q32 22 37 16"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="32" cy="30" r="2.2" fill="#FDE68A" />
        </svg>
      );
    case "mosque":
      return (
        <svg
          viewBox="0 0 64 64"
          className="w-12 h-12 shrink-0"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="16" fill="#CCFBF1" />
          <path d="M18 32 C18 20 46 20 46 32 Z" fill="#006A4E" />
          <rect x="16" y="32" width="32" height="20" rx="3" fill="#059669" />
          <path d="M27 52 L27 40 A5 5 0 0 1 37 40 L37 52 Z" fill="#FDE68A" />
          <rect x="30.8" y="13" width="2.4" height="7" fill="#D97706" />
          <circle cx="32" cy="12" r="2.6" fill="#F59E0B" />
        </svg>
      );
    case "mosque_exit":
      return (
        <svg
          viewBox="0 0 64 64"
          className="w-12 h-12 shrink-0"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="16" fill="#E0F2FE" />
          <path d="M20 30 C20 22 44 22 44 30 Z" fill="#0369A1" />
          <rect x="18" y="30" width="28" height="22" rx="2" fill="#0284C7" />
          <path d="M27 52 L27 41 A5 5 0 0 1 37 41 L37 52 Z" fill="#FEF08A" />
          <circle cx="32" cy="16" r="3" fill="#F59E0B" />
          <path
            d="M48 38 L54 38 M51 35 L54 38 L51 41"
            stroke="#0284C7"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "home":
      return (
        <svg
          viewBox="0 0 64 64"
          className="w-12 h-12 shrink-0"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="16" fill="#E0F2FE" />
          <path d="M12 31 L32 14 L52 31 Z" fill="#0284C7" />
          <rect
            x="17"
            y="31"
            width="30"
            height="21"
            rx="2"
            fill="#FFFFFF"
            stroke="#0284C7"
            strokeWidth="2.5"
          />
          <rect x="27" y="37" width="10" height="15" rx="2" fill="#F59E0B" />
          <circle cx="34.5" cy="44" r="1.3" fill="#FFFFFF" />
          <path
            d="M49 45 L55 45 M52 42 L55 45 L52 48"
            stroke="#0284C7"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "home_enter":
      return (
        <svg
          viewBox="0 0 64 64"
          className="w-12 h-12 shrink-0"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="16" fill="#ECFDF5" />
          <path d="M12 30 L32 14 L52 30 Z" fill="#059669" />
          <rect
            x="17"
            y="30"
            width="30"
            height="22"
            rx="2"
            fill="#FFFFFF"
            stroke="#059669"
            strokeWidth="2.5"
          />
          <path
            d="M26 52 L26 38 A6 6 0 0 1 38 38 L38 52 Z"
            fill="#FEF3C7"
            stroke="#D97706"
            strokeWidth="1.5"
          />
          <circle cx="32" cy="24" r="3.5" fill="#F59E0B" />
        </svg>
      );
    case "riding":
      return (
        <svg
          viewBox="0 0 64 64"
          className="w-12 h-12 shrink-0"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="16" fill="#FEF3C7" />
          <path d="M12 36 L18 24 L44 24 L52 36 Z" fill="#F59E0B" />
          <rect x="10" y="35" width="44" height="13" rx="4" fill="#D97706" />
          <rect x="20" y="27" width="10" height="7" rx="1.5" fill="#FEF3C7" />
          <rect x="34" y="27" width="10" height="7" rx="1.5" fill="#FEF3C7" />
          <circle cx="20" cy="48" r="5" fill="#1E293B" />
          <circle cx="20" cy="48" r="2" fill="#FFFFFF" />
          <circle cx="44" cy="48" r="5" fill="#1E293B" />
          <circle cx="44" cy="48" r="2" fill="#FFFFFF" />
        </svg>
      );
    case "mirror":
      return (
        <svg
          viewBox="0 0 64 64"
          className="w-12 h-12 shrink-0"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="16" fill="#F5F3FF" />
          <ellipse
            cx="32"
            cy="30"
            rx="14"
            ry="18"
            fill="#EDE9FE"
            stroke="#8B5CF6"
            strokeWidth="2.5"
          />
          <ellipse cx="32" cy="30" rx="10" ry="14" fill="#FFFFFF" />
          <circle cx="28" cy="28" r="1.8" fill="#6D28D9" />
          <circle cx="36" cy="28" r="1.8" fill="#6D28D9" />
          <path
            d="M28 34 Q32 38 36 34"
            fill="none"
            stroke="#6D28D9"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <rect x="29" y="48" width="6" height="8" rx="2" fill="#8B5CF6" />
        </svg>
      );
    case "rain":
      return (
        <svg
          viewBox="0 0 64 64"
          className="w-12 h-12 shrink-0"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="16" fill="#EFF6FF" />
          <path
            d="M20 34 A9 9 0 0 1 35 25 A11 11 0 0 1 48 34 A7 7 0 0 1 46 42 L18 42 A7 7 0 0 1 20 34 Z"
            fill="#93C5FD"
            stroke="#3B82F6"
            strokeWidth="1.5"
          />
          <line
            x1="22"
            y1="46"
            x2="19"
            y2="54"
            stroke="#2563EB"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="32"
            y1="46"
            x2="29"
            y2="54"
            stroke="#2563EB"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="42"
            y1="46"
            x2="39"
            y2="54"
            stroke="#2563EB"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      );
    case "study":
      return (
        <svg
          viewBox="0 0 64 64"
          className="w-12 h-12 shrink-0"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="16" fill="#FEF9C3" />
          <path
            d="M14 22 Q23 19 32 23 L32 47 Q23 43 14 46 Z"
            fill="#FFFFFF"
            stroke="#047857"
            strokeWidth="2.5"
          />
          <path
            d="M50 22 Q41 19 32 23 L32 47 Q41 43 50 46 Z"
            fill="#FFFFFF"
            stroke="#047857"
            strokeWidth="2.5"
          />
          <line
            x1="19"
            y1="30"
            x2="27"
            y2="30"
            stroke="#10B981"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1="37"
            y1="30"
            x2="45"
            y2="30"
            stroke="#10B981"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="32" cy="14" r="4" fill="#F59E0B" />
        </svg>
      );
    case "sneeze":
      return (
        <svg
          viewBox="0 0 64 64"
          className="w-12 h-12 shrink-0"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="16" fill="#ECFDF5" />
          <circle
            cx="32"
            cy="30"
            r="14"
            fill="#FDE68A"
            stroke="#D97706"
            strokeWidth="1.8"
          />
          <circle cx="26" cy="28" r="2" fill="#92400E" />
          <circle cx="38" cy="28" r="2" fill="#92400E" />
          <path
            d="M28 35 Q32 39 36 35"
            fill="none"
            stroke="#92400E"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M38 42 L48 44 L44 54 L36 50 Z"
            fill="#FFFFFF"
            stroke="#059669"
            strokeWidth="1.8"
          />
          <circle cx="48" cy="34" r="2" fill="#059669" />
          <circle cx="53" cy="40" r="1.5" fill="#10B981" />
        </svg>
      );
    case "anger":
      return (
        <svg
          viewBox="0 0 64 64"
          className="w-12 h-12 shrink-0"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="16" fill="#FFF1F2" />
          <circle
            cx="32"
            cy="32"
            r="16"
            fill="#FFE4E6"
            stroke="#F43F5E"
            strokeWidth="2"
          />
          <path
            d="M32 20 C32 20 22 26 22 34 C22 40 26 44 32 44 C38 44 42 40 42 34 C42 26 32 20 32 20 Z"
            fill="#0284C7"
            opacity="0.85"
          />
          <circle cx="32" cy="35" r="3" fill="#FFFFFF" />
          <path
            d="M22 18 L26 22 M42 18 L38 22"
            stroke="#F43F5E"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case "gift":
      return (
        <svg
          viewBox="0 0 64 64"
          className="w-12 h-12 shrink-0"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="16" fill="#F0FDF4" />
          <rect x="18" y="28" width="28" height="24" rx="3" fill="#10B981" />
          <rect x="15" y="22" width="34" height="8" rx="2" fill="#059669" />
          <rect x="30" y="22" width="4" height="30" fill="#FBBF24" />
          <path
            d="M28 17 C25 14 21 16 23 20 C25 22 30 22 30 22 C30 22 30 17 28 17 Z"
            fill="#FBBF24"
          />
          <path
            d="M36 17 C39 14 43 16 41 20 C39 22 34 22 34 22 C34 22 34 17 36 17 Z"
            fill="#FBBF24"
          />
        </svg>
      );
  }
};

const PillarMiniEmblem: React.FC<{ iconKey: PillarOrderItem["iconKey"] }> = ({
  iconKey,
}) => {
  switch (iconKey) {
    case "shahada":
      return (
        <svg
          viewBox="0 0 36 36"
          className="w-7 h-7 shrink-0"
          aria-hidden="true"
        >
          <circle cx="18" cy="18" r="16" fill="rgba(255,255,255,0.18)" />
          <path
            d="M18 7 L21 15 L29 15 L22.5 20 L25 28 L18 23 L11 28 L13.5 20 L7 15 L15 15 Z"
            fill="#FEB10B"
          />
        </svg>
      );
    case "salah":
      return (
        <svg
          viewBox="0 0 36 36"
          className="w-7 h-7 shrink-0"
          aria-hidden="true"
        >
          <circle cx="18" cy="18" r="16" fill="rgba(255,255,255,0.18)" />
          <path d="M10 18 C10 11 26 11 26 18 Z" fill="#FEB10B" />
          <rect x="9" y="18" width="18" height="10" rx="2" fill="#FFFFFF" />
          <rect x="15" y="21" width="6" height="7" rx="1" fill="#006A4E" />
        </svg>
      );
    case "zakah":
      return (
        <svg
          viewBox="0 0 36 36"
          className="w-7 h-7 shrink-0"
          aria-hidden="true"
        >
          <circle cx="18" cy="18" r="16" fill="rgba(255,255,255,0.18)" />
          <circle cx="15" cy="20" r="6.5" fill="#FEB10B" />
          <circle
            cx="22"
            cy="16"
            r="5.5"
            fill="#FDE68A"
            stroke="#D97706"
            strokeWidth="1.5"
          />
        </svg>
      );
    case "sawm":
      return (
        <svg
          viewBox="0 0 36 36"
          className="w-7 h-7 shrink-0"
          aria-hidden="true"
        >
          <circle cx="18" cy="18" r="16" fill="rgba(255,255,255,0.18)" />
          <path
            d="M21 9 A8.5 8.5 0 1 0 28 21 A6.5 6.5 0 1 1 21 9 Z"
            fill="#FEB10B"
          />
        </svg>
      );
    case "hajj":
      return (
        <svg
          viewBox="0 0 36 36"
          className="w-7 h-7 shrink-0"
          aria-hidden="true"
        >
          <circle cx="18" cy="18" r="16" fill="rgba(255,255,255,0.18)" />
          <rect
            x="10"
            y="10"
            width="16"
            height="16"
            rx="2"
            fill="#1E293B"
            stroke="#FFFFFF"
            strokeWidth="1.2"
          />
          <rect x="10" y="14" width="16" height="3" fill="#FEB10B" />
        </svg>
      );
  }
};

const BASE_MATCH_CATEGORIES = [
  { id: "all", label: "جميع المواقف", count: 16 },
  { id: "daily", label: "اليومي والطعام", count: 4 },
  { id: "home", label: "البيت والتنقل", count: 4 },
  { id: "mosque", label: "المسجد والعلم", count: 4 },
  { id: "manners", label: "الآداب والأخلاق", count: 4 },
] as const;

const BASE_MEMORY_ROUNDS = [
  { idx: 0, label: "المجموعة ١: اليومي والطعام", start: 0, end: 4 },
  { idx: 1, label: "المجموعة ٢: البيت والتنقل", start: 4, end: 8 },
  { idx: 2, label: "المجموعة ٣: المسجد والعلم", start: 8, end: 12 },
  { idx: 3, label: "المجموعة ٤: الآداب والأخلاق", start: 12, end: 16 },
];

export const LittleMuslimGames: React.FC<LittleMuslimGamesProps> = ({
  activeFontStack,
  fontSize,
  dhikrTextClass,
  renderDhikrText,
  hapticEnabled,
  completedGameRounds,
  onGameRoundWon,
}) => {
  const { currentLang, t } = useTranslation();
  const {
    MATCH_PAIRS,
    ORDERED_ISLAM_PILLARS,
    MATCH_CATEGORIES,
    MEMORY_ROUNDS,
    SCHOOL_LIFE_SCENARIOS,
  } = useMemo(
    () =>
      localizeLittleMuslimData({
        MATCH_PAIRS: BASE_MATCH_PAIRS,
        ORDERED_ISLAM_PILLARS: BASE_ORDERED_ISLAM_PILLARS,
        MATCH_CATEGORIES: BASE_MATCH_CATEGORIES,
        MEMORY_ROUNDS: BASE_MEMORY_ROUNDS,
        SCHOOL_LIFE_SCENARIOS: BASE_SCHOOL_LIFE_SCENARIOS,
      }),
    [currentLang, t]
  );
  const memoryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearMemoryTimer = () => {
    if (memoryTimer.current !== null) clearTimeout(memoryTimer.current);
    memoryTimer.current = null;
  };
  useEffect(() => clearMemoryTimer, []);
  const [selectedGame, setSelectedGame] = useState<GameKind>("match");

  // === GAME 1 STATE: MATCHING ADHKAR ===
  const [matchSubMode, setMatchSubMode] = useState<MatchSubMode>("connect");
  const [situationCategory, setSituationCategory] = useState<string>("all");
  const [memoryRoundIdx, setMemoryRoundIdx] = useState<number>(0);

  const filteredSituations = useMemo(() => {
    if (situationCategory === "all") return MATCH_PAIRS;
    return MATCH_PAIRS.filter((p) => p.category === situationCategory);
  }, [situationCategory, MATCH_PAIRS]);

  const [pickedSituationId, setPickedSituationId] = useState<string | null>(
    null
  );
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [connectWon, setConnectWon] = useState(false);

  const selectedSituationPair = useMemo(
    () => MATCH_PAIRS.find((p) => p.id === pickedSituationId) || null,
    [pickedSituationId, MATCH_PAIRS]
  );

  // Memory Flip Mode state (4 pairs = 8 cards: 4 situation tiles + 4 dhikr tiles)
  interface MemoryCard {
    uid: string;
    pairId: string;
    kind: "situation" | "dhikr";
    pair: DhikrMatchPair;
  }

  const currentMemoryPairs = useMemo(() => {
    const round = MEMORY_ROUNDS[memoryRoundIdx] || MEMORY_ROUNDS[0];
    return MATCH_PAIRS.slice(round.start, round.end);
  }, [memoryRoundIdx, MEMORY_ROUNDS, MATCH_PAIRS]);

  const buildMemoryDeck = useCallback(
    (pairs: DhikrMatchPair[]): MemoryCard[] => {
      const cards: MemoryCard[] = [];
      pairs.forEach((pair) => {
        cards.push({
          uid: `${pair.id}_sit`,
          pairId: pair.id,
          kind: "situation",
          pair,
        });
        cards.push({
          uid: `${pair.id}_dhk`,
          pairId: pair.id,
          kind: "dhikr",
          pair,
        });
      });
      return shuffleArray(cards);
    },
    []
  );

  const [memoryDeck, setMemoryDeck] = useState<MemoryCard[]>(() =>
    buildMemoryDeck(MATCH_PAIRS.slice(0, 4))
  );
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [memoryMatchedPairIds, setMemoryMatchedPairIds] = useState<string[]>(
    []
  );
  const [memoryMoves, setMemoryMoves] = useState(0);
  const [memoryLocked, setMemoryLocked] = useState(false);

  const resetMemoryRound = useCallback(
    (nextIdx: number) => {
      clearMemoryTimer();
      const targetIdx = (nextIdx + MEMORY_ROUNDS.length) % MEMORY_ROUNDS.length;
      const round = MEMORY_ROUNDS[targetIdx];
      const slice = MATCH_PAIRS.slice(round.start, round.end);
      setMemoryRoundIdx(targetIdx);
      setMemoryDeck(buildMemoryDeck(slice));
      setFlippedUids([]);
      setMemoryMatchedPairIds([]);
      setMemoryMoves(0);
      setMemoryLocked(false);
    },
    [buildMemoryDeck, MEMORY_ROUNDS, MATCH_PAIRS]
  );

  const resetConnectProgress = () => {
    if (hapticEnabled) triggerHaptic("light");
    setMatchedIds([]);
    setPickedSituationId(null);
    setConnectWon(false);
  };

  const handlePickSituation = (id: string) => {
    if (hapticEnabled) triggerHaptic("light");
    setPickedSituationId(id);
  };

  const handleMarkSituationLearned = (id: string) => {
    if (matchedIds.includes(id)) return;
    if (hapticEnabled) triggerHaptic("success");
    const nextMatched = [...matchedIds, id];
    setMatchedIds(nextMatched);
    if (nextMatched.length === MATCH_PAIRS.length) {
      setConnectWon(true);
      onGameRoundWon(
        30,
        lm(
          "ما شاء الله تبارك الله! حفظت أذكار جميع المواقف الـ ١٦ بنجاح (+30 ★)"
        )
      );
    } else if (nextMatched.length % 4 === 0) {
      onGameRoundWon(
        15,
        lm("أحسنت! أتممت حفظ {{value0}} من أذكار المواقف (+15 ★)", {
          value0: nextMatched.length,
        })
      );
    }
  };

  const handleFlipMemoryCard = (card: MemoryCard) => {
    if (memoryLocked) return;
    if (memoryMatchedPairIds.includes(card.pairId)) return;
    if (flippedUids.includes(card.uid)) return;

    if (hapticEnabled) triggerHaptic("light");
    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length === 2) {
      setMemoryMoves((m) => m + 1);
      setMemoryLocked(true);
      const firstCard = memoryDeck.find((c) => c.uid === nextFlipped[0]);
      if (firstCard && firstCard.pairId === card.pairId) {
        if (hapticEnabled) triggerHaptic("success");
        const nextMatched = [...memoryMatchedPairIds, card.pairId];
        memoryTimer.current = setTimeout(() => {
          setMemoryMatchedPairIds(nextMatched);
          setFlippedUids([]);
          setMemoryLocked(false);
          if (nextMatched.length === currentMemoryPairs.length) {
            onGameRoundWon(
              20,
              lm("ذاكرة قوية ما شاء الله! طابقت كل أزواج هذه المجموعة (+20 ★)")
            );
          }
        }, 380);
      } else {
        memoryTimer.current = setTimeout(() => {
          setFlippedUids([]);
          setMemoryLocked(false);
        }, 850);
      }
    }
  };

  // === GAME 2 STATE: ORDERING THE 5 PILLARS OF ISLAM (MASJID BUILDER) ===
  const [placedPillars, setPlacedPillars] = useState<PillarOrderItem[]>([]);
  const [shuffledPillarBank, setShuffledPillarBank] = useState<
    PillarOrderItem[]
  >(() => shuffleArray(ORDERED_ISLAM_PILLARS));
  const [pillarHint, setPillarHint] = useState<string | null>(null);
  const [pillarMistakes, setPillarMistakes] = useState(0);

  const nextExpectedOrder = placedPillars.length + 1;
  const masjidComplete = placedPillars.length === ORDERED_ISLAM_PILLARS.length;

  const handleSelectPillar = (pillar: PillarOrderItem) => {
    if (masjidComplete) return;
    if (placedPillars.some((p) => p.id === pillar.id)) return;

    if (pillar.order === nextExpectedOrder) {
      if (hapticEnabled) triggerHaptic("success");
      const nextPlaced = [...placedPillars, pillar];
      setPlacedPillars(nextPlaced);
      setPillarHint(null);
      if (nextPlaced.length === ORDERED_ISLAM_PILLARS.length) {
        onGameRoundWon(
          20,
          lm("أحسنت البناء! رتّبت أركان الإسلام الخمسة بنجاح (+20 ★)")
        );
      }
    } else {
      if (hapticEnabled) triggerHaptic("light");
      const targetPillar = ORDERED_ISLAM_PILLARS.find(
        (p) => p.order === nextExpectedOrder
      );
      setPillarMistakes((m) => m + 1);
      setPillarHint(
        targetPillar
          ? lm("نبحث الآن عن الركن رقم {{value0}}: {{value1}}", {
              value0: nextExpectedOrder,
              value1: targetPillar.clue,
            })
          : lm("حاول ترتيب الأركان بالترتيب الصحيح!")
      );
    }
  };

  const resetPillarsGame = () => {
    if (hapticEnabled) triggerHaptic("light");
    setPlacedPillars([]);
    setShuffledPillarBank(shuffleArray(ORDERED_ISLAM_PILLARS));
    setPillarHint(null);
    setPillarMistakes(0);
  };

  // === GAME 3 STATE: SCHOOL LIFE SMART SCENARIOS ===
  const [scenarioSetIdx, setScenarioSetIdx] = useState<number>(0); // 0 = first 4 scenarios, 1 = next 4
  const [scenarioStep, setScenarioStep] = useState<number>(0);
  const [selectedScenarioOpt, setSelectedScenarioOpt] = useState<number | null>(
    null
  );
  const [scenarioCorrectCount, setScenarioCorrectCount] = useState<number>(0);
  const [scenarioWon, setScenarioWon] = useState<boolean>(false);

  const activeScenarios = useMemo(() => {
    return scenarioSetIdx === 0
      ? SCHOOL_LIFE_SCENARIOS.slice(0, 4)
      : SCHOOL_LIFE_SCENARIOS.slice(4, 8);
  }, [scenarioSetIdx, SCHOOL_LIFE_SCENARIOS]);

  const currentScenario = activeScenarios[scenarioStep] || activeScenarios[0];

  const handlePickScenarioOption = (optIdx: number) => {
    if (selectedScenarioOpt !== null) return;
    setSelectedScenarioOpt(optIdx);
    const chosen = currentScenario.options[optIdx];
    if (chosen?.isCorrect) {
      if (hapticEnabled) triggerHaptic("success");
      setScenarioCorrectCount((c) => c + 1);
    } else {
      if (hapticEnabled) triggerHaptic("light");
    }
  };

  const handleAdvanceScenario = () => {
    if (scenarioStep < activeScenarios.length - 1) {
      setScenarioStep((s) => s + 1);
      setSelectedScenarioOpt(null);
    } else {
      setScenarioWon(true);
      onGameRoundWon(
        20,
        lm("طالب ذكي ومؤدب في المدرسة! أنهيت تحدي المواقف (+20 ★)")
      );
    }
  };

  const resetScenariosGame = (nextSetIdx: number) => {
    if (hapticEnabled) triggerHaptic("light");
    setScenarioSetIdx(nextSetIdx);
    setScenarioStep(0);
    setSelectedScenarioOpt(null);
    setScenarioCorrectCount(0);
    setScenarioWon(false);
  };

  return (
    <div className="space-y-3.5 w-full">
      {/* Games Header & Selector */}
      <section className="w-full rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-2 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center shadow-sm shrink-0">
              <Sparkles size={22} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                {lm("أنشطة وتحديات المسلم الصغير")}
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                {lm(
                  "بطاقات مصوّرة تفاعلية لتثبيت الأذكار وترتيب أركان الإسلام ومواقف الحياة · الأنشطة المنجزة: "
                )}
                {completedGameRounds}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              if (hapticEnabled) triggerHaptic("light");
              setSelectedGame("match");
            }}
            className={cn(
              "min-h-[76px] sm:min-h-[68px] p-2 sm:p-3 rounded-2xl border flex flex-col sm:flex-row items-center sm:items-center text-center sm:text-start gap-1.5 sm:gap-3 transition-all cursor-pointer",
              selectedGame === "match"
                ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 ring-1 ring-emerald-500/25"
                : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-emerald-400"
            )}
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 text-white flex items-center justify-center shrink-0">
              <Puzzle size={19} />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-tight">
                {lm("مطابقة الأذكار")}
              </p>
              <p className="hidden sm:block text-xs font-semibold text-teal-700 dark:text-teal-300 line-clamp-1">
                {lm("الموقف بالذكر أو الذاكرة")}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              if (hapticEnabled) triggerHaptic("light");
              setSelectedGame("pillars_order");
            }}
            className={cn(
              "min-h-[76px] sm:min-h-[68px] p-2 sm:p-3 rounded-2xl border flex flex-col sm:flex-row items-center sm:items-center text-center sm:text-start gap-1.5 sm:gap-3 transition-all cursor-pointer",
              selectedGame === "pillars_order"
                ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 ring-1 ring-emerald-500/25"
                : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-emerald-400"
            )}
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center shrink-0">
              <Layers size={19} />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-tight">
                {lm("أركان الإسلام")}
              </p>
              <p className="hidden sm:block text-xs font-semibold text-teal-700 dark:text-teal-300 line-clamp-1">
                {lm("رتّب الأركان الخمسة")}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              if (hapticEnabled) triggerHaptic("light");
              setSelectedGame("school_scenarios");
            }}
            className={cn(
              "min-h-[76px] sm:min-h-[68px] p-2 sm:p-3 rounded-2xl border flex flex-col sm:flex-row items-center sm:items-center text-center sm:text-start gap-1.5 sm:gap-3 transition-all cursor-pointer",
              selectedGame === "school_scenarios"
                ? "bg-blue-50 dark:bg-blue-950/50 border-blue-600 ring-1 ring-blue-500/25"
                : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-blue-500"
            )}
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-blue-700 to-slate-900 text-white flex items-center justify-center shrink-0">
              <GraduationCap size={19} />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-tight">
                {lm("مواقف المدرسة")}
              </p>
              <p className="hidden sm:block text-xs font-semibold text-blue-700 dark:text-blue-300 line-clamp-1">
                {lm("التصرف الذكي في الفصل")}
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* ==================== GAME 1: MATCHING ADHKAR ==================== */}
      {selectedGame === "match" && (
        <section className="w-full rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-2 sm:p-4 space-y-4">
          {/* Controls HUD */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setMatchSubMode("connect")}
                className={cn(
                  "min-h-[40px] px-3.5 rounded-lg text-xs font-black transition-colors cursor-pointer flex items-center gap-1.5",
                  matchSubMode === "connect"
                    ? "bg-[#006A4E] text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300"
                )}
              >
                <ArrowLeftRight size={14} />
                <span>{lm("الذكر الخاص بالموقف")}</span>
              </button>
              <button
                type="button"
                onClick={() => setMatchSubMode("memory")}
                className={cn(
                  "min-h-[40px] px-3.5 rounded-lg text-xs font-black transition-colors cursor-pointer flex items-center gap-1.5",
                  matchSubMode === "memory"
                    ? "bg-[#006A4E] text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300"
                )}
              >
                <Sparkles size={14} />
                <span>{lm("تحدي بطاقات الذاكرة")}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {matchSubMode === "connect" ? (
                <button
                  type="button"
                  onClick={resetConnectProgress}
                  className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-black flex items-center gap-1 cursor-pointer"
                  title={lm("إعادة تعيين الأذكار المحفوظة")}
                >
                  <RotateCcw size={14} />
                  <span>{lm("إعادة حفظ")}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => resetMemoryRound(memoryRoundIdx)}
                  className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-black flex items-center gap-1 cursor-pointer"
                  title={lm("إعادة ترتيب بطاقات الذاكرة")}
                >
                  <RotateCcw size={14} />
                  <span>{lm("إعادة")}</span>
                </button>
              )}
            </div>
          </div>

          {matchSubMode === "connect" ? (
            <>
              {/* Category Filter Pills for all 16 situations */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
                {MATCH_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      if (hapticEnabled) triggerHaptic("light");
                      setSituationCategory(cat.id);
                    }}
                    className={cn(
                      "px-3.5 py-1.5 rounded-xl text-xs font-black shrink-0 transition-colors cursor-pointer",
                      situationCategory === cat.id
                        ? "bg-[#006A4E] text-white shadow-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                    )}
                  >
                    {cat.label} ({cat.count})
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums px-1">
                <span>
                  {lm("اضغط على إحدى البطاقات ليظهر الذكر الخاص بها كاملاً:")}
                </span>
                <span className="text-emerald-700 dark:text-emerald-300 font-black">
                  {lm("تمّ حفظها: ")}
                  {matchedIds.length} / {MATCH_PAIRS.length}
                </span>
              </div>

              {connectWon ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="rounded-3xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-400 p-6 text-center space-y-4"
                >
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-[#006A4E] text-[#feb10b] flex items-center justify-center shadow-md">
                    <Trophy size={32} />
                  </div>
                  <div>
                    <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                      {lm(
                        "ما شاء الله تبارك الله! قرأت وحفظت أذكار المواقف الـ ١٦ بنجاح"
                      )}
                    </h3>
                    <p className="text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-200 mt-1 tabular-nums">
                      {lm("ربحت +30 نجمة جديدة لتعلّم أذكار اليوم المبارك")}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={resetConnectProgress}
                      className="min-h-[46px] px-5 rounded-2xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs sm:text-sm font-black cursor-pointer"
                    >
                      {lm("إعادة حفظ المواقف من جديد")}
                    </button>
                  </div>
                </motion.div>
              ) : (
                <div className="space-y-4">
                  {/* Section 1: Illustrated Situations (All 16 or Filtered by Category) */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-black text-slate-500 dark:text-slate-400 px-1">
                      {lm("١. المواقف اليومية المصوّرة (")}
                      {filteredSituations.length} {lm(" بطاقة)")}
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {filteredSituations.map((pair) => {
                        const isLearned = matchedIds.includes(pair.id);
                        const isPicked = pickedSituationId === pair.id;
                        return (
                          <button
                            key={pair.id}
                            type="button"
                            onClick={() => handlePickSituation(pair.id)}
                            className={cn(
                              "w-full min-h-[110px] p-2.5 sm:p-3 rounded-2xl border text-center flex flex-col items-center justify-center gap-2 transition-all relative cursor-pointer",
                              isPicked
                                ? "bg-amber-50 dark:bg-amber-950/40 border-amber-500 ring-2 ring-amber-400/35 shadow-sm"
                                : isLearned
                                ? "bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-500"
                                : "bg-[#FAF9F6] dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-emerald-400"
                            )}
                          >
                            <SituationSceneSvg scene={pair.scene} />
                            <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-snug">
                              {pair.situationTitle}
                            </p>
                            {isLearned && (
                              <CheckCircle2
                                size={17}
                                className="text-emerald-600 dark:text-emerald-400 absolute top-2 left-2"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Section 2: ONLY the Selected Card's Specific Dhikr */}
                  <div className="space-y-2.5 w-full">
                    <h3 className="text-sm font-black text-slate-700 dark:text-slate-300 px-1">
                      {lm("٢. الذكر الخاص بالبطاقة المختارة")}
                    </h3>

                    <AnimatePresence mode="wait">
                      {selectedSituationPair ? (
                        <motion.div
                          key={selectedSituationPair.id}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.18 }}
                          className="w-full rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/65 border-2 border-amber-400/70 dark:border-amber-600/60 p-3.5 sm:p-6 space-y-4 shadow-xs"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                              <SituationSceneSvg
                                scene={selectedSituationPair.scene}
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug">
                                  {selectedSituationPair.situationTitle}
                                </p>
                                <p className="text-xs sm:text-sm font-semibold text-teal-700 dark:text-teal-300 leading-relaxed mt-0.5">
                                  {selectedSituationPair.situationHint}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div
                            className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-emerald-500/20 px-4 sm:px-6 py-4 flex flex-wrap items-center justify-center content-center min-h-[105px] text-center"
                            style={{ flexWrap: "wrap" }}
                          >
                            <p
                              className={cn(
                                "font-extrabold select-text w-full",
                                dhikrTextClass
                              )}
                              style={{
                                fontFamily: activeFontStack,
                                fontSize: `calc(${fontSize} + 2px)`,
                                lineHeight: "1.45",
                              }}
                            >
                              {renderDhikrText(selectedSituationPair.dhikrText)}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={matchedIds.includes(
                              selectedSituationPair.id
                            )}
                            onClick={() =>
                              handleMarkSituationLearned(
                                selectedSituationPair.id
                              )
                            }
                            className={cn(
                              "w-full min-h-[48px] px-4 rounded-xl font-black text-sm sm:text-base flex items-center justify-center gap-2 transition-all",
                              matchedIds.includes(selectedSituationPair.id)
                                ? "bg-emerald-600 text-white cursor-default"
                                : "bg-[#006A4E] hover:bg-[#00523C] text-white cursor-pointer shadow-xs"
                            )}
                          >
                            {matchedIds.includes(selectedSituationPair.id) ? (
                              <>
                                <CheckCircle2
                                  size={19}
                                  className="text-[#feb10b]"
                                />
                                <span>
                                  {lm("أحسنت! قرأتَ وحفظتَ هذا الذكر")}
                                </span>
                              </>
                            ) : (
                              <>
                                <Star size={18} className="text-[#feb10b]" />
                                <span>
                                  {lm("قرأتُ وحفظتُ الذكر الخاص بهذه البطاقة")}
                                </span>
                              </>
                            )}
                          </button>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="empty-selection"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="w-full rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center space-y-1.5"
                        >
                          <Sparkles
                            size={24}
                            className="mx-auto text-amber-500"
                          />
                          <p className="text-sm sm:text-base font-black text-slate-700 dark:text-slate-200">
                            {lm("اضغط على أي بطاقة من المواقف المصوّرة أعلاه")}
                          </p>
                          <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
                            {lm(
                              "سيظهر هنا الذكر أو الدعاء المناسب للبطاقة التي اخترتها كاملاً"
                            )}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* MEMORY PAIRS FLIP GRID */
            <div className="space-y-4">
              {/* Group selector for memory challenge */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
                {MEMORY_ROUNDS.map((round) => (
                  <button
                    key={round.idx}
                    type="button"
                    onClick={() => resetMemoryRound(round.idx)}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-xs font-black shrink-0 transition-colors cursor-pointer",
                      memoryRoundIdx === round.idx
                        ? "bg-[#006A4E] text-white shadow-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                    )}
                  >
                    {round.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums px-1">
                <span>
                  {lm(
                    "اقلب بطاقتين في كل مرة لتطابق الصورة مع الذكر المناسب لها:"
                  )}
                </span>
                <span className="text-emerald-700 dark:text-emerald-300 font-black">
                  {lm("الأزواج: ")}
                  {memoryMatchedPairIds.length} / {currentMemoryPairs.length}{" "}
                  {lm(" · الحركات: ")}
                  {memoryMoves}
                </span>
              </div>

              {memoryMatchedPairIds.length === currentMemoryPairs.length ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="rounded-3xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-400 p-6 text-center space-y-4"
                >
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-[#006A4E] text-[#feb10b] flex items-center justify-center shadow-md">
                    <Trophy size={32} />
                  </div>
                  <div>
                    <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                      {lm("أبدعت! كشفت كل أزواج الذاكرة لهذه المجموعة")}
                    </h3>
                    <p className="text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-200 mt-1 tabular-nums">
                      {lm("ربحت +20 نجمة جديدة خلال ")}
                      {memoryMoves} {lm(" محاولة")}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        resetMemoryRound(
                          (memoryRoundIdx + 1) % MEMORY_ROUNDS.length
                        )
                      }
                      className="min-h-[46px] px-5 rounded-2xl bg-[#006A4E] hover:bg-[#00523C] text-white text-xs sm:text-sm font-black cursor-pointer"
                    >
                      {lm("المجموعة التالية (")}
                      {
                        MEMORY_ROUNDS[
                          (memoryRoundIdx + 1) % MEMORY_ROUNDS.length
                        ].label
                      }
                      )
                    </button>
                    <button
                      type="button"
                      onClick={() => resetMemoryRound(memoryRoundIdx)}
                      className="min-h-[46px] px-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-black cursor-pointer"
                    >
                      {lm("إعادة هذه المجموعة")}
                    </button>
                  </div>
                </motion.div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {memoryDeck.map((savedCard) => {
                    const card = { ...savedCard, pair: MATCH_PAIRS.find(pair => pair.id === savedCard.pairId) || savedCard.pair };
                    const isMatched = memoryMatchedPairIds.includes(
                      card.pairId
                    );
                    const isRevealed =
                      isMatched || flippedUids.includes(card.uid);
                    return (
                      <motion.button
                        key={card.uid}
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        data-testid={`kid-memory-${card.uid}`}
                        onClick={() => handleFlipMemoryCard(card)}
                        className={cn(
                          "min-h-[132px] p-3 rounded-2xl border flex flex-col items-center justify-center text-center transition-all cursor-pointer",
                          isMatched
                            ? "bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 cursor-default"
                            : isRevealed
                            ? "bg-[#FAF9F6] dark:bg-slate-800 border-amber-400 shadow-sm"
                            : "bg-gradient-to-br from-[#065f46] to-[#022c22] border-emerald-400/40 text-white hover:brightness-110"
                        )}
                      >
                        {!isRevealed ? (
                          <div className="space-y-1.5">
                            <Star
                              size={24}
                              className="mx-auto text-[#feb10b]"
                            />
                            <span className="text-xs font-black text-emerald-100 block">
                              {lm("اضغط للكشف")}
                            </span>
                          </div>
                        ) : card.kind === "situation" ? (
                          <div className="space-y-2 flex flex-col items-center">
                            <SituationSceneSvg scene={card.pair.scene} />
                            <span className="text-xs font-black text-slate-900 dark:text-white leading-snug">
                              {card.pair.situationTitle}
                            </span>
                          </div>
                        ) : (
                          <p
                            className={cn(
                              "text-xs sm:text-sm font-bold leading-relaxed",
                              dhikrTextClass
                            )}
                            style={{ fontFamily: activeFontStack }}
                          >
                            {renderDhikrText(card.pair.dhikrText)}
                          </p>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* ==================== GAME 2: ORDER THE 5 PILLARS (MASJID BUILDER) ==================== */}
      {selectedGame === "pillars_order" && (
        <section className="w-full rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-2 sm:p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                {lm("ابنِ بيت أركان الإسلام الخمسة بالترتيب الصحيح")}
              </h3>
              <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                {lm("اضغط على الأركان من ١ إلى ٥ لإضاءة أعمدة المسجد وقبته (")}
                {placedPillars.length} / 5)
              </p>
            </div>
            <button
              type="button"
              onClick={resetPillarsGame}
              className="min-h-[42px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-black flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw size={15} />
              <span>{lm("إعادة الترتيب")}</span>
            </button>
          </div>

          {/* Interactive Vector Masjid Architecture Graphic */}
          <div className="rounded-3xl bg-gradient-to-b from-emerald-950 via-[#04281b] to-[#021810] border border-emerald-500/30 p-3.5 sm:p-5 text-white">
            <div className="max-w-xl mx-auto">
              <svg
                viewBox="0 0 420 190"
                className="w-full h-auto"
                aria-label={lm("رسم تفاعلي لمسجد أركان الإسلام الخمسة")}
              >
                {/* Golden Mosque Dome - lights up fully when all 5 pillars are placed */}
                <g
                  style={{
                    transition: "opacity 300ms ease",
                    opacity: masjidComplete ? 1 : 0.35,
                  }}
                >
                  <rect
                    x="207"
                    y="6"
                    width="6"
                    height="16"
                    rx="2"
                    fill="#FEB10B"
                  />
                  <circle cx="210" cy="7" r="4" fill="#FEB10B" />
                  <path
                    d="M125 66 C125 22 295 22 295 66 Z"
                    fill={masjidComplete ? "#FEB10B" : "#065F46"}
                    stroke="#FEB10B"
                    strokeWidth="2.5"
                  />
                </g>

                {/* Roof Beam */}
                <rect
                  x="30"
                  y="64"
                  width="360"
                  height="14"
                  rx="5"
                  fill="#065F46"
                  stroke="#10B981"
                  strokeWidth="1.5"
                />

                {/* 5 Pillar Columns (Ordered 1..5 visually RTL right-to-left or centered) */}
                {[0, 1, 2, 3, 4].map((idx) => {
                  const pillarOrder = idx + 1;
                  const placed = placedPillars.find(
                    (p) => p.order === pillarOrder
                  );
                  // Place Pillar 1 on the far right (RTL natural reading order) -> Pillar 5 on far left
                  const xPos = 326 - idx * 72;
                  return (
                    <g key={pillarOrder}>
                      <rect
                        x={xPos}
                        y="78"
                        width="56"
                        height="86"
                        rx="8"
                        fill={placed ? "#059669" : "rgba(255,255,255,0.06)"}
                        stroke={placed ? "#FEB10B" : "rgba(255,255,255,0.28)"}
                        strokeWidth={placed ? "2.5" : "1.5"}
                        strokeDasharray={placed ? undefined : "5 4"}
                      />
                      <circle
                        cx={xPos + 28}
                        cy="102"
                        r="13"
                        fill={placed ? "#FEB10B" : "rgba(255,255,255,0.12)"}
                      />
                      <text
                        x={xPos + 28}
                        y="107"
                        textAnchor="middle"
                        fill={placed ? "#021810" : "#E2E8F0"}
                        fontSize="13"
                        fontWeight="800"
                      >
                        {pillarOrder}
                      </text>
                      <text
                        x={xPos + 28}
                        y="138"
                        textAnchor="middle"
                        fill={placed ? "#FFFFFF" : "#94A3B8"}
                        fontSize="10.5"
                        fontWeight="700"
                      >
                        {placed ? placed.title : lm("فارغ")}
                      </text>
                    </g>
                  );
                })}

                {/* Solid Base */}
                <rect
                  x="20"
                  y="164"
                  width="380"
                  height="18"
                  rx="6"
                  fill="#064E3B"
                  stroke="#FEB10B"
                  strokeWidth="1.5"
                />
              </svg>
            </div>

            {masjidComplete ? (
              <div className="mt-3 rounded-2xl bg-[#feb10b] text-[#021810] p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-black text-xs sm:text-sm">
                  <Trophy size={20} />
                  <span>
                    {lm(
                      "مبارك يا بطل! أتممت بناء أركان الإسلام الخمسة بالترتيب الصحيح (+20 ★)"
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={resetPillarsGame}
                  className="min-h-[38px] px-4 rounded-xl bg-[#021810] text-white text-xs font-black cursor-pointer"
                >
                  {lm("العب مجدداً")}
                </button>
              </div>
            ) : (
              <div className="mt-2 flex items-center justify-between text-xs sm:text-sm font-bold text-emerald-100/90 tabular-nums px-1">
                <span>
                  {lm("اختر الآن الركن رقم ")}
                  {nextExpectedOrder} {lm(" من البطاقات بالأسفل")}
                </span>
                <span>
                  {lm("محاولات خاطئة: ")}
                  {pillarMistakes}
                </span>
              </div>
            )}
          </div>

          <AnimatePresence>
            {pillarHint && !masjidComplete && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 p-3 flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-200"
              >
                <Lightbulb size={17} className="text-amber-500 shrink-0" />
                <span>{pillarHint}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Shuffled Pillar Choices Bank (Full-Width Responsive Cards with Larger Fonts) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 w-full">
            {shuffledPillarBank.map((savedPillar) => {
              const pillar = ORDERED_ISLAM_PILLARS.find(item => item.id === savedPillar.id) || savedPillar;
              const isPlaced = placedPillars.some((p) => p.id === pillar.id);
              return (
                <button
                  key={pillar.id}
                  type="button"
                  disabled={isPlaced || masjidComplete}
                  data-testid={`kid-pillar-${pillar.id}`}
                  onClick={() => handleSelectPillar(pillar)}
                  className={cn(
                    "w-full min-h-[78px] lg:min-h-[112px] p-3.5 sm:p-4 rounded-2xl border text-start flex lg:flex-col items-center lg:items-stretch justify-between gap-3 transition-all",
                    isPlaced
                      ? "bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-500 opacity-60 cursor-default"
                      : "bg-[#FAF9F6] dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-emerald-500 hover:-translate-y-0.5 cursor-pointer"
                  )}
                >
                  <div className="flex items-center justify-between gap-2.5 lg:w-full">
                    <div
                      className={cn(
                        "w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center shrink-0 shadow-xs",
                        pillar.gradient
                      )}
                    >
                      <PillarMiniEmblem iconKey={pillar.iconKey} />
                    </div>
                    <div className="lg:hidden min-w-0 flex-1">
                      <p className="text-base font-black text-slate-900 dark:text-white leading-snug">
                        {pillar.title}
                      </p>
                      <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">
                        {pillar.shortNote}
                      </p>
                    </div>
                    <span className="hidden lg:inline-flex">
                      {isPlaced ? (
                        <CheckCircle2
                          size={18}
                          className="text-emerald-600 dark:text-emerald-400 shrink-0"
                        />
                      ) : (
                        <Star size={15} className="text-amber-500 shrink-0" />
                      )}
                    </span>
                  </div>

                  <span className="lg:hidden shrink-0">
                    {isPlaced ? (
                      <CheckCircle2
                        size={20}
                        className="text-emerald-600 dark:text-emerald-400"
                      />
                    ) : (
                      <Star size={16} className="text-amber-500" />
                    )}
                  </span>

                  <div className="hidden lg:block">
                    <p className="text-base font-black text-slate-900 dark:text-white leading-snug">
                      {pillar.title}
                    </p>
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 leading-relaxed mt-1">
                      {pillar.shortNote}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* ==================== GAME 3: SMART SCHOOL LIFE SCENARIOS ==================== */}
      {selectedGame === "school_scenarios" && (
        <section className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-2 sm:p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                {lm("تحدي المواقف الذكية في المدرسة")}
              </h3>
              <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
                {lm("اقرأ كل موقف مدرسي واختر التصرف الذي يرضي الله ورسوله ﷺ")}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => resetScenariosGame(scenarioSetIdx === 0 ? 1 : 0)}
                className="min-h-[42px] px-3 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200 text-xs sm:text-sm font-black cursor-pointer"
              >
                {lm("المجموعة ")}
                {scenarioSetIdx === 0
                  ? lm("١ ← انتقل للمجموعة ٢")
                  : lm("٢ ← انتقل للمجموعة ١")}
              </button>
              <button
                type="button"
                onClick={() => resetScenariosGame(scenarioSetIdx)}
                className="min-h-[42px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-black flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw size={14} />
                <span>{lm("إعادة")}</span>
              </button>
            </div>
          </div>

          {scenarioWon ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-3xl bg-blue-50/80 dark:bg-blue-950/35 border border-blue-500/50 p-6 text-center space-y-4"
            >
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-blue-800 to-slate-950 text-[#feb10b] flex items-center justify-center shadow-md">
                <Trophy size={32} />
              </div>
              <div>
                <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                  {lm("بطل الأخلاق في المدرسة!")}
                </h3>
                <p className="text-xs sm:text-sm font-semibold text-blue-900 dark:text-blue-200 mt-1 tabular-nums">
                  {lm("أجبتَ عن ")}
                  {scenarioCorrectCount} {lm(" من ")}
                  {activeScenarios.length} {lm(" مواقف بنجاح · ربحت +20 نجمة")}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    resetScenariosGame(scenarioSetIdx === 0 ? 1 : 0)
                  }
                  className="min-h-[46px] px-5 rounded-2xl bg-blue-800 hover:bg-blue-900 text-white text-sm font-black cursor-pointer"
                >
                  {lm("العب المجموعة التالية")}
                </button>
                <button
                  type="button"
                  onClick={() => resetScenariosGame(scenarioSetIdx)}
                  className="min-h-[46px] px-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-black cursor-pointer"
                >
                  {lm("إعادة المحاولة")}
                </button>
              </div>
            </motion.div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs sm:text-sm font-black text-slate-500 dark:text-slate-400 tabular-nums px-1">
                <span>
                  {lm("الموقف ")}
                  {scenarioStep + 1} {lm(" من ")}
                  {activeScenarios.length} · {currentScenario.place}
                </span>
                <span className="text-blue-700 dark:text-blue-300">
                  {lm("الإجابات الصحيحة: ")}
                  {scenarioCorrectCount}
                </span>
              </div>

              <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-700 to-cyan-500 transition-all duration-300"
                  style={{
                    width: `${
                      ((scenarioStep + 1) / activeScenarios.length) * 100
                    }%`,
                  }}
                />
              </div>

              <div className="rounded-2xl bg-gradient-to-br from-blue-900 via-blue-950 to-slate-950 text-white p-4 sm:p-6 space-y-2 border border-blue-400/30">
                <p className="text-xs sm:text-sm font-bold text-[#feb10b]">
                  {currentScenario.title}
                </p>
                <p className="text-base sm:text-lg font-black leading-relaxed">
                  {currentScenario.situation}
                </p>
              </div>

              <div className="space-y-2.5">
                {currentScenario.options.map((opt, idx) => {
                  const answered = selectedScenarioOpt !== null;
                  const pickedThis = selectedScenarioOpt === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={answered}
                      onClick={() => handlePickScenarioOption(idx)}
                      className={cn(
                        "w-full min-h-[56px] px-4 py-3.5 rounded-2xl border text-start font-bold text-sm sm:text-base flex items-center justify-between gap-2 transition-all",
                        !answered &&
                          "bg-[#FAF9F6] dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-blue-500 text-slate-900 dark:text-white cursor-pointer",
                        answered &&
                          opt.isCorrect &&
                          "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-100",
                        answered &&
                          pickedThis &&
                          !opt.isCorrect &&
                          "bg-rose-50 dark:bg-rose-950/50 border-rose-400 text-rose-900 dark:text-rose-100",
                        answered &&
                          !pickedThis &&
                          !opt.isCorrect &&
                          "bg-slate-50 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800 text-slate-400"
                      )}
                    >
                      <span className="leading-relaxed">{opt.label}</span>
                      {answered && opt.isCorrect && (
                        <CheckCircle2
                          size={20}
                          className="text-emerald-600 shrink-0"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <AnimatePresence>
                {selectedScenarioOpt !== null && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-3"
                  >
                    <div
                      className={cn(
                        "p-3.5 sm:p-4 rounded-2xl border text-sm font-bold leading-relaxed flex items-start gap-2",
                        currentScenario.options[selectedScenarioOpt]?.isCorrect
                          ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200"
                          : "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200"
                      )}
                    >
                      <Lightbulb
                        size={18}
                        className="text-amber-500 shrink-0 mt-0.5"
                      />
                      <span>
                        {currentScenario.options[selectedScenarioOpt]?.feedback}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleAdvanceScenario}
                      className="w-full min-h-[48px] rounded-2xl bg-blue-800 hover:bg-blue-900 text-white font-black text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>
                        {scenarioStep < activeScenarios.length - 1
                          ? lm("الموقف التالي")
                          : lm("إنهاء الجولة واستلام النجوم (+20 ★)")}
                      </span>
                      <ChevronLeft size={17} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default LittleMuslimGames;
