import { useDeferredJsonStorage } from '../hooks/useDeferredJsonStorage';
import {
  littleMuslimText as lm,
  localizeLittleMuslimData,
} from "../i18n/littleMuslimText";
import { useTranslation } from "../i18n";
import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  LITTLE_MUSLIM_PROGRESS_KEY,
  LittleMuslimProgress,
  readLittleMuslimProgress,
  emptyLittleMuslimProgress,
  littleMuslimStars,
} from "../services/littleMuslimProgress";

import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  Star,
  CheckCircle2,
  Check,
  Copy,
  Share2,
  Sunrise,
  Utensils,
  Home as HomeIcon,
  Moon,
  MoonStar,
  Heart,
  Award,
  Trophy,
  RotateCcw,
  Droplets,
  HelpCircle,
  ChevronRight,
  ChevronLeft,
  Layers,
  Sprout,
  ShieldCheck,
  Lightbulb,
  Target,
  Eye,
  Shirt,
  SlidersHorizontal,
  X,
  Palette,
  Type,
  Search,
  BookOpen,
  Flame,
  Medal,
  Lock,
  Flower2,
  Bell,
  GraduationCap,
  BookOpenCheck,
  Compass,
  ScrollText,
  BookmarkCheck,
} from "lucide-react";
import { BackButton } from "./ui/BackButton";
import {
  cn,
  copyTextToClipboard,
  shareContent,
  triggerHaptic,
} from "../lib/utils";
import {
  safeLocalStorageGetItem,
  safeLocalStorageSetItem,
} from "../utils/storage";
import { useAppContext } from "../AppContext";
import { GOOGLE_PLAY_URL as PLAY_STORE_URL } from "../lib/appLinks";
import { useAppStability } from "../services/stabilityManager";
import { LittleMuslimGames } from "./LittleMuslimGames";
import {
  KID_SHORT_SURAHS as BASE_KID_SHORT_SURAHS,
  SALAH_STEPS as BASE_SALAH_STEPS,
  PROPHET_SEERAH_CARDS as BASE_PROPHET_SEERAH_CARDS,
  KID_SCHOOL_EXTRA_ADHKAR as BASE_KID_SCHOOL_EXTRA_ADHKAR,
  KID_SCHOOL_EXTRA_STORY as BASE_KID_SCHOOL_EXTRA_STORY,
  KID_SCHOOL_EXTRA_QUIZ as BASE_KID_SCHOOL_EXTRA_QUIZ,
  THREE_FUNDAMENTALS_KIDS as BASE_THREE_FUNDAMENTALS_KIDS,
  KID_AQEEDAH_LESSONS as BASE_KID_AQEEDAH_LESSONS,
  RELIGION_LEVELS as BASE_RELIGION_LEVELS,
} from "../data/littleMuslimCurriculum";

type MainTab =
  | "school"
  | "quran"
  | "adhkar"
  | "salah_wudu"
  | "creed"
  | "stories"
  | "games"
  | "quiz";
type KidSituation =
  | "all"
  | "morning"
  | "food"
  | "clothes"
  | "sleep"
  | "home"
  | "mosque"
  | "daily_life";

type KidFontId =
  | "Cairo"
  | "Baloo Bhaijaan 2"
  | "Marhey"
  | "Lemonada"
  | "Zain"
  | "Tajawal";

type KidColorThemeId =
  | "classic"
  | "rainbow"
  | "emerald"
  | "sky"
  | "violet"
  | "rose"
  | "amber";

type KidFontSizeId = "22px" | "26px" | "30px";

interface KidCategoryMeta {
  id: KidSituation;
  label: string;
  shortDesc: string;
  iconBg: string;
  activeBorder: string;
  badgeText: string;
  icon: React.ReactNode;
}

interface KidDhikr {
  id: string;
  title: string;
  situation: Exclude<KidSituation, "all">;
  whenToSay: string;
  text: string;
  meaningForChild: string;
  targetCount: number;
  repeatLabel: string;
}

interface WuduStep {
  id: string;
  step: number;
  title: string;
  detail: string;
  countHint: string;
}

interface KidManner {
  id: string;
  title: string;
  rule: string;
  evidence: string;
  challenge: string;
}

interface KidStory {
  id: string;
  title: string;
  subtitle: string;
  ageHint: string;
  paragraphs: string[];
  lesson: string;
  storyDua: string;
  accentGradient: string;
}

interface KidAllahName {
  id: string;
  name: string;
  meaning: string;
  kidAction: string;
}

interface SunnahDeed {
  id: string;
  title: string;
  rewardText: string;
}

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface LittleMuslimSettings {
  fontId: KidFontId;
  fontSize: KidFontSizeId;
  colorTheme: KidColorThemeId;
  showMeanings: boolean;
  celebrationSounds: boolean;
}

const PROGRESS_STORAGE_KEY = LITTLE_MUSLIM_PROGRESS_KEY;
const SETTINGS_STORAGE_KEY = "little_muslim_settings_v1";

interface KidFontOption {
  id: KidFontId;
  name: string;
  tag: string;
  stack: string;
  accentGradient: string;
  cssUrl?: string;
}

function getLittleMuslimContent() {
  const KID_SHORT_SURAHS = localizeLittleMuslimData(BASE_KID_SHORT_SURAHS);
  const SALAH_STEPS = localizeLittleMuslimData(BASE_SALAH_STEPS);
  const PROPHET_SEERAH_CARDS = localizeLittleMuslimData(
    BASE_PROPHET_SEERAH_CARDS
  );
  const KID_SCHOOL_EXTRA_ADHKAR = localizeLittleMuslimData(
    BASE_KID_SCHOOL_EXTRA_ADHKAR
  );
  const KID_SCHOOL_EXTRA_STORY = localizeLittleMuslimData(
    BASE_KID_SCHOOL_EXTRA_STORY
  );
  const KID_SCHOOL_EXTRA_QUIZ = localizeLittleMuslimData(
    BASE_KID_SCHOOL_EXTRA_QUIZ
  );
  const THREE_FUNDAMENTALS_KIDS = localizeLittleMuslimData(
    BASE_THREE_FUNDAMENTALS_KIDS
  );
  const KID_AQEEDAH_LESSONS = localizeLittleMuslimData(
    BASE_KID_AQEEDAH_LESSONS
  );
  const RELIGION_LEVELS = localizeLittleMuslimData(BASE_RELIGION_LEVELS);
  const KID_AVATARS = [
    {
      id: "scholar",
      label: lm("طالب العلم"),
      gradient: "from-blue-600 to-indigo-900",
      accentText: "text-[#feb10b]",
    },
    {
      id: "quran",
      label: lm("قارئ القرآن"),
      gradient: "from-emerald-600 to-teal-800",
      accentText: "text-emerald-200",
    },
    {
      id: "dhikr",
      label: lm("فارس الأذكار"),
      gradient: "from-amber-500 to-orange-700",
      accentText: "text-amber-100",
    },
    {
      id: "mosque",
      label: lm("نجم المسجد"),
      gradient: "from-violet-600 to-purple-900",
      accentText: "text-violet-200",
    },
  ];

  const KID_TASBIH_PHRASES = [
    {
      id: "subhan",
      phrase: "سُبْحَانَ اللَّهِ",
      meaning: lm("ننزّه الله ونحمده على خلقه الجميل"),
      activeGrad: "from-emerald-600 to-teal-800",
      ringText: "text-emerald-700 dark:text-emerald-300",
      chipBg:
        "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-800 dark:text-emerald-200",
    },
    {
      id: "hamd",
      phrase: "الْحَمْدُ لِلَّهِ",
      meaning: lm("نشكر الله على الصحة والأهل والمدرسة"),
      activeGrad: "from-amber-500 to-orange-700",
      ringText: "text-amber-700 dark:text-amber-300",
      chipBg:
        "bg-amber-50 dark:bg-amber-950/50 border-amber-400 text-amber-800 dark:text-amber-200",
    },
    {
      id: "akbar",
      phrase: "اللَّهُ أَكْبَرُ",
      meaning: lm("الله أكبر وأعظم من كل شيء"),
      activeGrad: "from-blue-700 to-indigo-900",
      ringText: "text-blue-700 dark:text-blue-300",
      chipBg:
        "bg-blue-50 dark:bg-blue-950/50 border-blue-400 text-blue-800 dark:text-blue-200",
    },
    {
      id: "astaghfir",
      phrase: "أَسْتَغْفِرُ اللَّهَ",
      meaning: lm("نطلب من الله المغفرة والقلب النظيف"),
      activeGrad: "from-rose-500 to-pink-700",
      ringText: "text-rose-700 dark:text-rose-300",
      chipBg:
        "bg-rose-50 dark:bg-rose-950/50 border-rose-400 text-rose-800 dark:text-rose-200",
    },
  ];

  const DEFAULT_PROGRESS = emptyLittleMuslimProgress();

  const DEFAULT_SETTINGS: LittleMuslimSettings = {
    fontId: "Baloo Bhaijaan 2",
    fontSize: "26px",
    colorTheme: "classic",
    showMeanings: true,
    celebrationSounds: true,
  };

  function getTodayDateKey(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  const KID_CATEGORIES: KidCategoryMeta[] = [
    {
      id: "all",
      label: lm("جميع الأذكار"),
      shortDesc: lm("كل البطاقات"),
      iconBg: "from-emerald-500 to-teal-700",
      activeBorder:
        "border-emerald-500 bg-emerald-50/90 dark:bg-emerald-950/50",
      badgeText: "text-emerald-700 dark:text-emerald-300",
      icon: <Sparkles size={19} className="text-white" />,
    },
    {
      id: "morning",
      label: lm("الصباح واليقظة"),
      shortDesc: lm("بداية اليوم"),
      iconBg: "from-amber-400 to-orange-600",
      activeBorder: "border-amber-500 bg-amber-50/90 dark:bg-amber-950/40",
      badgeText: "text-amber-700 dark:text-amber-300",
      icon: <Sunrise size={19} className="text-white" />,
    },
    {
      id: "food",
      label: lm("أذكار الطعام"),
      shortDesc: lm("الأكل والشرب"),
      iconBg: "from-lime-500 to-emerald-600",
      activeBorder: "border-lime-500 bg-lime-50/90 dark:bg-lime-950/40",
      badgeText: "text-emerald-700 dark:text-emerald-300",
      icon: <Utensils size={19} className="text-white" />,
    },
    {
      id: "clothes",
      label: lm("أذكار اللباس"),
      shortDesc: lm("الثوب والمرآة"),
      iconBg: "from-pink-500 to-rose-600",
      activeBorder: "border-pink-500 bg-pink-50/90 dark:bg-pink-950/40",
      badgeText: "text-rose-700 dark:text-rose-300",
      icon: <Shirt size={19} className="text-white" />,
    },
    {
      id: "sleep",
      label: lm("أذكار النوم"),
      shortDesc: lm("قبل أن أنام"),
      iconBg: "from-violet-500 to-indigo-700",
      activeBorder: "border-violet-500 bg-violet-50/90 dark:bg-violet-950/40",
      badgeText: "text-violet-700 dark:text-violet-300",
      icon: <Moon size={19} className="text-white" />,
    },
    {
      id: "home",
      label: lm("البيت والخروج"),
      shortDesc: lm("الدخول والسفر"),
      iconBg: "from-sky-400 to-blue-600",
      activeBorder: "border-sky-500 bg-sky-50/90 dark:bg-sky-950/40",
      badgeText: "text-sky-700 dark:text-sky-300",
      icon: <HomeIcon size={19} className="text-white" />,
    },
    {
      id: "mosque",
      label: lm("أذكار المسجد"),
      shortDesc: lm("الصلاة والوضوء"),
      iconBg: "from-teal-500 to-cyan-700",
      activeBorder: "border-teal-500 bg-teal-50/90 dark:bg-teal-950/40",
      badgeText: "text-teal-700 dark:text-teal-300",
      icon: <MoonStar size={19} className="text-white" />,
    },
    {
      id: "daily_life",
      label: lm("المدرسة والحياة"),
      shortDesc: lm("الفصل والامتحان"),
      iconBg: "from-rose-400 to-orange-500",
      activeBorder: "border-rose-400 bg-rose-50/90 dark:bg-rose-950/40",
      badgeText: "text-rose-700 dark:text-rose-300",
      icon: <Heart size={19} className="text-white" />,
    },
  ];

  const KID_FONT_OPTIONS: KidFontOption[] = [
    {
      id: "Baloo Bhaijaan 2",
      name: lm("خط بالو المرح"),
      tag: lm("الأفضل للأطفال"),
      stack: "'Baloo Bhaijaan 2', 'Cairo', sans-serif",
      accentGradient: "from-emerald-500 to-teal-600",
      cssUrl:
        "https://fonts.googleapis.com/css2?family=Baloo+Bhaijaan+2:wght@500;600;700;800&display=swap",
    },
    {
      id: "Marhey",
      name: lm("خط مرحي اللطيف"),
      tag: lm("عصري مبهج"),
      stack: "'Marhey', 'Cairo', sans-serif",
      accentGradient: "from-amber-500 to-orange-600",
      cssUrl:
        "https://fonts.googleapis.com/css2?family=Marhey:wght@500;600;700&display=swap",
    },
    {
      id: "Lemonada",
      name: lm("خط ليمونادة المرن"),
      tag: lm("حواف دائرية"),
      stack: "'Lemonada', 'Cairo', sans-serif",
      accentGradient: "from-pink-500 to-rose-600",
      cssUrl:
        "https://fonts.googleapis.com/css2?family=Lemonada:wght@500;600;700&display=swap",
    },
    {
      id: "Zain",
      name: lm("خط زين الهندسي"),
      tag: lm("انسيابي واضح"),
      stack: "'Zain', 'Tajawal', sans-serif",
      accentGradient: "from-sky-500 to-blue-600",
      cssUrl:
        "https://fonts.googleapis.com/css2?family=Zain:wght@400;700;800&display=swap",
    },
    {
      id: "Cairo",
      name: lm("خط القاهرة"),
      tag: lm("واضح ومنظم"),
      stack: "'Cairo', 'Tajawal', sans-serif",
      accentGradient: "from-teal-500 to-emerald-700",
    },
    {
      id: "Tajawal",
      name: lm("خط تجوال"),
      tag: lm("ناعم ومريح"),
      stack: "'Tajawal', 'Cairo', sans-serif",
      accentGradient: "from-violet-500 to-indigo-600",
    },
  ];

  const KID_COLOR_THEMES: {
    id: KidColorThemeId;
    label: string;
    swatchClass: string;
    textClass: string;
  }[] = [
    {
      id: "classic",
      label: lm("الكلاسيكي الواضح"),
      swatchClass: "bg-slate-800 dark:bg-slate-200",
      textClass: "text-slate-900 dark:text-slate-50",
    },
    {
      id: "rainbow",
      label: lm("كلمات ملونة للأطفال"),
      swatchClass:
        "bg-gradient-to-tr from-emerald-500 via-amber-500 to-rose-500",
      textClass: "text-slate-900 dark:text-slate-50",
    },
    {
      id: "emerald",
      label: lm("الأخضر الزمردي"),
      swatchClass: "bg-emerald-600",
      textClass: "text-emerald-800 dark:text-emerald-300",
    },
    {
      id: "sky",
      label: lm("الأزرق السماوي"),
      swatchClass: "bg-sky-600",
      textClass: "text-sky-800 dark:text-sky-300",
    },
    {
      id: "violet",
      label: lm("البنفسجي المبدع"),
      swatchClass: "bg-violet-600",
      textClass: "text-violet-800 dark:text-violet-300",
    },
    {
      id: "rose",
      label: lm("الوردي الدافئ"),
      swatchClass: "bg-rose-600",
      textClass: "text-rose-800 dark:text-rose-300",
    },
    {
      id: "amber",
      label: lm("الذهبي الكهرماني"),
      swatchClass: "bg-amber-600",
      textClass: "text-amber-800 dark:text-amber-300",
    },
  ];

  const RAINBOW_WORD_CLASSES = [
    "text-emerald-700 dark:text-emerald-300",
    "text-sky-700 dark:text-sky-300",
    "text-amber-700 dark:text-amber-300",
    "text-rose-700 dark:text-rose-300",
    "text-violet-700 dark:text-violet-300",
  ];

  const FONT_SIZE_OPTIONS: { id: KidFontSizeId; label: string }[] = [
    { id: "22px", label: lm("متوسط واضح") },
    { id: "26px", label: lm("كبير واضح") },
    { id: "30px", label: lm("مُكبّر للأطفال") },
  ];

  const DAILY_FIVE_PRAYERS = [
    {
      id: "fajr",
      name: lm("الفجر"),
      rakats: lm("ركعتان"),
      time: lm("فجراً"),
      gradient: "from-emerald-500 to-teal-700",
    },
    {
      id: "dhuhr",
      name: lm("الظهر"),
      rakats: lm("4 ركعات"),
      time: lm("ظهراً"),
      gradient: "from-amber-400 to-orange-600",
    },
    {
      id: "asr",
      name: lm("العصر"),
      rakats: lm("4 ركعات"),
      time: lm("عصراً"),
      gradient: "from-sky-500 to-blue-700",
    },
    {
      id: "maghrib",
      name: lm("المغرب"),
      rakats: lm("3 ركعات"),
      time: lm("مغرباً"),
      gradient: "from-rose-500 to-pink-700",
    },
    {
      id: "isha",
      name: lm("العشاء"),
      rakats: lm("4 ركعات"),
      time: lm("مساءً"),
      gradient: "from-indigo-500 to-violet-700",
    },
  ];

  const DAILY_SUNNAH_DEEDS: SunnahDeed[] = [
    {
      id: "sn_bismillah",
      title: lm("التسمية قبل الأكل والعمل"),
      rewardText: lm("بركة في كل ما أفعل"),
    },
    {
      id: "sn_smile",
      title: lm("الابتسامة اللطيفة لإخوتي وأصدقائي"),
      rewardText: lm("تَبَسُّمُكَ صَدَقَةٌ"),
    },
    {
      id: "sn_salam",
      title: lm("إلقاء السلام بصوت واضح"),
      rewardText: lm("السلام عليكم ورحمة الله"),
    },
    {
      id: "sn_right",
      title: lm("الأكل والشرب باليد اليمنى"),
      rewardText: lm("اتباع سُنة النبي ﷺ"),
    },
    {
      id: "sn_help",
      title: lm("مساعدة أمي أو أبي في عمل البيت"),
      rewardText: lm("برّ ومحبة في الأسرة"),
    },
    {
      id: "sn_room",
      title: lm("ترتيب السرير والألعاب بعد اللعب"),
      rewardText: lm("النظافة والنظام من الإيمان"),
    },
    {
      id: "sn_thanks",
      title: lm("قول «جزاك الله خيراً» لمن يساعدني"),
      rewardText: lm("شكر الناس من شكر الله"),
    },
    {
      id: "sn_charity",
      title: lm("إسعاد غيري بكلمة طيبة أو هدية بسيطة"),
      rewardText: lm("الكلمة الطيبة صدقة"),
    },
  ];

  const DAILY_WIRD_TASKS: {
    id: string;
    label: string;
    category: KidSituation;
    gradient: string;
  }[] = [
    {
      id: "wird_morning",
      label: lm("أذكار الصباح"),
      category: "morning",
      gradient: "from-amber-400 to-orange-500",
    },
    {
      id: "wird_food",
      label: lm("أذكار الطعام"),
      category: "food",
      gradient: "from-lime-500 to-emerald-600",
    },
    {
      id: "wird_clothes",
      label: lm("أذكار اللباس"),
      category: "clothes",
      gradient: "from-pink-500 to-rose-600",
    },
    {
      id: "wird_home",
      label: lm("البيت والمسجد"),
      category: "home",
      gradient: "from-sky-400 to-blue-600",
    },
    {
      id: "wird_sleep",
      label: lm("أذكار النوم"),
      category: "sleep",
      gradient: "from-violet-500 to-indigo-700",
    },
  ];

  const KID_ADHKAR: KidDhikr[] = [
    {
      id: "kd_wake",
      title: lm("دعاء الاستيقاظ من النوم"),
      situation: "morning",
      whenToSay: lm("أول ما أفتح عيني في الصباح"),
      text: "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ",
      meaningForChild: lm(
        "نشكر الله لأنه أيقظنا بصحة وعافية لنبدأ يوماً جديداً مليئاً بالطاعة واللعب المفيد."
      ),
      targetCount: 1,
      repeatLabel: lm("مرة واحدة"),
    },
    {
      id: "kd_morning_protect",
      title: lm("ذكر الحفظ في الصباح والمساء"),
      situation: "morning",
      whenToSay: lm("في الصباح قبل المدرسة وفي المساء"),
      text: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",
      meaningForChild: lm(
        "من يقول هذا الذكر 3 مرات يحفظه الله تعالى طول يومه من كل أذى."
      ),
      targetCount: 3,
      repeatLabel: lm("3 مرات"),
    },
    {
      id: "kd_raditu",
      title: lm("ذكر الرضا بالله ورسوله"),
      situation: "morning",
      whenToSay: lm("صباحاً ومساءً بقلبٍ فرح"),
      text: "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا",
      meaningForChild: lm("نعبر عن حبنا لله ولديننا الجميل ولنبينا محمد ﷺ."),
      targetCount: 3,
      repeatLabel: lm("3 مرات"),
    },
    {
      id: "kd_before_eat",
      title: lm("الذكر قبل الطعام والشراب"),
      situation: "food",
      whenToSay: lm("قبل أن أبدأ الأكل أو الشرب باليد اليمنى"),
      text: "بِسْمِ اللَّهِ",
      meaningForChild: lm(
        "لتنزل البركة في طعامنا ولا يشاركنا الشيطان فيه. وإن نسينا في البداية نقول: بِسْمِ اللَّهِ فِي أَوَّلِهِ وَآخِرِهِ."
      ),
      targetCount: 1,
      repeatLabel: lm("مرة واحدة"),
    },
    {
      id: "kd_after_eat",
      title: lm("الحمد بعد الانتهاء من الطعام"),
      situation: "food",
      whenToSay: lm("بعد أن أشبع وأنتهي من الأكل"),
      text: "الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ",
      meaningForChild: lm(
        "نشكر الله على نعمة الطعام اللذيذ، ومن يحب شكر الله يزيده الله من فضله."
      ),
      targetCount: 1,
      repeatLabel: lm("مرة واحدة"),
    },
    {
      id: "kd_host_dua",
      title: lm("الدعاء لمن قدّم لنا الطعام"),
      situation: "food",
      whenToSay: lm("عندما نتناول الطعام في بيت أحد أو يطعمنا والدي"),
      text: "اللَّهُمَّ بَارِكْ لَهُمْ فِيمَا رَزَقْتَهُمْ، وَاغْفِرْ لَهُمْ وَارْحَمْهُمْ",
      meaningForChild: lm(
        "أدب جميل أن ندعو بالبركة والمغفرة لمن أعدّ أو قدّم لنا الطعام."
      ),
      targetCount: 1,
      repeatLabel: lm("مرة واحدة"),
    },
    {
      id: "kd_clothes",
      title: lm("دعاء لبس الثوب الجديد"),
      situation: "clothes",
      whenToSay: lm("عند ارتداء ملابس نظيفة أو جديدة"),
      text: "الْحَمْدُ لِلَّهِ الَّذِي كَسَانِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ",
      meaningForChild: lm(
        "نشكر الله على نعمة الملابس الجميلة التي تسترنا وتدفئنا."
      ),
      targetCount: 1,
      repeatLabel: lm("مرة واحدة"),
    },
    {
      id: "kd_undress",
      title: lm("الذكر عند تغيير أو خلع الملابس"),
      situation: "clothes",
      whenToSay: lm("عند تبديل الملابس في الغرفة"),
      text: "بِسْمِ اللَّهِ",
      meaningForChild: lm(
        "قول «بسم الله» عند خلع الثياب يحفظ المسلم الصغير ويستره بإذن الله."
      ),
      targetCount: 1,
      repeatLabel: lm("مرة واحدة"),
    },
    {
      id: "kd_mirror",
      title: lm("دعاء النظر في المرآة"),
      situation: "clothes",
      whenToSay: lm("عندما أرتب شعري وملابسي أمام المرآة"),
      text: "اللَّهُمَّ كَمَا حَسَّنْتَ خَلْقِي فَحَسِّنْ خُلُقِي",
      meaningForChild: lm(
        "نشكر الله على صورتنا الجميلة ونسأله أن يجعل أخلاقنا أجمل وأطيب."
      ),
      targetCount: 1,
      repeatLabel: lm("مرة واحدة"),
    },
    {
      id: "kd_sleep",
      title: lm("دعاء النوم الجميل"),
      situation: "sleep",
      whenToSay: lm("على الشق الأيمن قبل أن أنام"),
      text: "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا",
      meaningForChild: lm("ننام ونحن مطمئنون في حفظ الله ورعايته."),
      targetCount: 1,
      repeatLabel: lm("قبل النوم"),
    },
    {
      id: "kd_sleep_shield",
      title: lm("قراءة السور الحافظة قبل النوم"),
      situation: "sleep",
      whenToSay: lm("أجمع كفيّ وأقرأ الإخلاص والفلق والناس ثم أمسح جسمي"),
      text: "قُلْ هُوَ اللَّهُ أَحَدٌ، وَقُلْ أَعُوذُ بِرَبِّ الْفَلَقِ، وَقُلْ أَعُوذُ بِرَبِّ النَّاسِ",
      meaningForChild: lm(
        "كان النبي ﷺ يقرأ هذه السور الثلاث كل ليلة لحفظ النفس من كل شر."
      ),
      targetCount: 3,
      repeatLabel: lm("3 مرات"),
    },
    {
      id: "kd_sleep_tasbih",
      title: lm("تسبيح ما قبل النوم (كنز القوة)"),
      situation: "sleep",
      whenToSay: lm("على الفراش قبل النوم بهدوء"),
      text: "سُبْحَانَ اللَّهِ (٣٣) · الْحَمْدُ لِلَّهِ (٣٣) · اللَّهُ أَكْبَرُ (٣٤)",
      meaningForChild: lm(
        "هذا الذكر يمنح المسلم نشاطاً وبركة في يومه التالي أكثر من أي شيء."
      ),
      targetCount: 1,
      repeatLabel: lm("مرة واحدة"),
    },
    {
      id: "kd_leave_home",
      title: lm("دعاء الخروج من البيت"),
      situation: "home",
      whenToSay: lm("عند الخروج من باب البيت"),
      text: "بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
      meaningForChild: lm("يحفظك الله ويهديك ويكفيك في طريقك حتى تعود سالماً."),
      targetCount: 1,
      repeatLabel: lm("مرة واحدة"),
    },
    {
      id: "kd_enter_home",
      title: lm("دعاء دخول البيت والسلام"),
      situation: "home",
      whenToSay: lm("عند العودة إلى البيت مع إلقاء السلام على الأهل"),
      text: "بِسْمِ اللَّهِ وَلَجْنَا، وَبِسْمِ اللَّهِ خَرَجْنَا، وَعَلَى اللَّهِ رَبِّنَا تَوَكَّلْنَا",
      meaningForChild: lm(
        "ندخل بيتنا بذكر الله ثم نسلم بابتسامة: السلام عليكم ورحمة الله وبركاته."
      ),
      targetCount: 1,
      repeatLabel: lm("مرة واحدة"),
    },
    {
      id: "kd_ride",
      title: lm("دعاء ركوب السيارة أو الحافلة"),
      situation: "home",
      whenToSay: lm("عند ركوب السيارة أو الباص"),
      text: "سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ",
      meaningForChild: lm(
        "نشكر الله الذي هيّأ لنا وسائل النقل لتوصلنا بسهولة وأمان."
      ),
      targetCount: 1,
      repeatLabel: lm("مرة واحدة"),
    },
    {
      id: "kd_enter_mosque",
      title: lm("دعاء دخول المسجد"),
      situation: "mosque",
      whenToSay: lm("عند دخول المسجد بالقدم اليمنى"),
      text: "اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ",
      meaningForChild: lm(
        "المسجد بيت الله، فندخله بهدوء واحترام ونسأل الله رحمته."
      ),
      targetCount: 1,
      repeatLabel: lm("مرة واحدة"),
    },
    {
      id: "kd_exit_mosque",
      title: lm("دعاء الخروج من المسجد"),
      situation: "mosque",
      whenToSay: lm("عند الخروج من المسجد بالقدم اليسرى"),
      text: "اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ",
      meaningForChild: lm(
        "نسأل الله أن يبارك لنا في يومنا ورزقنا وعلمنا بعد الصلاة."
      ),
      targetCount: 1,
      repeatLabel: lm("مرة واحدة"),
    },
    {
      id: "kd_after_wudu",
      title: lm("دعاء ختام الوضوء"),
      situation: "mosque",
      whenToSay: lm("فور الانتهاء من الوضوء قبل الصلاة"),
      text: "أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ",
      meaningForChild: lm(
        "من يقوله بعد وضوء صحيح تُفتح له أبواب الجنة الثمانية."
      ),
      targetCount: 1,
      repeatLabel: lm("مرة واحدة"),
    },
    {
      id: "kd_sneeze",
      title: lm("ذكر العطاس والأدب الجميل"),
      situation: "daily_life",
      whenToSay: lm("إذا عطستُ أو سمعتُ غيري يعطس"),
      text: "الْحَمْدُ لِلَّهِ — فيردّ صاحبه: يَرْحَمُكَ اللَّهُ — فيقول العاطس: يَهْدِيكُمُ اللَّهُ وَيُصْلِحُ بَالَكُمْ",
      meaningForChild: lm(
        "هذا الأدب النبوي الجميل ينشر المحبة والدعاء بالخير بين الأصدقاء والإخوة."
      ),
      targetCount: 1,
      repeatLabel: lm("عند العطاس"),
    },
    {
      id: "kd_study",
      title: lm("دعاء المذاكرة والعلم النافع"),
      situation: "daily_life",
      whenToSay: lm("قبل القراءة والمذاكرة والذهاب للمدرسة"),
      text: "اللَّهُمَّ انْفَعْنِي بِمَا عَلَّمْتَنِي، وَعَلِّمْنِي مَا يَنْفَعُنِي، وَزِدْنِي عِلْمًا",
      meaningForChild: lm(
        "نسأل الله أن يفتح عقولنا للفهم ويبارك في علمنا وذكائنا."
      ),
      targetCount: 1,
      repeatLabel: lm("مرة واحدة"),
    },
    {
      id: "kd_anger",
      title: lm("الذكر عند الشعور بالغضب"),
      situation: "daily_life",
      whenToSay: lm("عندما أغضب أو أتضايق"),
      text: "أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ",
      meaningForChild: lm(
        "البطل القوي يمسك نفسه عند الغضب، ويستعيذ بالله ليهدأ قلبه فوراً."
      ),
      targetCount: 1,
      repeatLabel: lm("عند الغضب"),
    },
    {
      id: "kd_parents",
      title: lm("دعاء جميل لوالديّ"),
      situation: "daily_life",
      whenToSay: lm("في كل وقت وبعد الصلوات"),
      text: "رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا",
      meaningForChild: lm(
        "ندعو لأبينا وأمنا بالرحمة والبركة لأنهما يتعبان في تربيتنا وإسعادنا."
      ),
      targetCount: 3,
      repeatLabel: lm("3 مرات"),
    },
    ...KID_SCHOOL_EXTRA_ADHKAR,
  ];

  const ISLAM_PILLARS = [
    {
      num: 1,
      title: lm("الشهادتان"),
      desc: lm(
        "شهادة أن لا إله إلا الله وأن محمداً رسول الله ﷺ بقلبٍ محب ومصدق."
      ),
    },
    {
      num: 2,
      title: lm("إقام الصلاة"),
      desc: lm("أداء الصلوات الخمس في أوقاتها بخشوع وطمأنينة."),
    },
    {
      num: 3,
      title: lm("إيتاء الزكاة"),
      desc: lm("مساعدة الفقراء والمحتاجين بجزء من المال تقرّباً لله."),
    },
    {
      num: 4,
      title: lm("صوم رمضان"),
      desc: lm(
        "الامتناع عن الطعام والشراب من الفجر إلى المغرب طاعةً لله وتهذيباً للنفس."
      ),
    },
    {
      num: 5,
      title: lm("حج البيت"),
      desc: lm("زيارة بيت الله الحرام في مكة المكرمة لمن استطاع إليه سبيلاً."),
    },
  ];

  const IMAN_PILLARS = [
    {
      num: 1,
      title: lm("الإيمان بالله"),
      desc: lm("نؤمن أن الله خالق كل شيء وهو المستحق للعبادة وحده."),
    },
    {
      num: 2,
      title: lm("الإيمان بالملائكة"),
      desc: lm("مخلوقات من نور يطيعون الله دائماً، مثل جبريل عليه السلام."),
    },
    {
      num: 3,
      title: lm("الإيمان بالكتب السماوية"),
      desc: lm("مثل القرآن الكريم الذي أنزله الله على نبينا محمد ﷺ."),
    },
    {
      num: 4,
      title: lm("الإيمان بالرسل"),
      desc: lm("الأنبياء الذين أرسلهم الله لهداية الناس، وخاتمهم محمد ﷺ."),
    },
    {
      num: 5,
      title: lm("الإيمان باليوم الآخر"),
      desc: lm("يوم القيامة الذي يجازي الله فيه المحسنين بالجنة."),
    },
    {
      num: 6,
      title: lm("الإيمان بالقدر"),
      desc: lm("نرضى بقضاء الله وقدره خيره وشره ونثق بحكمة الله."),
    },
  ];

  const KIDS_ALLAH_NAMES: KidAllahName[] = [
    {
      id: "an1",
      name: lm("الرَّحْمَٰنُ الرَّحِيمُ"),
      meaning: lm("كثير الرحمة بجميع خلقه، يعتني بنا ويحب الخير لنا."),
      kidAction: lm("أكون رحيماً بأهلي وأصدقائي وبالحيوانات."),
    },
    {
      id: "an2",
      name: lm("الْخَالِقُ"),
      meaning: lm("الذي أبدع خلق السماوات والأرض والشمس والقمر وأجسامنا."),
      kidAction: lm("أتفكر في جمال الطبيعة وأقول: سبحان الله الخالق."),
    },
    {
      id: "an3",
      name: lm("الرَّزَّاقُ"),
      meaning: lm("الذي يرزقنا الطعام والماء والهواء والصحة والملابس."),
      kidAction: lm("أشكر الله دائماً على نعمه ولا أسرف في الطعام."),
    },
    {
      id: "an4",
      name: lm("السَّمِيعُ الْبَصِيرُ"),
      meaning: lm("يسمع دعاءنا ولو كان همساً، ويرى أعمالنا في كل مكان."),
      kidAction: lm("أحافظ على الأمانة والصدق في السر والعلن."),
    },
    {
      id: "an5",
      name: lm("الْحَفِيظُ"),
      meaning: lm("يحفظنا ويرعانا في البيت والمدرسة والسفر والنوم."),
      kidAction: lm("أقول أذكار الصباح والمساء والنوم بثقة بالله."),
    },
    {
      id: "an6",
      name: lm("الْوَدُودُ"),
      meaning: lm("الذي يحب عباده الصالحين ويجعل المحبة في قلوب الناس."),
      kidAction: lm("أفعل الخير وأساعد غيري لينال قلبي محبة الله."),
    },
    {
      id: "an7",
      name: lm("الْعَلِيمُ"),
      meaning: lm("يعلم كل شيء في السماء والأرض وما يدور في قلوبنا."),
      kidAction: lm("أطلب من الله أن يزيدني علماً نافعاً في دراستي."),
    },
    {
      id: "an8",
      name: lm("السَّلَامُ"),
      meaning: lm("مصدر الأمان والطمأنينة والسلام الكامل في الدنيا والجنة."),
      kidAction: lm("أُلقي السلام على الناس وأبتعد عن الأذى والخصام."),
    },
  ];

  const WUDU_STEPS: WuduStep[] = [
    {
      id: "ws1",
      step: 1,
      title: lm("النية وبسم الله"),
      detail: lm("أنوي الوضوء بقلبي للصلاة وأقول: بِسْمِ اللَّهِ."),
      countHint: lm("البداية"),
    },
    {
      id: "ws2",
      step: 2,
      title: lm("غسل الكفين"),
      detail: lm("أغسل يديّ إلى الرسغين وأخلل بين الأصابع."),
      countHint: lm("3 مرات"),
    },
    {
      id: "ws3",
      step: 3,
      title: lm("المضمضة والاستنشاق"),
      detail: lm("أتمضمض وأنظف فمي، ثم أستنشق باليمنى وأستنثر باليسرى."),
      countHint: lm("3 مرات"),
    },
    {
      id: "ws4",
      step: 4,
      title: lm("غسل الوجه كاملاً"),
      detail: lm("من منبت الشعر إلى أسفل الذقن ومن الأذن إلى الأذن."),
      countHint: lm("3 مرات"),
    },
    {
      id: "ws5",
      step: 5,
      title: lm("غسل اليدين إلى المرفقين"),
      detail: lm("أبدأ باليد اليمنى كاملة إلى المرفق ثم اليسرى."),
      countHint: lm("3 مرات"),
    },
    {
      id: "ws6",
      step: 6,
      title: lm("مسح الرأس والأذنين"),
      detail: lm("أمسح رأسي بالماء من الأمام للخلف ثم أعود، وأمسح الأذنين."),
      countHint: lm("مرة واحدة"),
    },
    {
      id: "ws7",
      step: 7,
      title: lm("غسل الرجلين إلى الكعبين"),
      detail: lm("أبدأ بالرجل اليمنى ثم اليسرى مع التخليل بين الأصابع."),
      countHint: lm("3 مرات"),
    },
    {
      id: "ws8",
      step: 8,
      title: lm("دعاء ختام الوضوء"),
      detail: lm(
        "أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ."
      ),
      countHint: lm("الختام"),
    },
  ];

  const PRAYER_RAKATS = [
    {
      name: lm("الفجر"),
      rakats: lm("ركعتان"),
      type: lm("صلاة جهرية"),
      time: lm("قبل الشروق"),
      detailedTime: lm("من طلوع الفجر الصادق حتى قبل طلوع الشمس"),
      sunnah: lm("ركعتان سنة قبل الفجر (خيرٌ من الدنيا وما فيها)"),
      explanation: lm(
        "أول صلاة يبدأ بها المسلم الصغير يومه بنشاط ونور، وركعتاها جهريتان تقرأ فيهما بصوت عذب جميل. ومن صلّى الفجر فهو في حفظ الله ورعايته."
      ),
      kidTip: lm(
        "استيقظ مبكراً بابتسامة وتوضأ بالماء العذب لتنال بركة الصباح والتفوق في مدرستك."
      ),
      accent: "from-emerald-600 to-teal-800",
    },
    {
      name: lm("الظهر"),
      rakats: lm("4 ركعات"),
      type: lm("صلاة سرية"),
      time: lm("منتصف النهار"),
      detailedTime: lm("من زوال الشمس (منتصف النهار) حتى يصير ظل كل شيء مثله"),
      sunnah: lm("4 ركعات قبلها + ركعتان بعدها"),
      explanation: lm(
        "صلاة منتصف النهار تؤديها بعد استراحة اليوم، وجميع ركعاتها الأربع سرية تقرأ فيها سورة الفاتحة وسورة قصيرة بهدوء وتدبر في نفسك."
      ),
      kidTip: lm(
        "صلِّها في مصلى مدرستك أو فور عودتك للبيت لتنال أجر الصلاة في وقتها."
      ),
      accent: "from-teal-600 to-emerald-900",
    },
    {
      name: lm("العصر"),
      rakats: lm("4 ركعات"),
      type: lm("صلاة سرية"),
      time: lm("بعد الظهر"),
      detailedTime: lm("بعد خروج وقت الظهر حتى اصفرار قرص الشمس قبل الغروب"),
      sunnah: lm("4 ركعات قبلها مستحبة (رحم الله امرأً صلى قبل العصر أربعاً)"),
      explanation: lm(
        "هي الصلاة الوسطى التي حثّنا الله تعالى على المحافظة عليها، ركعاتها سرية هادئة، وتمنحك راحة الإيمان وطمأنينة النفس في فترة العصر."
      ),
      kidTip: lm(
        "رتّب جدول واجباتك ولعبك لتتوضأ وتصلي العصر فور سماع الأذان دون تأخير."
      ),
      accent: "from-amber-600 to-orange-800",
    },
    {
      name: lm("المغرب"),
      rakats: lm("3 ركعات"),
      type: lm("ركعتان جهراً + ركعة سراً"),
      time: lm("عند الغروب"),
      detailedTime: lm(
        "يبدأ من لحظة مغيب قرص الشمس حتى اختفاء الشفق الأحمر في الأفق"
      ),
      sunnah: lm("ركعتان سنة مؤكدة بعد المغرب"),
      explanation: lm(
        "تصلى عند غروب الشمس، وتتميز بأنها 3 ركعات: الركعتان الأولى والثانية جهريتان نقرأ فيهما بصوت مسموع، والركعة الثالثة سرية نقرأ فيها الفاتحة فقط."
      ),
      kidTip: lm(
        "وقت المغرب قصير ومبارك، فبادر إلى أدائها فور الأذان جماعة مع أسرتك."
      ),
      accent: "from-rose-600 to-red-900",
    },
    {
      name: lm("العشاء"),
      rakats: lm("4 ركعات"),
      type: lm("ركعتان جهراً + ركعتان سراً"),
      time: lm("في المساء"),
      detailedTime: lm("من مغيب الشفق الأحمر حتى منتصف الليل"),
      sunnah: lm("ركعتان سنة بعدها + ركعة الوتر"),
      explanation: lm(
        "الصلاة الخامسة وختام صلوات الفريضة في اليوم والليلة، نجهر بالقراءة في أول ركعتين ونسرّ في الركعتين الأخيرتين، ويُستحب ختام ليلتنا بصلاة الوتر."
      ),
      kidTip: lm(
        "صلِّ العشاء والوتر قبل نومك لتنام بطهارة وسكينة وتستيقظ نشيطاً لصلاة الفجر."
      ),
      accent: "from-emerald-800 to-slate-900",
    },
  ];

  const KID_MANNERS: KidManner[] = [
    {
      id: "km_parents",
      title: lm("بر الوالدين وطاعتهما بلطف"),
      rule: lm("أسمع كلام أمي وأبي وأتحدث معهما بصوت هادئ وأساعدهما في البيت."),
      evidence:
        "قال تعالى: ﴿وَقُل رَّبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا﴾",
      challenge: lm("تقبيل يد أو رأس الوالدين اليوم والدعاء لهما"),
    },
    {
      id: "km_truth",
      title: lm("الصدق والأمانة دائماً"),
      rule: lm(
        "المسلم الصغير لا يكذب أبداً ويحافظ على أمانات الآخرين وأشيائهم."
      ),
      evidence:
        "قال النبي ﷺ: «عَلَيْكُمْ بِالصِّدْقِ، فَإِنَّ الصِّدْقَ يَهْدِي إِلَى الْبِرِّ»",
      challenge: lm("التزام الصدق الكامل في كل كلامي اليوم"),
    },
    {
      id: "km_eating",
      title: lm("آداب الطعام النبوية"),
      rule: lm(
        "أقول بسم الله، آكل باليد اليمنى، آكل من الصحن أمامي، ولا أسرف في الطعام."
      ),
      evidence:
        "قال ﷺ لغلام: «يَا غُلَامُ، سَمِّ اللَّهَ، وَكُلْ بِيَمِينِكَ، وَكُلْ مِمَّا يَلِيكَ»",
      challenge: lm("التسمية والأكل باليمنى وشكر الله بعد الأكل"),
    },
    {
      id: "km_salam",
      title: lm("إلقاء السلام والابتسامة"),
      rule: lm(
        "أبدأ من ألقاه بقول: السلام عليكم ورحمة الله وبركاته مع ابتسامة لطيفة."
      ),
      evidence: "قال النبي ﷺ: «تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ»",
      challenge: lm("إلقاء السلام بابتسامة على 3 أشخاص اليوم"),
    },
    {
      id: "km_clean",
      title: lm("النظافة والطهارة والمظهر الجميل"),
      rule: lm(
        "أغسل يديّ، أنظف أسناني، أرتب غرفتي وألعابي، وأحافظ على نظافة مكاني."
      ),
      evidence: "قال النبي ﷺ: «الطُّهُورُ شَطْرُ الْإِيمَانِ»",
      challenge: lm("ترتيب سريري ومكتبي بنفسي اليوم"),
    },
    {
      id: "km_permission",
      title: lm("الاستئذان قبل الدخول"),
      rule: lm(
        "أطرق الباب بهدوء وأستأذن قبل دخول غرفة والديّ أو استخدام أشياء غيري."
      ),
      evidence: "أدب قرآني ونبوي يحفظ خصوصية الآخرين ويزيد المحبة.",
      challenge: lm("طرق الباب بلطف قبل الدخول في كل مرة اليوم"),
    },
    {
      id: "km_mercy",
      title: lm("الرحمة بالحيوان والنبات"),
      rule: lm(
        "أرفق بالحيوانات والطيور ولا أؤذيها، وأحافظ على الأشجار والحدائق."
      ),
      evidence: "«فِي كُلِّ كَبِدٍ رَطْبَةٍ أَجْرٌ» — رواه البخاري ومسلم",
      challenge: lm("سقي نبتة أو وضع ماء لطائر"),
    },
    {
      id: "km_kind_words",
      title: lm("الكلمة الطيبة واحترام الجميع"),
      rule: lm(
        "أختار ألفاظاً مهذبة، أحترم الكبير وأرحم الصغير ولا أسخر من أحد."
      ),
      evidence: "قال النبي ﷺ: «وَالْكَلِمَةُ الطَّيِّبَةُ صَدَقَةٌ»",
      challenge: lm("قول كلمة شكر لطيفة لكل من يقدم لي خدمة اليوم"),
    },
  ];

  const KID_STORIES: KidStory[] = [
    {
      id: "st_yonus",
      title: lm("نبي الله يونس عليه السلام ودعاء الكرب"),
      subtitle: lm("كيف أنجى الله نبيه بالتسبيح في أعماق البحر"),
      ageHint: lm("قصة قرآنية مُلهمة"),
      paragraphs: [
        lm(
          "أرسل الله نبيه يونس عليه السلام ليدعو قومه إلى عبادة الله وحده، وبعد أن ركب سفينة في البحر هاجت الأمواج، فابتلعه حوت عظيم بأمر الله ولم يؤذه."
        ),
        lm(
          "في بطن الحوت المظلم وتحت أمواج البحر، لم ييأس نبي الله يونس، بل أكثر من ذكر الله وتسبيحه بصدق وخضوع: «لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ»."
        ),
        lm(
          "سمع الله دعاءه الصادق، فأمر الحوت أن يخرجه سالماً إلى الشاطئ، وأنبت الله عليه شجرة يقطين لطيفة تظلله وتغذيه حتى عاد قوياً."
        ),
      ],
      lesson: lm(
        "الذكر والتسبيح يفتحان أبواب الفرج مهما كانت المشكلة صعبة، والله يسمع دعاء الصادقين دائماً."
      ),
      storyDua:
        "لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ",
      accentGradient: "from-sky-500 to-teal-700",
    },
    {
      id: "st_sulaiman",
      title: lm("سليمان عليه السلام والنملة الذكية"),
      subtitle: lm("الرحمة بالمخلوقات الصغيرة وشكر نعم الله"),
      ageHint: lm("حكمة وتواضع"),
      paragraphs: [
        lm(
          "آتى الله نبيه سليمان عليه السلام مُلكاً عظيماً وعلّمه لغة الطير والحيوان. وبينما كان يسير مع جيشه في وادي النمل، سمِع نملة تنادي أخواتها ليحتمين داخل مساكنهن."
        ),
        lm(
          "تبسم نبي الله سليمان ضاحكاً من حرص النملة على قومها، وأوقف مسيرة الجيش برفق حتى تدخل النملات بسلام دون أن يتأذى أحد منها."
        ),
        lm(
          "ثم رفع يديه شاكراً لله على نعمه العظيمة، ودعا الله أن يوفقه لشكر نعمته والعمل الصالح الذي يرضيه."
        ),
      ],
      lesson: lm(
        "القائد الحقيقي يرحم الضعفاء والمخلوقات الصغيرة، ويشكر الله دائماً على مواهبه وقدراته."
      ),
      storyDua:
        "رَبِّ أَوْزِعْنِي أَنْ أَشْكُرَ نِعْمَتَكَ الَّتِي أَنْعَمْتَ عَلَيَّ وَعَلَى وَالِدَيَّ",
      accentGradient: "from-emerald-500 to-teal-700",
    },
    {
      id: "st_honesty",
      title: lm("الصادق الأمين نبينا محمد ﷺ"),
      subtitle: lm("كيف أحب الناس نبينا منذ شبابه بأمانته"),
      ageHint: lm("من السيرة النبوية"),
      paragraphs: [
        lm(
          "منذ صغر نبينا محمد ﷺ وشبابه في مكة المكرمة، اشتهر بين جميع الناس بصدقه العظيم وحفظه للأمانات، حتى لقّبوه «الصادق الأمين»."
        ),
        lm(
          "كان أهل مكة إذا سافروا أو خافوا على أموالهم وأشيائهم الثمينة، يتركونها أمانة عند محمد ﷺ لأنهم يثقون بأنه يحفظها ولا يخون أبداً."
        ),
        lm(
          "وعندما أراد أهل مكة وضع الحجر الأسود في مكانه بالكعبة بعد بنائها، اتفقوا على حكمه العادل، فبسط رداءه الشريف وشارك رؤساء القبائل في رفعه بروح المحبة."
        ),
      ],
      lesson: lm(
        "الصدق والأمانة وحسن التصرف تجعل المسلم محبوباً وموثوقاً عند الله وعند جميع الناس."
      ),
      storyDua:
        "اللَّهُمَّ اهْدِنِي لِأَحْسَنِ الْأَخْلَاقِ لَا يَهْدِي لِأَحْسَنِهَا إِلَّا أَنْتَ",
      accentGradient: "from-amber-500 to-orange-700",
    },
    {
      id: "st_ghulam",
      title: lm("وصية النبي ﷺ الذهبية للغلام"),
      subtitle: lm("قصة عمر بن أبي سلمة وتعلّم آداب المائدة"),
      ageHint: lm("أدب نبوي للأطفال"),
      paragraphs: [
        lm(
          "كان الصحابي الصغير عمر بن أبي سلمة رضي الله عنه يأكل مع النبي ﷺ في صحن واحد، وكانت يده تطيش في أرجاء الصحن يميناً وشمالاً."
        ),
        lm(
          "لم يغضب النبي ﷺ منه ولم يعنفه، بل ابتسم له وعلمه بلطف وحكمة قائلاً ثلاث كلمات ذهبية سهلة الحفظ والتطبيق."
        ),
        lm(
          "قال له ﷺ: «يا غُلامُ، سَمِّ اللَّهَ، وكُلْ بِيَمِينِكَ، وكُلْ مِمَّا يَلِيكَ»، فالتزم عمر بهذه الوصية الجميلة طوال حياته."
        ),
      ],
      lesson: lm(
        "النصيحة اللطيفة تُغيّر السلوك إلى الأفضل، وآداب الطعام الثلاثة سهلة ومباركة في كل وجبة."
      ),
      storyDua:
        "بِسْمِ اللَّهِ، وَالْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا",
      accentGradient: "from-lime-500 to-emerald-700",
    },
    {
      id: "st_elephant",
      title: lm("أصحاب الفيل وحماية بيت الله"),
      subtitle: lm("كيف حفظ الله الكعبة المشرفة بقدرته العظيمة"),
      ageHint: lm("من سور القرآن"),
      paragraphs: [
        lm(
          "في العام الذي وُلد فيه نبينا محمد ﷺ، جهّز ملك ظالم اسمه أبرهة جيشاً كبيراً معه الفيلة ليهدم الكعبة المشرفة ويمنع الناس من زيارتها."
        ),
        lm(
          "تقدّم أهل مكة يدعون الله رب الكعبة أن يحمي بيته الحرام، لأنهم يثقون أن للبيت رباً يحميه ولا يغلب أمره أحد."
        ),
        lm(
          "أرسل الله طيوراً أبابيل تحمل حجارة صغيرة أبطلت مكر أبرهة وجيشه، وبقيت الكعبة آمنة مكرمة إلى اليوم."
        ),
      ],
      lesson: lm(
        "الله يحفظ بيته الحرام ويحمي المظلومين، والتوكل على الله يمنح القلب شجاعة وطمأنينة."
      ),
      storyDua: "حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ",
      accentGradient: "from-violet-500 to-indigo-700",
    },
    {
      id: "st_nuh",
      title: lm("سفينة نوح عليه السلام والصبر الجميل"),
      subtitle: lm("درس في المثابرة والعمل بإتقان وثقة بالله"),
      ageHint: lm("الصبر والإتقان"),
      paragraphs: [
        lm(
          "دعا نبي الله نوح عليه السلام قومه إلى عبادة الله سنوات طويلة بصبر ولطف، ثم أمره الله أن يصنع سفينة كبيرة متقنة لتنجي المؤمنين عند الطوفان."
        ),
        lm(
          "اجتهد نبي الله نوح في بناء السفينة يوماً بعد يوم بجد وإتقان، ولم يلتفت إلى الساخرين لأنه كان يعمل بطاعة الله."
        ),
        lm(
          "وعندما جاء الطوفان، ركب نوح والمؤمنون وأزواج الحيوانات في السفينة قائلين «بسم الله مجراها ومرساها»، فنجاهم الله جميعاً."
        ),
      ],
      lesson: lm(
        "المسلم الصغير يجتهد في عمله ودروسه بإتقان وصبر، ويبدأ كل مهمة بقول «بسم الله»."
      ),
      storyDua:
        "بِسْمِ اللَّهِ مَجْرَاهَا وَمُرْسَاهَا ۚ إِنَّ رَبِّي لَغَفُورٌ رَحِيمٌ",
      accentGradient: "from-rose-500 to-red-700",
    },
    KID_SCHOOL_EXTRA_STORY,
  ];

  const KID_QUIZ: QuizQuestion[] = [
    {
      id: "kq1",
      question: lm("ماذا نقول قبل أن نبدأ تناول الطعام؟"),
      options: [
        lm("الحمد لله"),
        lm("بِسْمِ اللَّهِ"),
        lm("غفرانك"),
        lm("سبحان الله"),
      ],
      correctIndex: 1,
      explanation: lm(
        "نقول «بِسْمِ اللَّهِ» ونأكل باليد اليمنى لتنزل البركة في الطعام."
      ),
    },
    {
      id: "kq2",
      question: lm("بأي يدٍ يجب أن نأكل ونشرب حسب وصية النبي ﷺ؟"),
      options: [
        lm("باليد اليسرى"),
        lm("باليد اليمنى"),
        lm("بأي يد لا فرق"),
        lm("بكلتا اليدين معاً"),
      ],
      correctIndex: 1,
      explanation: lm(
        "أوصى النبي ﷺ الغلام قائلاً: «سَمِّ اللَّهَ، وَكُلْ بِيَمِينِكَ، وَكُلْ مِمَّا يَلِيكَ»."
      ),
    },
    {
      id: "kq3",
      question: lm("كم عدد ركعات صلاة المغرب؟"),
      options: [lm("ركعتان"), lm("3 ركعات"), lm("4 ركعات"), lm("5 ركعات")],
      correctIndex: 1,
      explanation: lm(
        "صلاة المغرب 3 ركعات، وصلاة الفجر ركعتان، والظهر والعصر والعشاء 4 ركعات."
      ),
    },
    {
      id: "kq4",
      question: lm("ماذا نقول عند الاستيقاظ من النوم في الصباح؟"),
      options: [
        lm("اللهم افتح لي أبواب فضلك"),
        lm("الحمد لله الذي أحيانا بعد ما أماتنا وإليه النشور"),
        lm("أعوذ بالله من الشيطان الرجيم"),
        lm("يرحمك الله"),
      ],
      correctIndex: 1,
      explanation: lm(
        "نشكر الله فور استيقاظنا بقول: «الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ»."
      ),
    },
    {
      id: "kq5",
      question: lm("بأي قدم ندخل المسجد وماذا نقول؟"),
      options: [
        lm("بالقدم اليسرى ونقول: اللهم إني أسألك من فضلك"),
        lm("بالقدم اليمنى ونقول: اللهم افتح لي أبواب رحمتك"),
        lm("بالقدم اليمنى ونقول: باسمك اللهم أموت وأحيا"),
        lm("ندخل بسرعة دون قول شيء"),
      ],
      correctIndex: 1,
      explanation: lm(
        "ندخل المسجد بالرجل اليمنى ونقول: «اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ»."
      ),
    },
    {
      id: "kq6",
      question: lm("إذا عطس المسلم وقال «الحمد لله»، ماذا يردّ عليه صديقه؟"),
      options: [
        lm("غفرانك"),
        lm("يَرْحَمُكَ اللَّهُ"),
        lm("بسم الله"),
        lm("جزاك الله خيراً"),
      ],
      correctIndex: 1,
      explanation: lm(
        "من آداب العطاس أن يردّ السامع «يَرْحَمُكَ اللَّهُ»، ويرد العاطس «يَهْدِيكُمُ اللَّهُ وَيُصْلِحُ بَالَكُمْ»."
      ),
    },
    {
      id: "kq7",
      question: lm("ما هي أول خطوة في الوضوء؟"),
      options: [
        lm("غسل الوجه"),
        lm("مسح الرأس"),
        lm("النية وبسم الله"),
        lm("غسل الرجلين"),
      ],
      correctIndex: 2,
      explanation: lm(
        "نبدأ الوضوء بالنية في القلب وقول «بِسْمِ اللَّهِ»، ثم نغسل الكفين ثلاث مرات."
      ),
    },
    {
      id: "kq8",
      question: lm("ما اسم الركن الأول من أركان الإسلام الخمسة؟"),
      options: [
        lm("صوم رمضان"),
        lm("الشهادتان"),
        lm("إيتاء الزكاة"),
        lm("الحج"),
      ],
      correctIndex: 1,
      explanation: lm(
        "أول أركان الإسلام هو الشهادتان: شهادة أن لا إله إلا الله وأن محمداً رسول الله."
      ),
    },
    {
      id: "kq9",
      question: lm("ماذا نفعل عندما نشعر بالغضب؟"),
      options: [
        lm("نصرخ بصوت عالٍ"),
        lm("نستعيذ بالله من الشيطان الرجيم ونهدأ"),
        lm("نرمي الألعاب"),
        lm("نغضب أكثر"),
      ],
      correctIndex: 1,
      explanation: lm(
        "نقول «أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ» ونهدأ، فالقوي هو من يملك نفسه عند الغضب."
      ),
    },
    {
      id: "kq10",
      question: lm("ماذا نقول عند لبس الثوب الجديد؟"),
      options: [
        lm("الحمد لله الذي كساني هذا ورزقنيه من غير حول مني ولا قوة"),
        lm("باسمك اللهم أموت وأحيا"),
        lm("الحمد لله الذي أطعمنا وسقانا"),
        lm("اللهم افتح لي أبواب رحمتك"),
      ],
      correctIndex: 0,
      explanation: lm(
        "نشكر الله على نعمة الملابس الجديدة بقول: «الْحَمْدُ لِلَّهِ الَّذِي كَسَانِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ»."
      ),
    },
    {
      id: "kq11",
      question: lm("ماذا قال نبي الله يونس عليه السلام في بطن الحوت؟"),
      options: [
        lm("لا إله إلا أنت سبحانك إني كنت من الظالمين"),
        lm("رب اشرح لي صدري"),
        lm("اللهم ارزقني علماً نافعاً"),
        lm("الحمد لله على كل حال"),
      ],
      correctIndex: 0,
      explanation: lm(
        "دعا يونس عليه السلام بالتسبيح: «لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ» فنجّاه الله."
      ),
    },
    {
      id: "kq12",
      question: lm(
        "أي من أسماء الله الحسنى يعلّمنا أن الله يرعانا ويحمينا دائماً؟"
      ),
      options: [
        lm("الْحَفِيظُ"),
        lm("الْمُتَكَبِّرُ"),
        lm("الْقَابِضُ"),
        lm("الْمُمِيتُ"),
      ],
      correctIndex: 0,
      explanation: lm(
        "الله الحفيظ يحفظ عباده الصالحين ويرعاهم في كل وقت ومكان."
      ),
    },
    ...KID_SCHOOL_EXTRA_QUIZ,
  ];

  function getCategoryMeta(id: KidSituation): KidCategoryMeta {
    return KID_CATEGORIES.find((c) => c.id === id) || KID_CATEGORIES[0];
  }

  return {
    KID_AVATARS,
    KID_TASBIH_PHRASES,
    DEFAULT_PROGRESS,
    DEFAULT_SETTINGS,
    getTodayDateKey,
    KID_CATEGORIES,
    KID_FONT_OPTIONS,
    KID_COLOR_THEMES,
    RAINBOW_WORD_CLASSES,
    FONT_SIZE_OPTIONS,
    DAILY_FIVE_PRAYERS,
    DAILY_SUNNAH_DEEDS,
    DAILY_WIRD_TASKS,
    KID_ADHKAR,
    ISLAM_PILLARS,
    IMAN_PILLARS,
    KIDS_ALLAH_NAMES,
    WUDU_STEPS,
    PRAYER_RAKATS,
    KID_MANNERS,
    KID_STORIES,
    KID_QUIZ,
    getCategoryMeta,
    KID_SHORT_SURAHS,
    SALAH_STEPS,
    PROPHET_SEERAH_CARDS,
    KID_SCHOOL_EXTRA_ADHKAR,
    KID_SCHOOL_EXTRA_STORY,
    KID_SCHOOL_EXTRA_QUIZ,
    THREE_FUNDAMENTALS_KIDS,
    KID_AQEEDAH_LESSONS,
    RELIGION_LEVELS,
  };
}

function getHeroRank(stars: number): { title: string; gradeLabel: string } {
  if (stars >= 650)
    return {
      title: lm("سفير مدرسة المسلم الصغير"),
      gradeLabel: lm("الصف الخامس · متفوق"),
    };
  if (stars >= 400)
    return {
      title: lm("نجم القرآن والصلوات"),
      gradeLabel: lm("الصف الرابع · متميز"),
    };
  if (stars >= 240)
    return {
      title: lm("طالب العلم النجيب"),
      gradeLabel: lm("الصف الثالث · مجتهد"),
    };
  if (stars >= 100)
    return {
      title: lm("نجم الأذكار الذكي"),
      gradeLabel: lm("الصف الثاني · نشيط"),
    };
  return {
    title: lm("برعم الإيمان والمدرسة"),
    gradeLabel: lm("الصف الأول · مبتدئ"),
  };
}

function getGardenStage(count: number): { label: string; desc: string } {
  if (count >= 7)
    return {
      label: lm("حديقة السُّنن المزهرة"),
      desc: lm("أزهرت شجرتك بالسنن النبوية الجميلة اليوم"),
    };
  if (count >= 5)
    return {
      label: lm("شجرة مورقة قوية"),
      desc: lm("استمر! اقتربت حديقتك من التفتح الكامل"),
    };
  if (count >= 2)
    return {
      label: lm("غرسة تنمو بالخير"),
      desc: lm("كل سُنة تطبقها تسقي نبتتك وتزيدها نوراً"),
    };
  return {
    label: lm("بذرة الأجر الطيبة"),
    desc: lm("ابدأ بأول سُنة لتكبر شجرتك في حديقة الحسنات"),
  };
}

function showToast(
  message: string,
  type: "success" | "info" | "error" = "success"
) {
  window.dispatchEvent(
    new CustomEvent("show-toast", { detail: { message, type } })
  );
}

let kidChimeCtx: AudioContext | null = null;

function playEncouragingChime(kind: "task" | "complete") {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    if (!kidChimeCtx) {
      kidChimeCtx = new AudioCtx();
    }
    if (kidChimeCtx.state === "suspended") {
      kidChimeCtx.resume().catch(() => {});
    }

    const now = kidChimeCtx.currentTime;
    const notes =
      kind === "complete" ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 880.0];
    notes.forEach((freq, idx) => {
      if (!kidChimeCtx) return;
      const osc = kidChimeCtx.createOscillator();
      const gain = kidChimeCtx.createGain();
      const startAt = now + idx * 0.085;
      const duration =
        kind === "complete" && idx === notes.length - 1 ? 0.36 : 0.16;

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startAt);

      gain.gain.setValueAtTime(0.001, startAt);
      gain.gain.linearRampToValueAtTime(0.11, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);

      osc.connect(gain);
      gain.connect(kidChimeCtx.destination);
      osc.start(startAt);
      osc.stop(startAt + duration + 0.02);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    });
  } catch {
    // Ignore audio context restriction errors gracefully
  }
}

function injectGoogleFont(font: KidFontOption) {
  if (typeof document === "undefined" || !font.cssUrl) return;
  const linkId = `kid-font-${font.id.replace(/\s+/g, "-").toLowerCase()}`;
  if (document.getElementById(linkId)) return;
  const link = document.createElement("link");
  link.id = linkId;
  link.rel = "stylesheet";
  link.href = font.cssUrl;
  document.head.appendChild(link);
}

export const LittleMuslim: React.FC = () => {
  useAppStability({
    componentName: "LittleMuslim",
    autoRecycleOnUnmount: true,
  });

  const { settings } = useAppContext();
  const { t, currentLang, isRtl } = useTranslation(settings.appLanguage);
  const {
    KID_AVATARS,
    KID_TASBIH_PHRASES,
    DEFAULT_PROGRESS,
    DEFAULT_SETTINGS,
    getTodayDateKey,
    KID_CATEGORIES,
    KID_FONT_OPTIONS,
    KID_COLOR_THEMES,
    RAINBOW_WORD_CLASSES,
    FONT_SIZE_OPTIONS,
    DAILY_FIVE_PRAYERS,
    DAILY_SUNNAH_DEEDS,
    DAILY_WIRD_TASKS,
    KID_ADHKAR,
    ISLAM_PILLARS,
    IMAN_PILLARS,
    KIDS_ALLAH_NAMES,
    WUDU_STEPS,
    PRAYER_RAKATS,
    KID_MANNERS,
    KID_STORIES,
    KID_QUIZ,
    getCategoryMeta,
    KID_SHORT_SURAHS,
    SALAH_STEPS,
    PROPHET_SEERAH_CARDS,
    KID_SCHOOL_EXTRA_ADHKAR,
    KID_SCHOOL_EXTRA_STORY,
    KID_SCHOOL_EXTRA_QUIZ,
    THREE_FUNDAMENTALS_KIDS,
    KID_AQEEDAH_LESSONS,
    RELIGION_LEVELS,
  } = useMemo(getLittleMuslimContent, [currentLang, t]);
  const transientTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const transient = (key: string, callback: () => void, delay: number) => {
    clearTimeout(transientTimers.current.get(key));
    const timer = setTimeout(() => { transientTimers.current.delete(key); callback(); }, delay);
    transientTimers.current.set(key, timer);
  };
  useEffect(() => () => {
    transientTimers.current.forEach(clearTimeout);
    transientTimers.current.clear();
    kidChimeCtx?.close().catch(() => {});
    kidChimeCtx = null;
  }, []);
  const [todayKey, setTodayKey] = useState(getTodayDateKey);
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const refreshDay = () => {
      clearInterval(timer);
      if (document.hidden) return;
      setTodayKey(getTodayDateKey());
      timer = setInterval(() => setTodayKey(getTodayDateKey()), 30000);
    };
    refreshDay();
    document.addEventListener("visibilitychange", refreshDay);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshDay);
    };
  }, []);

  const [progress, setProgress] = useState<LittleMuslimProgress>(
    readLittleMuslimProgress
  );

  const [kidSettings, setKidSettings] = useState<LittleMuslimSettings>(() => {
    const raw = safeLocalStorageGetItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        const legacySizeMap: Record<string, KidFontSizeId> = {
          "20px": "22px",
          "24px": "26px",
          "28px": "30px",
          "22px": "22px",
          "26px": "26px",
          "30px": "30px",
        };
        return {
          fontId: KID_FONT_OPTIONS.some((font) => font.id === parsed.fontId)
            ? parsed.fontId
            : DEFAULT_SETTINGS.fontId,
          fontSize:
            legacySizeMap[String(parsed.fontSize)] || DEFAULT_SETTINGS.fontSize,
          colorTheme: KID_COLOR_THEMES.some(
            (theme) => theme.id === parsed.colorTheme
          )
            ? parsed.colorTheme
            : DEFAULT_SETTINGS.colorTheme,
          showMeanings:
            typeof parsed.showMeanings === "boolean"
              ? parsed.showMeanings
              : DEFAULT_SETTINGS.showMeanings,
          celebrationSounds:
            typeof parsed.celebrationSounds === "boolean"
              ? parsed.celebrationSounds
              : DEFAULT_SETTINGS.celebrationSounds,
        };
      } catch {
        return DEFAULT_SETTINGS;
      }
    }
    return DEFAULT_SETTINGS;
  });

  useDeferredJsonStorage(PROGRESS_STORAGE_KEY, progress);

  useEffect(() => {
    safeLocalStorageSetItem(SETTINGS_STORAGE_KEY, JSON.stringify(kidSettings));
    const activeOpt = KID_FONT_OPTIONS.find((f) => f.id === kidSettings.fontId);
    if (activeOpt) injectGoogleFont(activeOpt);
  }, [kidSettings]);

  const [activeTab, setActiveTab] = useState<MainTab>("school");
  const [selectedSituation, setSelectedSituation] =
    useState<KidSituation>("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [flashcardMode, setFlashcardMode] = useState(false);
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [pulsingId, setPulsingId] = useState<string | null>(null);
  const [burstTaskId, setBurstTaskId] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [confirmResetProgress, setConfirmResetProgress] = useState(false);
  const [activeStoryId, setActiveStoryId] = useState<string>(KID_STORIES[0].id);
  const [activeSurahId, setActiveSurahId] = useState<string>(
    KID_SHORT_SURAHS[0].id
  );
  const [surahMiniAnswer, setSurahMiniAnswer] = useState<
    Record<string, number | null>
  >({});
  const [activeTasbihId, setActiveTasbihId] = useState<string>(
    KID_TASBIH_PHRASES[0].id
  );
  const [tasbihRoundCount, setTasbihRoundCount] = useState<number>(0);
  const [selectedPrayerIndex, setSelectedPrayerIndex] = useState(0);
  const [activeFundamentalId, setActiveFundamentalId] = useState<string>(
    THREE_FUNDAMENTALS_KIDS[0].id
  );
  const [fundamentalCheckAnswers, setFundamentalCheckAnswers] = useState<
    Record<string, number | null>
  >({});

  const selectedPrayer = useMemo(() => {
    return (
      PRAYER_RAKATS[selectedPrayerIndex] ||
      PRAYER_RAKATS[0]
    );
  }, [selectedPrayerIndex, currentLang, t]);

  // Quiz state
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [sessionScore, setSessionScore] = useState(0);
  const [quizCompleted, setQuizCompleted] = useState(false);

  // Preload all kid fonts when settings modal opens
  useEffect(() => {
    if (isSettingsOpen) {
      KID_FONT_OPTIONS.forEach(injectGoogleFont);
    }
  }, [isSettingsOpen]);

  const activeFontStack = useMemo(() => {
    return (
      KID_FONT_OPTIONS.find((f) => f.id === kidSettings.fontId)?.stack ||
      "'Cairo', 'Tajawal', sans-serif"
    );
  }, [kidSettings.fontId]);

  const activeColorMeta = useMemo(() => {
    return (
      KID_COLOR_THEMES.find((c) => c.id === kidSettings.colorTheme) ||
      KID_COLOR_THEMES[0]
    );
  }, [kidSettings.colorTheme, currentLang, t]);

  const todayPrayers = progress.prayersByDate[todayKey] || [];
  const todaySunnahs = progress.sunnahsByDate[todayKey] || [];
  const todayWirdTasks = progress.dailyWirdByDate[todayKey] || [];

  const goldenPrayerDaysCount = useMemo(() => {
    return Object.values(progress.prayersByDate).filter(
      (arr) => Array.isArray(arr) && arr.length >= 5
    ).length;
  }, [progress.prayersByDate]);

  const completedWirdDaysCount = useMemo(() => {
    return Object.values(progress.dailyWirdByDate).filter(
      (arr) => Array.isArray(arr) && arr.length >= DAILY_WIRD_TASKS.length
    ).length;
  }, [progress.dailyWirdByDate]);

  const totalPrayerLogsCount = useMemo(() => {
    return Object.values(progress.prayersByDate).reduce(
      (acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0),
      0
    );
  }, [progress.prayersByDate]);

  const totalSunnahLogsCount = useMemo(() => {
    return Object.values(progress.sunnahsByDate).reduce(
      (acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0),
      0
    );
  }, [progress.sunnahsByDate]);

  const totalWirdLogsCount = useMemo(() => {
    return Object.values(progress.dailyWirdByDate).reduce(
      (acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0),
      0
    );
  }, [progress.dailyWirdByDate]);

  const totalStars = useMemo(() => littleMuslimStars(progress), [progress]);

  const activeDaysCount = useMemo(() => {
    const keys = new Set<string>([
      ...Object.keys(progress.prayersByDate),
      ...Object.keys(progress.sunnahsByDate),
      ...Object.keys(progress.dailyWirdByDate),
      ...progress.dailyChallengeDates,
    ]);
    return keys.size;
  }, [progress]);

  const heroRank = useMemo(
    () => getHeroRank(totalStars),
    [totalStars, currentLang, t]
  );
  const gardenStage = useMemo(
    () => getGardenStage(todaySunnahs.length),
    [todaySunnahs.length, currentLang, t]
  );

  const badges = useMemo(() => {
    return [
      {
        id: "b_quran",
        title: lm("حافظ قصار السور"),
        criteria: lm("احفظ 3 سور من جزء عمّ"),
        unlocked: progress.memorizedSurahIds.length >= 3,
        accent: "from-blue-600 to-indigo-800",
      },
      {
        id: "b_dhikr",
        title: lm("حافظ الأذكار"),
        criteria: lm("احفظ 5 أذكار يومية"),
        unlocked: progress.masteredDhikrIds.length >= 5,
        accent: "from-emerald-500 to-teal-700",
      },
      {
        id: "b_wird",
        title: lm("بطل الورد اليومي"),
        criteria: lm("أكمل شريط مهام الأذكار اليومي"),
        unlocked: completedWirdDaysCount >= 1,
        accent: "from-amber-400 to-emerald-600",
      },
      {
        id: "b_salah_steps",
        title: lm("متقن صفة الصلاة"),
        criteria: lm("راجع خطوات الصلاة الـ 10 كاملة"),
        unlocked: progress.checkedSalahStepIds.length >= SALAH_STEPS.length,
        accent: "from-cyan-600 to-blue-800",
      },
      {
        id: "b_salah",
        title: lm("اليوم الذهبي للصلاة"),
        criteria: lm("أتمّ الصلوات الخمس في يوم واحد"),
        unlocked: goldenPrayerDaysCount >= 1,
        accent: "from-amber-400 to-orange-600",
      },
      {
        id: "b_wudu",
        title: lm("متقن الوضوء"),
        criteria: lm("راجع جميع خطوات الوضوء الـ 8"),
        unlocked: progress.checkedWuduStepIds.length >= WUDU_STEPS.length,
        accent: "from-sky-500 to-blue-700",
      },
      {
        id: "b_aqeedah",
        title: lm("حافظ الأصول الثلاثة"),
        criteria: lm("أكمل تعلّم الأصول الثلاثة في باب العقيدة"),
        unlocked: THREE_FUNDAMENTALS_KIDS.every((item) =>
          progress.learnedAqeedahIds.includes(item.id)
        ),
        accent: "from-violet-600 to-indigo-800",
      },
      {
        id: "b_seerah",
        title: lm("محب سيرة النبي ﷺ"),
        criteria: lm("تعلّم 4 بطاقات من السيرة النبوية"),
        unlocked: progress.learnedSeerahIds.length >= 4,
        accent: "from-indigo-600 to-violet-800",
      },
      {
        id: "b_garden",
        title: lm("بستاني السُّنن"),
        criteria: lm("طبّق 5 سُنن في يوم واحد"),
        unlocked: todaySunnahs.length >= 5,
        accent: "from-lime-500 to-emerald-600",
      },
      {
        id: "b_stories",
        title: lm("قارئ القصص والعِبر"),
        criteria: lm("اقرأ 3 قصص من السيرة والأنبياء"),
        unlocked: progress.completedStoryIds.length >= 3,
        accent: "from-violet-500 to-indigo-700",
      },
      {
        id: "b_names",
        title: lm("عارف أسماء الله"),
        criteria: lm("تعلّم 4 من أسماء الله الحسنى"),
        unlocked: progress.learnedNameIds.length >= 4,
        accent: "from-rose-500 to-pink-700",
      },
      {
        id: "b_games",
        title: lm("بطل الأنشطة الذكية"),
        criteria: lm("أنهِ جولة في الأنشطة والتحديات التفاعلية"),
        unlocked: progress.completedGameRounds >= 1,
        accent: "from-emerald-600 to-amber-500",
      },
    ];
  }, [
    progress,
    goldenPrayerDaysCount,
    completedWirdDaysCount,
    todaySunnahs.length,
    currentLang,
    t,
  ]);

  const filteredDhikr = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return KID_ADHKAR.filter((item) => {
      if (onlyFavorites && !progress.favoriteDhikrIds.includes(item.id))
        return false;
      if (selectedSituation !== "all" && item.situation !== selectedSituation)
        return false;
      if (q) {
        const hay =
          `${item.title} ${item.text} ${item.whenToSay} ${item.meaningForChild}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    selectedSituation,
    searchQuery,
    onlyFavorites,
    progress.favoriteDhikrIds,
    currentLang,
    t,
  ]);

  const safeFlashIndex =
    filteredDhikr.length > 0
      ? Math.min(flashcardIndex, filteredDhikr.length - 1)
      : 0;
  const activeFlashcard = filteredDhikr[safeFlashIndex] || null;
  const activeStory =
    KID_STORIES.find((s) => s.id === activeStoryId) || KID_STORIES[0];

  const handleDhikrTap = (item: KidDhikr) => {
    const current = progress.dhikrCounts[item.id] || 0;
    if (current >= item.targetCount) return;

    setPulsingId(item.id);
    transient("pulse",
      () => setPulsingId((prev) => (prev === item.id ? null : prev)),
      240
    );

    const nextCount = current + 1;
    const justCompleted = nextCount >= item.targetCount;
    const wasEverMastered = progress.masteredDhikrIds.includes(item.id);

    if (settings.hapticTasbihEnabled !== false) {
      triggerHaptic(justCompleted ? "success" : "light");
    }

    setProgress((prev) => ({
      ...prev,
      dhikrCounts: {
        ...prev.dhikrCounts,
        [item.id]: Math.min(
          item.targetCount,
          (prev.dhikrCounts[item.id] || 0) + 1
        ),
      },
      masteredDhikrIds:
        (prev.dhikrCounts[item.id] || 0) + 1 >= item.targetCount &&
        !prev.masteredDhikrIds.includes(item.id)
          ? [...prev.masteredDhikrIds, item.id]
          : prev.masteredDhikrIds,
    }));

    if (justCompleted) {
      showToast(
        wasEverMastered
          ? lm("ما شاء الله! أتممت «{{value0}}»", { value0: item.title })
          : lm("أحسنت يا بطل! +10 نجوم لحفظ «{{value0}}»", {
              value0: item.title,
            })
      );
    }
  };

  const resetSingleDhikrCount = (id: string) => {
    if (settings.hapticTasbihEnabled !== false) triggerHaptic("light");
    setProgress((prev) => ({
      ...prev,
      dhikrCounts: {
        ...prev.dhikrCounts,
        [id]: 0,
      },
    }));
  };

  const toggleTodayPrayer = (prayerId: string, prayerName: string) => {
    const already = todayPrayers.includes(prayerId);
    const nextList = already
      ? todayPrayers.filter((id) => id !== prayerId)
      : [...todayPrayers, prayerId];
    const completedAllToday =
      !already &&
      nextList.length === 5 &&
      !progress.prayerBonusDates.includes(todayKey);

    if (settings.hapticTasbihEnabled !== false)
      triggerHaptic(already ? "light" : "success");

    setProgress((prev) => {
      const prevList = prev.prayersByDate[todayKey] || [];
      const updatedList = already
        ? prevList.filter((id) => id !== prayerId)
        : prevList.includes(prayerId)
        ? prevList
        : [...prevList, prayerId];
      const awardedAll =
        !already &&
        updatedList.length === 5 &&
        !prev.prayerBonusDates.includes(todayKey);
      return {
        ...prev,
        prayersByDate: {
          ...prev.prayersByDate,
          [todayKey]: updatedList,
        },
        bonusStars: awardedAll ? prev.bonusStars + 15 : prev.bonusStars,
        prayerBonusDates: awardedAll
          ? [...prev.prayerBonusDates, todayKey]
          : prev.prayerBonusDates,
      };
    });

    if (completedAllToday) {
      showToast(
        lm("يوم ذهبي مبارك! أتممت الصلوات الخمس اليوم (+15 نجمة إضافية)")
      );
    } else if (!already) {
      showToast(
        lm("تقبّل الله صلاة {{value0}}! (+5 نجوم)", { value0: prayerName })
      );
    }
  };

  const toggleTodaySunnah = (sunnahId: string, title: string) => {
    const already = todaySunnahs.includes(sunnahId);
    if (settings.hapticTasbihEnabled !== false)
      triggerHaptic(already ? "light" : "success");

    setProgress((prev) => {
      const currentList = prev.sunnahsByDate[todayKey] || [];
      const nextList = already
        ? currentList.filter((id) => id !== sunnahId)
        : currentList.includes(sunnahId)
        ? currentList
        : [...currentList, sunnahId];

      return {
        ...prev,
        sunnahsByDate: {
          ...prev.sunnahsByDate,
          [todayKey]: nextList,
        },
      };
    });

    if (!already) {
      showToast(
        lm("أزهرت حديقتك! طبّقت سُنة «{{value0}}» (+5 نجوم)", { value0: title })
      );
    }
  };

  const toggleWuduStep = (id: string) => {
    const already = progress.checkedWuduStepIds.includes(id);
    const nextSteps = already
      ? progress.checkedWuduStepIds.filter((x) => x !== id)
      : [...progress.checkedWuduStepIds, id];
    const completedAllNow = !already && nextSteps.length === WUDU_STEPS.length;

    if (settings.hapticTasbihEnabled !== false) triggerHaptic("light");
    setProgress((prev) => {
      const next = already
        ? prev.checkedWuduStepIds.filter((x) => x !== id)
        : prev.checkedWuduStepIds.includes(id)
        ? prev.checkedWuduStepIds
        : [...prev.checkedWuduStepIds, id];
      const finishedAll = !already && next.length === WUDU_STEPS.length;
      return {
        ...prev,
        checkedWuduStepIds: next,
        bonusStars: finishedAll ? prev.bonusStars + 20 : prev.bonusStars,
      };
    });

    if (completedAllNow) {
      showToast(
        lm("ممتاز! أتممت تعلّم جميع خطوات الوضوء الصحيحة (+20 نجمة إضافية)")
      );
    }
  };

  const toggleAllahName = (id: string, name: string) => {
    const already = progress.learnedNameIds.includes(id);
    if (settings.hapticTasbihEnabled !== false)
      triggerHaptic(already ? "light" : "success");
    setProgress((prev) => ({
      ...prev,
      learnedNameIds: already
        ? prev.learnedNameIds.filter((x) => x !== id)
        : [...prev.learnedNameIds, id],
    }));
    if (!already) {
      showToast(
        lm("أحسنت! تعرّفت على اسم الله «{{value0}}» (+5 نجوم)", {
          value0: name,
        })
      );
    }
  };

  const toggleAqeedahCard = (id: string, title: string) => {
    const already = progress.learnedAqeedahIds.includes(id);
    if (settings.hapticTasbihEnabled !== false)
      triggerHaptic(already ? "light" : "success");
    if (!already && kidSettings.celebrationSounds) playEncouragingChime("task");
    setProgress((prev) => ({
      ...prev,
      learnedAqeedahIds: already
        ? prev.learnedAqeedahIds.filter((x) => x !== id)
        : [...prev.learnedAqeedahIds, id],
    }));
    if (!already) {
      showToast(
        lm("ما شاء الله! فهمت وتعلّمت «{{value0}}» (+10 نجوم)", {
          value0: title,
        })
      );
    }
  };

  const toggleManner = (id: string, title: string) => {
    const already = progress.practicedMannerIds.includes(id);
    if (settings.hapticTasbihEnabled !== false)
      triggerHaptic(already ? "light" : "success");
    setProgress((prev) => ({
      ...prev,
      practicedMannerIds: already
        ? prev.practicedMannerIds.filter((x) => x !== id)
        : [...prev.practicedMannerIds, id],
    }));
    if (!already) {
      showToast(
        lm("بارك الله فيك! +10 نجوم لتطبيق «{{value0}}»", { value0: title })
      );
    }
  };

  const markStoryCompleted = (story: KidStory) => {
    const already = progress.completedStoryIds.includes(story.id);
    if (already) return;
    if (settings.hapticTasbihEnabled !== false) triggerHaptic("success");
    setProgress((prev) => ({
      ...prev,
      completedStoryIds: prev.completedStoryIds.includes(story.id)
        ? prev.completedStoryIds
        : [...prev.completedStoryIds, story.id],
    }));
    showToast(
      lm("ممتاز يا بطل! أتممت قراءة «{{value0}}» (+15 نجمة)", {
        value0: story.title,
      })
    );
  };

  const handleGameRoundWon = (bonusStars: number, toastMessage: string) => {
    setProgress((prev) => ({
      ...prev,
      completedGameRounds: prev.completedGameRounds + 1,
      bonusStars: prev.bonusStars + bonusStars,
    }));
    showToast(toastMessage);
  };

  const toggleDailyWirdTask = (taskId: string, label: string) => {
    const already = todayWirdTasks.includes(taskId);
    const nextTasks = already
      ? todayWirdTasks.filter((id) => id !== taskId)
      : [...todayWirdTasks, taskId];
    const completedAllNow =
      !already && nextTasks.length >= DAILY_WIRD_TASKS.length;
    const bonusAlreadyAwarded = progress.wirdBonusDates.includes(todayKey);

    if (settings.hapticTasbihEnabled !== false)
      triggerHaptic(completedAllNow || !already ? "success" : "light");

    if (!already) {
      setBurstTaskId(taskId);
      transient("burst",
        () => setBurstTaskId((prev) => (prev === taskId ? null : prev)),
        700
      );
      if (kidSettings.celebrationSounds) {
        playEncouragingChime(completedAllNow ? "complete" : "task");
      }
    }

    setProgress((prev) => {
      const currentList = prev.dailyWirdByDate[todayKey] || [];
      const updatedList = already
        ? currentList.filter((id) => id !== taskId)
        : currentList.includes(taskId)
        ? currentList
        : [...currentList, taskId];
      const nextBonusDates =
        !already &&
        updatedList.length >= DAILY_WIRD_TASKS.length &&
        !prev.wirdBonusDates.includes(todayKey)
          ? [...prev.wirdBonusDates, todayKey]
          : prev.wirdBonusDates;

      return {
        ...prev,
        dailyWirdByDate: {
          ...prev.dailyWirdByDate,
          [todayKey]: updatedList,
        },
        wirdBonusDates: nextBonusDates,
      };
    });

    if (completedAllNow) {
      showToast(
        bonusAlreadyAwarded
          ? lm("ما شاء الله! أكملت ورد أذكارك اليومية بالكامل")
          : lm("مبارك! حصلت على وسام بطل الورد اليومي (+25 ★ مكافأة الإتمام)")
      );
    } else if (!already) {
      showToast(lm("أحسنت! أتممت «{{value0}}» (+5 نجوم)", { value0: label }));
    }
  };

  const currentQuestion = KID_QUIZ[quizIdx];

  const handleSelectQuizAnswer = (idx: number) => {
    if (selectedAnswer !== null) return;
    setSelectedAnswer(idx);
    const isCorrect = idx === currentQuestion.correctIndex;
    if (settings.hapticTasbihEnabled !== false) {
      triggerHaptic(isCorrect ? "success" : "light");
    }
    if (isCorrect) {
      setSessionScore((s) => s + 1);
      if (!progress.answeredQuizIds.includes(currentQuestion.id)) {
        setProgress((prev) => ({
          ...prev,
          answeredQuizIds: prev.answeredQuizIds.includes(currentQuestion.id)
            ? prev.answeredQuizIds
            : [...prev.answeredQuizIds, currentQuestion.id],
        }));
      }
    }
  };

  const handleNextQuestion = () => {
    if (quizIdx < KID_QUIZ.length - 1) {
      setQuizIdx((i) => i + 1);
      setSelectedAnswer(null);
    } else {
      setQuizCompleted(true);
      if (settings.hapticTasbihEnabled !== false) triggerHaptic("success");
    }
  };

  const handleRestartQuiz = () => {
    setQuizIdx(0);
    setSelectedAnswer(null);
    setSessionScore(0);
    setQuizCompleted(false);
  };

  const handleShareKidDhikr = async (item: KidDhikr) => {
    const body = [
      lm("من قسم المسلم الصغير: {{value0}}", { value0: item.title }),
      "",
      item.text,
      lm("\nمتى نقوله؟ {{value0}}", { value0: item.whenToSay }),
      PLAY_STORE_URL,
    ].join("\n");
    await shareContent(item.title, body, PLAY_STORE_URL);
  };

  // Word-by-word coloring preserves full Arabic letter ligation and harakat shaping cleanly
  const renderKidDhikrText = (text: string) => {
    if (kidSettings.colorTheme !== "rainbow") {
      return (
        <span dir="rtl" lang="ar">
          {text}
        </span>
      );
    }
    const words = text.split(" ");
    return (
      <span dir="rtl" lang="ar">
        {words.map((word, idx) => (
          <span
            key={idx}
            className={RAINBOW_WORD_CLASSES[idx % RAINBOW_WORD_CLASSES.length]}
          >
            {word}
            {idx < words.length - 1 ? " " : ""}
          </span>
        ))}
      </span>
    );
  };

  const adhkarMasteryPct = Math.round(
    (progress.masteredDhikrIds.length / KID_ADHKAR.length) * 100
  );
  const quranMasteryPct = Math.round(
    (progress.memorizedSurahIds.length / KID_SHORT_SURAHS.length) * 100
  );
  const salahWuduTotal = WUDU_STEPS.length + SALAH_STEPS.length;
  const salahWuduDone =
    progress.checkedWuduStepIds.length + progress.checkedSalahStepIds.length;
  const salahWuduPct = Math.round((salahWuduDone / salahWuduTotal) * 100);
  const aqeedahLessonsTotal =
    THREE_FUNDAMENTALS_KIDS.length + KID_AQEEDAH_LESSONS.length;
  const creedTotal = aqeedahLessonsTotal + KIDS_ALLAH_NAMES.length;
  const creedDone =
    progress.learnedAqeedahIds.length + progress.learnedNameIds.length;
  const creedPct = Math.round((creedDone / creedTotal) * 100);
  const storiesMannersTotal =
    KID_STORIES.length + KID_MANNERS.length + PROPHET_SEERAH_CARDS.length;
  const storiesMannersDone =
    progress.completedStoryIds.length +
    progress.practicedMannerIds.length +
    progress.learnedSeerahIds.length;
  const storiesMannersPct = Math.round(
    (storiesMannersDone / storiesMannersTotal) * 100
  );
  const quizPct = Math.round(
    (progress.answeredQuizIds.length / KID_QUIZ.length) * 100
  );

  const schoolMasteryPct = Math.round(
    (quranMasteryPct +
      adhkarMasteryPct +
      salahWuduPct +
      creedPct +
      storiesMannersPct +
      quizPct) /
      6
  );

  const recommendedLesson = useMemo(() => {
    if (progress.memorizedSurahIds.length < KID_SHORT_SURAHS.length) {
      const nextSurah =
        KID_SHORT_SURAHS.find(
          (s) => !progress.memorizedSurahIds.includes(s.id)
        ) || KID_SHORT_SURAHS[0];
      return {
        tab: "quran" as MainTab,
        label: lm("حصة القرآن: {{value0}}", { value0: nextSurah.name }),
      };
    }
    if (progress.checkedSalahStepIds.length < SALAH_STEPS.length) {
      return {
        tab: "salah_wudu" as MainTab,
        label: lm("حصة الصلاة: تعلّم خطوات الصلاة"),
      };
    }
    if (progress.learnedAqeedahIds.length < aqeedahLessonsTotal) {
      return {
        tab: "creed" as MainTab,
        label: lm("حصة العقيدة: الأصول الثلاثة والتوحيد"),
      };
    }
    if (progress.masteredDhikrIds.length < KID_ADHKAR.length) {
      return {
        tab: "adhkar" as MainTab,
        label: lm("الأذكار اليومية والمدرسة"),
      };
    }
    return { tab: "quiz" as MainTab, label: lm("الاختبار الشامل والشهادة") };
  }, [progress, aqeedahLessonsTotal]);

  const unlockedBadgesCount = badges.filter((b) => b.unlocked).length;

  const activeSurah =
    KID_SHORT_SURAHS.find((s) => s.id === activeSurahId) || KID_SHORT_SURAHS[0];

  const handleSurahRepeatTap = (
    surahId: string,
    name: string,
    target: number
  ) => {
    const current = progress.surahCounts[surahId] || 0;
    if (current >= target) return;
    const next = current + 1;
    const justMemorized = next >= target;
    const alreadyMemorized = progress.memorizedSurahIds.includes(surahId);

    if (settings.hapticTasbihEnabled !== false) {
      triggerHaptic(justMemorized ? "success" : "light");
    }
    if (justMemorized && kidSettings.celebrationSounds) {
      playEncouragingChime("complete");
    }

    setProgress((prev) => ({
      ...prev,
      surahCounts: { ...prev.surahCounts, [surahId]: next },
      memorizedSurahIds:
        justMemorized && !alreadyMemorized
          ? [...prev.memorizedSurahIds, surahId]
          : prev.memorizedSurahIds,
    }));

    if (justMemorized) {
      showToast(
        alreadyMemorized
          ? lm("ما شاء الله! راجعتَ «{{value0}}» بإتقان", { value0: name })
          : lm("مبارك يا حافظ القرآن! أتممت «{{value0}}» (+20 ★)", {
              value0: name,
            })
      );
    }
  };

  const resetSurahCount = (surahId: string) => {
    if (settings.hapticTasbihEnabled !== false) triggerHaptic("light");
    setProgress((prev) => ({
      ...prev,
      surahCounts: { ...prev.surahCounts, [surahId]: 0 },
    }));
  };

  const toggleSalahStep = (id: string) => {
    const already = progress.checkedSalahStepIds.includes(id);
    const nextSteps = already
      ? progress.checkedSalahStepIds.filter((x) => x !== id)
      : [...progress.checkedSalahStepIds, id];
    const completedAllNow =
      !already &&
      nextSteps.length === SALAH_STEPS.length &&
      !progress.salahStepsBonusAwarded;

    if (settings.hapticTasbihEnabled !== false)
      triggerHaptic(completedAllNow ? "success" : "light");
    if (completedAllNow && kidSettings.celebrationSounds)
      playEncouragingChime("complete");

    setProgress((prev) => {
      const next = already
        ? prev.checkedSalahStepIds.filter((x) => x !== id)
        : prev.checkedSalahStepIds.includes(id)
        ? prev.checkedSalahStepIds
        : [...prev.checkedSalahStepIds, id];
      const finishedAll =
        !already &&
        next.length === SALAH_STEPS.length &&
        !prev.salahStepsBonusAwarded;
      return {
        ...prev,
        checkedSalahStepIds: next,
        bonusStars: finishedAll ? prev.bonusStars + 25 : prev.bonusStars,
        salahStepsBonusAwarded: prev.salahStepsBonusAwarded || finishedAll,
      };
    });

    if (completedAllNow) {
      showToast(
        lm("بارك الله فيك! أتقنت جميع خطوات الصلاة الصحيحة (+25 ★ مكافأة)")
      );
    }
  };

  const toggleSeerahCard = (id: string, title: string) => {
    const already = progress.learnedSeerahIds.includes(id);
    if (settings.hapticTasbihEnabled !== false)
      triggerHaptic(already ? "light" : "success");
    setProgress((prev) => ({
      ...prev,
      learnedSeerahIds: already
        ? prev.learnedSeerahIds.filter((x) => x !== id)
        : [...prev.learnedSeerahIds, id],
    }));
    if (!already) {
      showToast(
        lm("صلّى الله عليه وسلم! تعلّمت «{{value0}}» (+5 نجوم)", {
          value0: title,
        })
      );
    }
  };

  const handleShareCertificate = async () => {
    const namePart = progress.studentName?.trim() || lm("الطالب المتميز");
    const text = [
      lm("🏅 شهادة تفوق من مدرسة المسلم الصغير"),
      lm("الطالب: {{value0}}", { value0: namePart }),
      lm("الرتبة: {{value0}} ({{value1}})", {
        value0: heroRank.title,
        value1: heroRank.gradeLabel,
      }),
      lm("النجوم المكتسبة: {{value0}} ★", { value0: totalStars }),
      lm("السور المحفوظة: {{value0}} / {{value1}}", {
        value0: progress.memorizedSurahIds.length,
        value1: KID_SHORT_SURAHS.length,
      }),
      lm("الأذكار المتقنة: {{value0}} / {{value1}}", {
        value0: progress.masteredDhikrIds.length,
        value1: KID_ADHKAR.length,
      }),
      lm("الأوسمة المفتوحة: {{value0}} / {{value1}}", {
        value0: unlockedBadgesCount,
        value1: badges.length,
      }),
      PLAY_STORE_URL,
    ].join("\n");
    await shareContent(lm("شهادة مدرسة المسلم الصغير"), text, PLAY_STORE_URL);
  };

  const toggleFavoriteKidDhikr = (id: string, title: string) => {
    const exists = progress.favoriteDhikrIds.includes(id);
    if (settings.hapticTasbihEnabled !== false)
      triggerHaptic(exists ? "light" : "success");
    setProgress((prev) => ({
      ...prev,
      favoriteDhikrIds: exists
        ? prev.favoriteDhikrIds.filter((x) => x !== id)
        : [...prev.favoriteDhikrIds, id],
    }));
    showToast(
      exists
        ? lm("تمت إزالة «{{value0}}» من مفضلتك", { value0: title })
        : lm("أُضيف «{{value0}}» إلى مفضلتي الحلوة ⭐", { value0: title }),
      "info"
    );
  };

  const dailyHeroMission = useMemo(() => {
    const daySeed = new Date().getDate() + new Date().getMonth() * 31;
    const surah = KID_SHORT_SURAHS[daySeed % KID_SHORT_SURAHS.length];
    const dhikr = KID_ADHKAR[daySeed % KID_ADHKAR.length];
    const manner = KID_MANNERS[daySeed % KID_MANNERS.length];
    return { surah, dhikr, manner };
  }, [todayKey, currentLang, t]);

  const isDailyMissionDone = progress.dailyChallengeDates.includes(todayKey);

  const handleCompleteDailyMission = () => {
    if (isDailyMissionDone) return;
    if (settings.hapticTasbihEnabled !== false) triggerHaptic("success");
    if (kidSettings.celebrationSounds) playEncouragingChime("complete");
    setProgress((prev) => ({
      ...prev,
      dailyChallengeDates: prev.dailyChallengeDates.includes(todayKey)
        ? prev.dailyChallengeDates
        : [...prev.dailyChallengeDates, todayKey],
    }));
    showToast(lm("مبارك يا بطل المدرسة! أتممت تحدي الكنز اليومي (+15 ★)"));
  };

  const activeTasbih =
    KID_TASBIH_PHRASES.find((t) => t.id === activeTasbihId) ||
    KID_TASBIH_PHRASES[0];

  const handleKidTasbihTap = () => {
    const nextRound = tasbihRoundCount + 1;
    const completedRound = nextRound >= 10;
    if (settings.hapticTasbihEnabled !== false)
      triggerHaptic(completedRound ? "success" : "light");
    if (completedRound && kidSettings.celebrationSounds)
      playEncouragingChime("complete");
    setTasbihRoundCount(completedRound ? 0 : nextRound);
    setProgress((prev) => ({
      ...prev,
      kidTasbihTotal: prev.kidTasbihTotal + 1,
      bonusStars: completedRound ? prev.bonusStars + 5 : prev.bonusStars,
    }));
    if (completedRound) {
      showToast(
        lm("أحسنت يا بطل التسبيح! 10 مرات «{{value0}}» (+5 ★)", {
          value0: activeTasbih.phrase,
        })
      );
    }
  };

  const activeAvatar =
    KID_AVATARS.find((a) => a.id === progress.avatarId) || KID_AVATARS[0];

  const horizontalSchoolTabs = [
    {
      id: "school" as MainTab,
      label: lm("جدولي المدرسي"),
      shortLabel: lm("جدولي"),
      icon: <GraduationCap size={16} />,
      activeClass:
        "bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-950 text-white border-blue-800 shadow-md shadow-blue-900/25",
      inactiveText: "text-blue-700 dark:text-blue-300",
      iconChip:
        "bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300",
      badge: `${schoolMasteryPct}%`,
    },
    {
      id: "quran" as MainTab,
      label: lm("حصة القرآن"),
      shortLabel: lm("القرآن"),
      icon: <BookOpenCheck size={16} />,
      activeClass:
        "bg-gradient-to-br from-emerald-600 via-teal-700 to-emerald-900 text-white border-emerald-700 shadow-md shadow-emerald-900/25",
      inactiveText: "text-emerald-700 dark:text-emerald-300",
      iconChip:
        "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300",
      badge: `${progress.memorizedSurahIds.length}/${KID_SHORT_SURAHS.length}`,
    },
    {
      id: "adhkar" as MainTab,
      label: lm("الأذكار اليومية"),
      shortLabel: lm("الأذكار"),
      icon: <Sunrise size={16} />,
      activeClass:
        "bg-gradient-to-br from-amber-500 via-orange-600 to-rose-700 text-white border-orange-600 shadow-md shadow-orange-900/25",
      inactiveText: "text-orange-700 dark:text-amber-300",
      iconChip:
        "bg-amber-100 dark:bg-amber-950/70 text-orange-700 dark:text-amber-300",
      badge: `${progress.masteredDhikrIds.length}/${KID_ADHKAR.length}`,
    },
    {
      id: "salah_wudu" as MainTab,
      label: lm("الوضوء والصلاة"),
      shortLabel: lm("الصلاة"),
      icon: <Droplets size={16} />,
      activeClass:
        "bg-gradient-to-br from-sky-500 via-cyan-600 to-blue-800 text-white border-cyan-700 shadow-md shadow-cyan-900/25",
      inactiveText: "text-sky-700 dark:text-sky-300",
      iconChip: "bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300",
      badge: `${todayPrayers.length}/5`,
    },
    {
      id: "creed" as MainTab,
      label: lm("العقيدة والتوحيد"),
      shortLabel: lm("العقيدة"),
      icon: <ShieldCheck size={16} />,
      activeClass:
        "bg-gradient-to-br from-violet-600 via-purple-700 to-indigo-900 text-white border-purple-700 shadow-md shadow-purple-900/25",
      inactiveText: "text-violet-700 dark:text-violet-300",
      iconChip:
        "bg-violet-100 dark:bg-violet-950/70 text-violet-700 dark:text-violet-300",
      badge: `${creedDone}/${creedTotal}`,
    },
    {
      id: "stories" as MainTab,
      label: lm("القصص والسيرة"),
      shortLabel: lm("القصص"),
      icon: <BookOpen size={16} />,
      activeClass:
        "bg-gradient-to-br from-rose-500 via-pink-600 to-red-800 text-white border-rose-600 shadow-md shadow-rose-900/25",
      inactiveText: "text-rose-700 dark:text-rose-300",
      iconChip:
        "bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300",
      badge: `${storiesMannersDone}/${storiesMannersTotal}`,
    },
    {
      id: "games" as MainTab,
      label: lm("أنشطة تفاعلية"),
      shortLabel: lm("الأنشطة"),
      icon: <Sparkles size={16} />,
      activeClass:
        "bg-gradient-to-br from-fuchsia-600 via-purple-600 to-indigo-800 text-white border-fuchsia-700 shadow-md shadow-fuchsia-900/25",
      inactiveText: "text-fuchsia-700 dark:text-fuchsia-300",
      iconChip:
        "bg-fuchsia-100 dark:bg-fuchsia-950/70 text-fuchsia-700 dark:text-fuchsia-300",
      badge: "3",
    },
    {
      id: "quiz" as MainTab,
      label: lm("الاختبار والشهادة"),
      shortLabel: lm("الاختبار"),
      icon: <Trophy size={16} />,
      activeClass:
        "bg-gradient-to-br from-amber-600 via-yellow-600 to-orange-800 text-white border-amber-700 shadow-md shadow-amber-900/25",
      inactiveText: "text-amber-800 dark:text-amber-300",
      iconChip:
        "bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300",
      badge: `${unlockedBadgesCount}/${badges.length}`,
    },
  ];

  return (
    <div
      className="min-h-full w-full max-w-full min-w-0 overflow-x-clip flex flex-col bg-slate-50/80 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
      dir={isRtl ? "rtl" : "ltr"}
      style={{ fontFamily: activeFontStack }}
    >
      {/* Sticky Header with Quick Smart Kid Settings Trigger (No Audio Controls) */}
      <header
        data-testid="little-muslim-header"
        className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-b border-slate-200/70 dark:border-slate-800/80 px-3 sm:px-5 py-2.5"
      >
        <div className="w-full max-w-5xl mx-auto flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <BackButton />
            <div className="min-w-0 flex-1">
              <h1 className="text-sm sm:text-xl font-black text-slate-900 dark:text-white leading-tight break-words">
                {lm("المسلم الصغير")}
              </h1>
              <p className="text-[11px] sm:text-xs font-semibold text-blue-700 dark:text-blue-400 truncate">
                {lm(
                  "مدرسة متكاملة للقرآن والعقيدة والأذكار والصلاة بأسلوب تفاعلي"
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="min-h-[42px] px-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 flex items-center gap-1.5 text-amber-700 dark:text-amber-300 font-black text-xs sm:text-sm tabular-nums">
              <Star size={16} className="fill-amber-400 text-amber-500" />
              <span>{totalStars}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                triggerHaptic("light");
                setIsSettingsOpen(true);
              }}
              className="min-h-[42px] px-3 rounded-xl bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-900 dark:text-blue-200 border border-blue-200 dark:border-blue-800/70 flex items-center gap-1.5 text-xs font-black transition-colors cursor-pointer"
              title={lm("إعدادات الخطوط والألوان للأطفال")}
              aria-label={lm("إعدادات الطفل")}
            >
              <SlidersHorizontal size={16} />
              <span className="hidden sm:inline">{lm("إعدادات الطفل")}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-5 py-3 pb-16 space-y-3.5 min-w-0">
        {/* Hero Progress & School Grade Card (Matches Dark Blue Home Card) */}
        <section className="w-full rounded-2xl sm:rounded-3xl bg-gradient-to-br from-blue-800 via-blue-900 to-slate-950 border border-blue-400/35 p-3.5 sm:p-5 shadow-xl shadow-blue-950/30 text-white relative overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-15 mix-blend-overlay pointer-events-none"
            style={{ backgroundImage: "url('/images/arabesque.png')" }}
          />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4 min-w-0">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("light");
                  const nextIdx =
                    (KID_AVATARS.findIndex((a) => a.id === activeAvatar.id) +
                      1) %
                    KID_AVATARS.length;
                  setProgress((prev) => ({
                    ...prev,
                    avatarId: KID_AVATARS[nextIdx].id,
                  }));
                  showToast(
                    lm("تم تغيير شخصيتك إلى: {{value0}}", {
                      value0: KID_AVATARS[nextIdx].label,
                    }),
                    "info"
                  );
                }}
                title={lm("اضغط لتغيير شخصية البطل")}
                className={cn(
                  "w-14 h-14 rounded-2xl bg-gradient-to-br border border-[#feb10b]/70 flex flex-col items-center justify-center shrink-0 shadow-inner cursor-pointer hover:scale-105 transition-transform",
                  activeAvatar.gradient
                )}
              >
                <GraduationCap size={24} className={activeAvatar.accentText} />
                <span className="text-[9px] font-black text-white/95 leading-none mt-0.5">
                  {activeAvatar.label}
                </span>
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap text-xs font-bold text-blue-100/95">
                  <span className="text-[#feb10b] font-black">
                    {heroRank.title}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{heroRank.gradeLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {lm("مواظبة ")}
                    {activeDaysCount} {lm(" يوم")}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {unlockedBadgesCount} / {badges.length} {lm(" أوسمة")}
                  </span>
                </div>
                <h2 className="text-base sm:text-lg font-black text-white mt-1 leading-snug">
                  {lm(
                    "مدرسة المسلم الصغير — التعلّم الممتع بالقرآن والعقيدة والأذكار"
                  )}
                </h2>
                <p className="text-xs font-semibold text-blue-100/85 mt-0.5 tabular-nums">
                  {lm("السور ")}
                  {progress.memorizedSurahIds.length}/{KID_SHORT_SURAHS.length}{" "}
                  {lm(" · الأذكار ")}
                  {progress.masteredDhikrIds.length}/{KID_ADHKAR.length}{" "}
                  {lm(" · صلوات اليوم ")}
                  {todayPrayers.length}
                  {lm("/5 · التسبيح ")}
                  {progress.kidTasbihTotal}
                </p>
              </div>
            </div>

            <div className="w-full lg:w-72 shrink-0 space-y-2.5 bg-black/25 rounded-2xl p-3.5 border border-white/15 min-w-0">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-blue-100 tabular-nums">
                  <span>{lm("إتقان منهج المدرسة")}</span>
                  <span className="text-[#feb10b] font-black">
                    {schoolMasteryPct}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#feb10b] transition-all duration-300"
                    style={{ width: `${schoolMasteryPct}%` }}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("light");
                  setActiveTab(recommendedLesson.tab);
                }}
                className="w-full min-h-[38px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <span className="truncate">
                  {lm("الحصة المقترحة: ")}
                  {recommendedLesson.label}
                </span>
                <ChevronLeft size={15} className="shrink-0 text-[#feb10b]" />
              </button>
            </div>
          </div>
        </section>

        {/* QUAD COLOR-CODED NAVIGATION GRID (تبويبات رباعية متناسقة وملونة 4×2) */}
        <div className="md:sticky md:top-[68px] z-20 w-full min-w-0">
          <nav
            aria-label={lm("أقسام مدرسة المسلم الصغير")}
            className="w-full rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/85 dark:border-slate-800 p-1.5 shadow-sm"
          >
            <div className="grid grid-cols-4 gap-1.5 w-full">
              {horizontalSchoolTabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`little-muslim-tab-${tab.id}`}
                    aria-pressed={activeTab === tab.id}
                    aria-label={tab.label}
                    title={tab.label}
                    onClick={() => {
                      triggerHaptic("light");
                      setActiveTab(tab.id);
                    }}
                    className={cn(
                      "w-full min-w-0 overflow-hidden min-h-[58px] sm:min-h-[48px] px-1.5 sm:px-2.5 py-1.5 rounded-xl border flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-1 sm:gap-1.5 text-center sm:text-start transition-all cursor-pointer",
                      active
                        ? tab.activeClass
                        : "bg-slate-50/90 dark:bg-slate-800/60 border-slate-200/70 dark:border-slate-700/70 hover:bg-white dark:hover:bg-slate-800"
                    )}
                  >
                    <div className="flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1 sm:gap-1.5 min-w-0 w-full sm:w-auto">
                      <span
                        className={cn(
                          "w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors",
                          active ? "bg-white/20 text-white" : tab.iconChip
                        )}
                      >
                        {tab.icon}
                      </span>
                      <span
                        className={cn(
                            "text-[11px] sm:text-xs font-black leading-tight break-words max-w-full",
                          active ? "text-white" : tab.inactiveText
                        )}
                      >
                        <span className="sm:hidden">{tab.shortLabel}</span>
                        <span className="hidden sm:inline">{tab.label}</span>
                      </span>
                    </div>
                    <span
                      className={cn(
                        "hidden md:inline text-[10px] font-black tabular-nums shrink-0",
                        active
                          ? "text-[#feb10b]"
                          : "text-slate-400 dark:text-slate-500"
                      )}
                    >
                      {tab.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>

        {/* TAB 0: SCHOOL TIMETABLE, DAILY TREASURE MISSION & WIRD CHECKLIST */}
        {activeTab === "school" && (
          <div className="space-y-3.5">
            {/* NEW Daily Treasure Mission Card (تحدي الكنز اليومي للطفل) */}
            <section className="rounded-2xl sm:rounded-3xl bg-gradient-to-br from-blue-50 via-amber-50/60 to-emerald-50 dark:from-blue-950/50 dark:via-slate-900 dark:to-emerald-950/40 border border-blue-300/70 dark:border-blue-800/60 p-3 sm:p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 text-white flex items-center justify-center shadow-xs shrink-0">
                    <Sparkles size={20} />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                      {lm("تحدي الكنز اليومي للمدرسة")}
                    </h2>
                    <p className="text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {lm("مهمة متجددة كل يوم: مراجعة سورة + ذكر + خُلُق جميل")}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isDailyMissionDone}
                  onClick={handleCompleteDailyMission}
                  className={cn(
                    "min-h-[42px] px-4 rounded-xl font-black text-xs flex items-center gap-1.5 transition-all cursor-pointer shrink-0",
                    isDailyMissionDone
                      ? "bg-emerald-600 text-white cursor-default"
                      : "bg-blue-800 hover:bg-blue-900 text-white shadow-xs"
                  )}
                >
                  {isDailyMissionDone ? (
                    <CheckCircle2 size={16} className="text-[#feb10b]" />
                  ) : (
                    <Star size={15} className="text-[#feb10b]" />
                  )}
                  <span>
                    {isDailyMissionDone
                      ? lm("أتممت تحدي اليوم ★")
                      : lm("أتممت المهمة (+15 ★)")}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 w-full">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSurahId(dailyHeroMission.surah.id);
                    setActiveTab("quran");
                  }}
                  className="w-full min-w-0 p-2.5 sm:p-3 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-800/60 text-start hover:border-emerald-500 transition-colors cursor-pointer"
                >
                  <p className="text-[10.5px] sm:text-[11px] font-black text-emerald-700 dark:text-emerald-300">
                    {lm("١. مراجعة")}
                  </p>
                  <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white mt-0.5 leading-snug break-words">
                    {dailyHeroMission.surah.name}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("adhkar")}
                  className="w-full min-w-0 p-2.5 sm:p-3 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-800/60 text-start hover:border-amber-500 transition-colors cursor-pointer"
                >
                  <p className="text-[10.5px] sm:text-[11px] font-black text-amber-700 dark:text-amber-300">
                    {lm("٢. ذكر اليوم")}
                  </p>
                  <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white mt-0.5 leading-snug break-words">
                    {dailyHeroMission.dhikr.title}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("stories")}
                  className="w-full min-w-0 p-2.5 sm:p-3 rounded-2xl bg-white dark:bg-slate-900 border border-rose-200/80 dark:border-rose-800/60 text-start hover:border-rose-500 transition-colors cursor-pointer"
                >
                  <p className="text-[10.5px] sm:text-[11px] font-black text-rose-700 dark:text-rose-300">
                    {lm("٣. خُلُق جميل")}
                  </p>
                  <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white mt-0.5 leading-snug break-words">
                    {dailyHeroMission.manner.title}
                  </p>
                </button>
              </div>
            </section>

            {/* Daily Dhikr Checklist Bar (شريط المهام اليومي للأذكار) */}
            {(() => {
              const wirdPct = Math.round(
                (todayWirdTasks.length / DAILY_WIRD_TASKS.length) * 100
              );
              const allWirdDone =
                todayWirdTasks.length >= DAILY_WIRD_TASKS.length;
              return (
                <section
                  className={cn(
                    "rounded-2xl sm:rounded-3xl border p-3 sm:p-4 space-y-3 transition-all",
                    allWirdDone
                      ? "bg-gradient-to-br from-emerald-50 via-amber-50/70 to-emerald-50 dark:from-emerald-950/60 dark:via-amber-950/30 dark:to-emerald-950/60 border-amber-400/80 dark:border-amber-600/70 shadow-sm"
                      : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800"
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={cn(
                          "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors",
                          allWirdDone
                            ? "bg-[#feb10b] text-[#021810] shadow-xs"
                            : "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400"
                        )}
                      >
                        {allWirdDone ? (
                          <Medal size={21} />
                        ) : (
                          <CheckCircle2 size={20} />
                        )}
                      </div>
                      <div>
                        <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                          {lm("شريط مهامي اليومية للأذكار")}
                        </h2>
                        <p className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400">
                          {lm(
                            "ضع علامة على كل قسم أنهيته اليوم لتحصل على وسام الورد اليومي"
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-xs font-black tabular-nums">
                      {completedWirdDaysCount > 0 && (
                        <span className="text-emerald-700 dark:text-emerald-300">
                          {lm("أيام الإنجاز: ")}
                          {completedWirdDaysCount}
                        </span>
                      )}
                      <span
                        className={cn(
                          "px-2.5 py-1 rounded-xl",
                          allWirdDone
                            ? "bg-[#feb10b] text-[#021810]"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                        )}
                      >
                        {todayWirdTasks.length} / {DAILY_WIRD_TASKS.length}
                      </span>
                    </div>
                  </div>

                  <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-300",
                        allWirdDone
                          ? "bg-gradient-to-r from-[#006A4E] via-emerald-500 to-[#feb10b]"
                          : "bg-[#006A4E]"
                      )}
                      style={{ width: `${wirdPct}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {DAILY_WIRD_TASKS.map((task, idx) => {
                      const done = todayWirdTasks.includes(task.id);
                      const isBursting = burstTaskId === task.id;
                      return (
                        <motion.button
                          key={task.id}
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          data-testid={`kid-wird-${task.id}`}
                          onClick={() =>
                            toggleDailyWirdTask(task.id, task.label)
                          }
                          className={cn(
                            "relative w-full min-w-0 min-h-[52px] px-3 py-2.5 rounded-2xl border text-start flex items-center justify-between gap-2 transition-colors cursor-pointer overflow-visible",
                            idx === 4 && "col-span-2 sm:col-span-1",
                            done
                              ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                              : "bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-500"
                          )}
                        >
                          <span className="text-xs sm:text-sm font-black leading-snug">
                            {task.label}
                          </span>
                          <span
                            className={cn(
                              "w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-200",
                              done
                                ? "bg-[#feb10b] text-[#021810] scale-105"
                                : "bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-400"
                            )}
                          >
                            {done ? (
                              <Check size={14} strokeWidth={3} />
                            ) : (
                              <Star size={12} />
                            )}
                          </span>

                          <AnimatePresence>
                            {isBursting && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 flex items-center justify-center"
                              >
                                {[
                                  { x: -18, y: -22, r: -18, d: 0 },
                                  { x: 18, y: -24, r: 20, d: 0.04 },
                                  { x: -24, y: 12, r: -25, d: 0.08 },
                                  { x: 22, y: 14, r: 24, d: 0.06 },
                                ].map((p, pIdx) => (
                                  <motion.span
                                    key={pIdx}
                                    initial={{
                                      opacity: 0.95,
                                      scale: 0.4,
                                      x: 0,
                                      y: 0,
                                      rotate: 0,
                                    }}
                                    animate={{
                                      opacity: 0,
                                      scale: 1.15,
                                      x: p.x,
                                      y: p.y,
                                      rotate: p.r,
                                    }}
                                    exit={{ opacity: 0 }}
                                    transition={{
                                      duration: 0.55,
                                      delay: p.d,
                                      ease: "easeOut",
                                    }}
                                    className="absolute"
                                  >
                                    <Star
                                      size={14}
                                      className="fill-[#feb10b] text-[#feb10b]"
                                    />
                                  </motion.span>
                                ))}
                              </span>
                            )}
                          </AnimatePresence>
                        </motion.button>
                      );
                    })}
                  </div>

                  <AnimatePresence>
                    {allWirdDone && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.22 }}
                        className="rounded-2xl bg-gradient-to-r from-[#065f46] via-[#006A4E] to-[#065f46] border border-[#feb10b]/70 p-3.5 text-white flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <motion.div
                            initial={{ rotate: -12, scale: 0.85 }}
                            animate={{ rotate: 0, scale: 1 }}
                            transition={{ duration: 0.3 }}
                            className="w-11 h-11 rounded-2xl bg-[#feb10b] text-[#021810] flex items-center justify-center shrink-0 shadow-md"
                          >
                            <Trophy size={22} />
                          </motion.div>
                          <div>
                            <p className="text-xs sm:text-sm font-black text-[#feb10b]">
                              {lm("وسام بطل الورد اليومي مكتمل!")}
                            </p>
                            <p className="text-[11px] sm:text-xs font-semibold text-emerald-100">
                              {lm(
                                "أحسنت يا بطل، حافظت على أذكارك اليومية كاملة (+25 ★ مكافأة اليوم)"
                              )}
                            </p>
                          </div>
                        </div>

                        <div
                          className="flex items-center gap-1"
                          aria-hidden="true"
                        >
                          {[0, 1, 2, 3, 4].map((starIdx) => (
                            <motion.span
                              key={starIdx}
                              initial={{ scale: 0.6, opacity: 0.6 }}
                              animate={{
                                scale: [0.95, 1.18, 0.95],
                                opacity: [0.7, 1, 0.7],
                              }}
                              transition={{
                                delay: starIdx * 0.14,
                                duration: 1.6,
                                repeat: Infinity,
                                ease: "easeInOut",
                              }}
                            >
                              <Star
                                size={18}
                                className="fill-[#feb10b] text-[#feb10b]"
                              />
                            </motion.span>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </section>
              );
            })()}
            <section className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-2.5 sm:p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 flex items-center justify-center shrink-0">
                    <GraduationCap size={21} />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                      {lm("حصص مدرسة المسلم الصغير")}
                    </h2>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {lm(
                        "اختر المادة الدراسية لتبدأ الحصة وتجمع النجوم والأوسمة"
                      )}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-black text-blue-800 dark:text-blue-300 tabular-nums">
                  {lm("التقدّم العام: ")}
                  {schoolMasteryPct}%
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-2.5">
                {[
                  {
                    tab: "quran" as MainTab,
                    title: lm("حصة القرآن الكريم (جزء عمّ)"),
                    desc: lm(
                      "10 سور قصيرة بالتشكيل، معاني الكلمات، وسؤال الفهم"
                    ),
                    pct: quranMasteryPct,
                    stat: lm("{{value0}} / {{value1}} سورة", {
                      value0: progress.memorizedSurahIds.length,
                      value1: KID_SHORT_SURAHS.length,
                    }),
                    gradient: "from-blue-700 to-indigo-900",
                    icon: <BookOpenCheck size={20} />,
                  },
                  {
                    tab: "adhkar" as MainTab,
                    title: lm("مادة الأذكار اليومية والمدرسة"),
                    desc: lm(
                      "أذكار الصباح والنوم والطعام والانطلاق للمدرسة والامتحان"
                    ),
                    pct: adhkarMasteryPct,
                    stat: lm("{{value0}} / {{value1}} ذكر", {
                      value0: progress.masteredDhikrIds.length,
                      value1: KID_ADHKAR.length,
                    }),
                    gradient: "from-emerald-600 to-teal-800",
                    icon: <Sunrise size={20} />,
                  },
                  {
                    tab: "salah_wudu" as MainTab,
                    title: lm("مادة الوضوء وصفة الصلاة"),
                    desc: lm(
                      "خطوات الوضوء الـ 8، خطوات الصلاة الـ 10، ومتتبع الصلوات الخمس"
                    ),
                    pct: salahWuduPct,
                    stat: lm("{{value0}} / {{value1}} خطوة", {
                      value0: salahWuduDone,
                      value1: salahWuduTotal,
                    }),
                    gradient: "from-sky-600 to-blue-800",
                    icon: <Droplets size={20} />,
                  },
                  {
                    tab: "creed" as MainTab,
                    title: lm("مادة العقيدة والتوحيد للمسلم الصغير"),
                    desc: lm(
                      "الأصول الثلاثة الميسّرة، أقسام التوحيد، مراتب الدين، وأسماء الله"
                    ),
                    pct: creedPct,
                    stat: lm("{{value0}} / {{value1}} بطاقة", {
                      value0: creedDone,
                      value1: creedTotal,
                    }),
                    gradient: "from-violet-600 to-indigo-800",
                    icon: <ShieldCheck size={20} />,
                  },
                  {
                    tab: "stories" as MainTab,
                    title: lm("القصص النبوية والسيرة والآداب"),
                    desc: lm(
                      "قصص الأنبياء، سيرة نبينا محمد ﷺ، وآداب الطالب وحديقة السُّنن"
                    ),
                    pct: storiesMannersPct,
                    stat: lm("{{value0}} / {{value1}} درس", {
                      value0: storiesMannersDone,
                      value1: storiesMannersTotal,
                    }),
                    gradient: "from-amber-500 to-orange-700",
                    icon: <BookOpen size={20} />,
                  },
                  {
                    tab: "quiz" as MainTab,
                    title: lm("الاختبار النهائي وشهادة التفوق"),
                    desc: lm(
                      "20 سؤالاً تفاعلياً مع لوحة الأوسمة وشهادة تقدير للمشاركة"
                    ),
                    pct: quizPct,
                    stat: lm("{{value0}} / {{value1}} سؤال", {
                      value0: progress.answeredQuizIds.length,
                      value1: KID_QUIZ.length,
                    }),
                    gradient: "from-rose-600 to-red-800",
                    icon: <Trophy size={20} />,
                  },
                ].map((subj) => (
                  <button
                    key={subj.tab}
                    type="button"
                    onClick={() => {
                      triggerHaptic("light");
                      setActiveTab(subj.tab);
                    }}
                    className="w-full min-w-0 rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/55 border border-slate-200/90 dark:border-slate-700/80 hover:border-blue-500 p-3 sm:p-4 text-start flex flex-col justify-between gap-2.5 transition-all cursor-pointer group"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={cn(
                            "w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br text-white flex items-center justify-center shadow-xs shrink-0",
                            subj.gradient
                          )}
                        >
                          {subj.icon}
                        </div>
                        <span className="text-xs font-black text-blue-800 dark:text-blue-300 tabular-nums">
                          {subj.pct}%
                        </span>
                      </div>
                      <div>
                        <h3 className="text-[13px] sm:text-sm font-black text-slate-900 dark:text-white group-hover:text-blue-800 dark:group-hover:text-blue-300 transition-colors leading-snug">
                          {subj.title}
                        </h3>
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">
                          {subj.desc}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-1">
                      <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className={cn(
                            "h-full rounded-full bg-gradient-to-r transition-all duration-300",
                            subj.gradient
                          )}
                          style={{ width: `${subj.pct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-1 text-[10.5px] sm:text-[11px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                        <span className="whitespace-nowrap">{subj.stat}</span>
                        <span className="text-blue-700 dark:text-blue-300 flex items-center gap-0.5 whitespace-nowrap">
                          <span>{lm("ابدأ الحصة")}</span>
                          <ChevronLeft size={13} />
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Quick School Activities Banner inside Timetable */}
            <section className="rounded-3xl bg-gradient-to-r from-blue-900 via-blue-950 to-slate-950 border border-blue-400/30 p-4 sm:p-5 text-white flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#feb10b] text-[#021810] flex items-center justify-center shrink-0">
                  <Sparkles size={22} />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-white">
                    {lm("الأنشطة التفاعلية ومواقف المدرسة")}
                  </h3>
                  <p className="text-xs font-semibold text-blue-100/85">
                    {lm(
                      "ثبّت ما تعلّمته عبر مطابقة الأذكار، بناء مسجد الأركان، وتحدي مواقف الفصل والساحة"
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic("light");
                  setActiveTab("games");
                }}
                className="min-h-[44px] px-4 rounded-2xl bg-white text-blue-950 font-black text-xs sm:text-sm hover:bg-blue-50 transition-colors cursor-pointer shrink-0"
              >
                {lm("افتح الأنشطة التفاعلية")}
              </button>
            </section>
          </div>
        )}

        {/* TAB 1: QURAN SHORT SURAHS CLASSROOM (حصة القرآن) */}
        {activeTab === "quran" && (
          <div className="space-y-5">
            <section className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-2.5 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 flex items-center justify-center shrink-0">
                    <BookOpenCheck size={20} />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                      {lm("حفظ قصار السور (جزء عمّ والفاتحة)")}
                    </h2>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {lm("ردّد السورة ")}
                      {activeSurah.repeatTarget}{" "}
                      {lm(" مرات لحفظها وافهم معاني كلماتها (")}
                      {progress.memorizedSurahIds.length} /{" "}
                      {KID_SHORT_SURAHS.length})
                    </p>
                  </div>
                </div>
              </div>

              {/* Short Surah Selector */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {KID_SHORT_SURAHS.map((sr) => {
                  const selected = sr.id === activeSurah.id;
                  const memorized = progress.memorizedSurahIds.includes(sr.id);
                  return (
                    <button
                      key={sr.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic("light");
                        setActiveSurahId(sr.id);
                      }}
                      className={cn(
                        "min-h-[54px] p-2.5 rounded-2xl border text-start flex items-center justify-between gap-2 transition-all cursor-pointer",
                        selected
                          ? "bg-blue-50 dark:bg-blue-950/55 border-blue-600 ring-1 ring-blue-500/25"
                          : "bg-slate-50 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700 hover:border-blue-400"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-snug">
                          {sr.name}
                        </p>
                        <p className="text-[11px] font-bold text-blue-700 dark:text-blue-300 tabular-nums">
                          {sr.versesCount} {lm(" آيات")}
                        </p>
                      </div>
                      {memorized && (
                        <CheckCircle2
                          size={16}
                          className="text-emerald-600 dark:text-emerald-400 shrink-0"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Active Surah Study Card */}
              {(() => {
                const count = progress.surahCounts[activeSurah.id] || 0;
                const isDone = count >= activeSurah.repeatTarget;
                const pct = Math.min(
                  100,
                  Math.round((count / activeSurah.repeatTarget) * 100)
                );
                const chosenMiniOpt = surahMiniAnswer[activeSurah.id] ?? null;

                return (
                  <article className="rounded-3xl bg-[#FAF9F6] dark:bg-slate-950/70 border border-blue-500/25 overflow-hidden shadow-sm">
                    <div
                      className={cn(
                        "p-4 sm:p-5 bg-gradient-to-r text-white flex flex-wrap items-center justify-between gap-3",
                        activeSurah.accentGradient
                      )}
                    >
                      <div>
                        <p className="text-[11px] font-bold text-white/85 tabular-nums">
                          {lm("السورة رقم ")}
                          {activeSurah.number} · {activeSurah.versesCount}{" "}
                          {lm(" آيات")}
                        </p>
                        <h3 className="text-lg sm:text-xl font-black text-white mt-0.5">
                          {activeSurah.name}
                        </h3>
                      </div>

                      {count > 0 && (
                        <button
                          type="button"
                          onClick={() => resetSurahCount(activeSurah.id)}
                          className="min-h-[40px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw size={14} />
                          <span>{lm("إعادة التكرار")}</span>
                        </button>
                      )}
                    </div>

                    <div className="p-2.5 sm:p-5 space-y-3.5">
                      {/* Verses Box */}
                      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-blue-500/20 px-3 py-3.5 sm:px-5 sm:py-4 text-center space-y-1.5">
                        {activeSurah.id !== "surah_fatiha" && (
                          <p className="text-xs sm:text-sm font-black text-blue-700 dark:text-blue-300">
                            {lm("بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ")}
                          </p>
                        )}
                        <div className="space-y-0.5">
                          {activeSurah.verses.map((ayah, idx) => (
                            <p
                              key={idx}
                              className={cn(
                                "font-extrabold leading-[1.5] select-text",
                                activeColorMeta.textClass
                              )}
                              style={{
                                fontFamily: activeFontStack,
                                fontSize: kidSettings.fontSize,
                              }}
                            >
                              {renderKidDhikrText(ayah)}
                              {"\u00A0"}
                              <span className="inline-block text-xs font-black text-[#006A4E] dark:text-[#feb10b] tabular-nums whitespace-nowrap">
                                ﴿{idx + 1}﴾
                              </span>
                            </p>
                          ))}
                        </div>
                      </div>

                      {/* Child Meaning & Key Vocabulary */}
                      {kidSettings.showMeanings && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-1.5">
                            <p className="text-xs font-black text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                              <Lightbulb size={15} />
                              <span>{lm("ماذا تعلّمنا السورة؟")}</span>
                            </p>
                            <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 leading-relaxed">
                              {activeSurah.meaningForChild}
                            </p>
                          </div>

                          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-2">
                            <p className="text-xs font-black text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
                              <BookmarkCheck size={15} />
                              <span>{lm("معاني الكلمات الصعبة:")}</span>
                            </p>
                            <ul className="space-y-1.5">
                              {activeSurah.vocabulary.map((v) => (
                                <li
                                  key={v.word}
                                  className="text-xs font-semibold text-slate-700 dark:text-slate-200 leading-relaxed"
                                >
                                  <span className="font-black text-emerald-700 dark:text-emerald-300">
                                    {v.word}:
                                  </span>{" "}
                                  {v.meaning}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}

                      {/* Mini Comprehension Check per Surah */}
                      <div className="rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/60 p-4 space-y-3">
                        <p className="text-xs font-black text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                          <HelpCircle size={15} />
                          <span>
                            {lm("سؤال الفهم السريع: ")}
                            {activeSurah.miniQuestion.prompt}
                          </span>
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {activeSurah.miniQuestion.options.map((opt, idx) => {
                            const answered = chosenMiniOpt !== null;
                            const isCorrect =
                              idx === activeSurah.miniQuestion.correctIndex;
                            const isPicked = chosenMiniOpt === idx;
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => {
                                  triggerHaptic(
                                    isCorrect ? "success" : "light"
                                  );
                                  setSurahMiniAnswer((prev) => ({
                                    ...prev,
                                    [activeSurah.id]: idx,
                                  }));
                                }}
                                className={cn(
                                  "min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold text-start transition-all cursor-pointer",
                                  !answered &&
                                    "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-blue-500 text-slate-800 dark:text-slate-200",
                                  answered &&
                                    isCorrect &&
                                    "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-900 dark:text-emerald-100",
                                  answered &&
                                    isPicked &&
                                    !isCorrect &&
                                    "bg-rose-50 dark:bg-rose-950/60 border-rose-400 text-rose-900 dark:text-rose-100",
                                  answered &&
                                    !isPicked &&
                                    !isCorrect &&
                                    "bg-white/60 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 text-slate-400"
                                )}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {chosenMiniOpt !== null && (
                          <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                            {activeSurah.miniQuestion.feedback}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* 3D Repeat-to-Memorize Action Button */}
                    <button
                      type="button"
                      disabled={isDone}
                      data-testid="kid-surah-repeat"
                      onClick={() =>
                        handleSurahRepeatTap(
                          activeSurah.id,
                          activeSurah.name,
                          activeSurah.repeatTarget
                        )
                      }
                      className={cn(
                        "block w-full relative overflow-hidden transition-all duration-150",
                        isDone
                          ? "bg-emerald-700 text-white cursor-default"
                          : "bg-gradient-to-b from-blue-800 to-blue-950 text-white shadow-[0_5px_0_0_#0f172a] active:shadow-none active:translate-y-[5px] cursor-pointer"
                      )}
                    >
                      {!isDone && (
                        <div
                          className="absolute top-0 right-0 h-full bg-[#feb10b]/25 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      )}
                      <div className="relative z-10 flex items-center justify-between px-5 py-3.5">
                        <span className="font-black text-xs sm:text-sm flex items-center gap-2">
                          {isDone ? (
                            <CheckCircle2
                              size={18}
                              className="text-[#feb10b]"
                            />
                          ) : (
                            <Star size={17} className="text-[#feb10b]" />
                          )}
                          <span>
                            {isDone
                              ? lm("ما شاء الله! أتممت ترديد وحفظ هذه السورة")
                              : lm(
                                  "ردّد السورة الآن لتثبيت الحفظ ({{value0}} متبقي · +20 ★)",
                                  { value0: activeSurah.repeatTarget - count }
                                )}
                          </span>
                        </span>
                        <span className="px-3 py-1 rounded-xl bg-black/25 text-white font-black text-xs sm:text-sm tabular-nums">
                          {count} / {activeSurah.repeatTarget}
                        </span>
                      </div>
                    </button>
                  </article>
                );
              })()}
            </section>
          </div>
        )}

        {/* TAB 1: DAILY ADHKAR WITH KID-FRIENDLY COLORFUL CATEGORIES & INTERACTIVE KID TASBIH */}
        {activeTab === "adhkar" && (
          <div className="space-y-4">
            {/* NEW Colorful Interactive Kid Tasbih Pad (المسبحة الملونة للمسلم الصغير) */}
            <section className="w-full rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-2 sm:p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className={cn(
                      "w-10 h-10 rounded-xl bg-gradient-to-br text-white flex items-center justify-center shrink-0",
                      activeTasbih.activeGrad
                    )}
                  >
                    <Sparkles size={19} />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                      {lm("المسبحة الذكية الملونة للمسلم الصغير")}
                    </h2>
                    <p className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {lm("أكمل 10 تسبيحات لتربح +5 نجوم · مجموع تسبيحك: ")}
                      {progress.kidTasbihTotal}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {KID_TASBIH_PHRASES.map((tp) => {
                  const picked = tp.id === activeTasbih.id;
                  return (
                    <button
                      key={tp.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic("light");
                        setActiveTasbihId(tp.id);
                      }}
                      className={cn(
                        "min-h-[40px] px-3.5 rounded-xl border text-xs font-black transition-all cursor-pointer whitespace-nowrap shrink-0",
                        picked
                          ? tp.chipBg
                          : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                      )}
                    >
                      {tp.phrase}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70 p-3.5">
                <div className="space-y-1.5 min-w-0">
                  <p
                    className={cn(
                      "text-lg sm:text-xl font-black",
                      activeTasbih.ringText
                    )}
                    style={{ fontFamily: activeFontStack }}
                  >
                    {activeTasbih.phrase}
                  </p>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {activeTasbih.meaning}
                  </p>
                  <div
                    className="flex items-center gap-1 pt-0.5"
                    aria-label={lm("التقدم: {{value0}} من 10", {
                      value0: tasbihRoundCount,
                    })}
                  >
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((dotIdx) => (
                      <span
                        key={dotIdx}
                        className={cn(
                          "w-5 h-5 rounded-full flex items-center justify-center transition-all",
                          dotIdx < tasbihRoundCount
                            ? "bg-[#feb10b] text-[#021810] scale-105"
                            : "bg-slate-200 dark:bg-slate-700 text-slate-400"
                        )}
                      >
                        <Star
                          size={10}
                          className={
                            dotIdx < tasbihRoundCount ? "fill-current" : ""
                          }
                        />
                      </span>
                    ))}
                  </div>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  data-testid="kid-tasbih-tap" onClick={handleKidTasbihTap}
                  className={cn(
                    "min-h-[54px] px-5 rounded-2xl bg-gradient-to-r text-white font-black text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer shrink-0 tabular-nums",
                    activeTasbih.activeGrad
                  )}
                >
                  <Sparkles size={18} className="text-[#feb10b]" />
                  <span>
                    {lm("سبّح الآن (")}
                    {tasbihRoundCount} / 10)
                  </span>
                </motion.button>
              </div>
            </section>

            <section className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
                <h2 className="text-xs sm:text-sm font-black text-slate-700 dark:text-slate-200">
                  {lm("اختر التصنيف للوصول السريع:")}
                </h2>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic("light");
                      setOnlyFavorites((f) => !f);
                      setFlashcardIndex(0);
                      setIsCardFlipped(false);
                    }}
                    className={cn(
                      "min-h-[40px] px-3 rounded-xl text-xs font-black border flex items-center gap-1.5 transition-all cursor-pointer shrink-0 tabular-nums",
                      onlyFavorites
                        ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                        : "bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/70 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    )}
                  >
                    <Heart
                      size={14}
                      className={onlyFavorites ? "fill-current" : ""}
                    />
                    <span>
                      {lm("مفضلتي (")}
                      {progress.favoriteDhikrIds.length})
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFlashcardMode((m) => !m);
                      setIsCardFlipped(false);
                    }}
                    className={cn(
                      "min-h-[40px] px-3.5 rounded-xl text-xs font-black border flex items-center gap-1.5 transition-all cursor-pointer shrink-0",
                      flashcardMode
                        ? "bg-[#04281b] text-[#feb10b] border-[#feb10b]/60"
                        : "bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                    )}
                  >
                    <Layers size={15} />
                    <span>
                      {flashcardMode
                        ? lm("عرض كل البطاقات")
                        : lm("بطاقات التحدي والقلب")}
                    </span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {KID_CATEGORIES.map((cat) => {
                  const isActive =
                    selectedSituation === cat.id && !onlyFavorites;
                  const count =
                    cat.id === "all"
                      ? KID_ADHKAR.length
                      : KID_ADHKAR.filter((i) => i.situation === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic("light");
                        setOnlyFavorites(false);
                        setSelectedSituation(cat.id);
                        setFlashcardIndex(0);
                        setIsCardFlipped(false);
                      }}
                      className={cn(
                        "min-h-[68px] p-2.5 rounded-2xl border text-start flex items-center gap-2.5 transition-all cursor-pointer",
                        isActive
                          ? cn(
                              "shadow-sm ring-1 ring-emerald-500/20",
                              cat.activeBorder
                            )
                          : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700"
                      )}
                    >
                      <div
                        className={cn(
                          "w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center shrink-0 shadow-sm",
                          cat.iconBg
                        )}
                      >
                        {cat.icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-snug">
                          {cat.label}
                        </p>
                        <p
                          className={cn(
                            "text-[11px] font-bold leading-snug tabular-nums",
                            cat.badgeText
                          )}
                        >
                          {cat.shortDesc} · {count}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Quick Search */}
              <div className="relative">
                <Search
                  size={17}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setFlashcardIndex(0);
                  }}
                  placeholder={lm(
                    "ابحث عن ذكر معيّن (النوم، الطعام، اللباس، المدرسة، الامتحان...)"
                  )}
                  className="w-full min-h-[44px] pr-10 pl-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/35"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    title={lm("مسح البحث")}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </section>

            {filteredDhikr.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-8 text-center space-y-2.5">
                <p className="text-sm font-black text-slate-800 dark:text-white">
                  {onlyFavorites
                    ? lm(
                        "لم تُضف أذكاراً إلى مفضلتك بعد — اضغط أيقونة القلب على أي ذكر"
                      )
                    : lm("لا توجد أذكار مطابقة للبحث الحالي")}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setOnlyFavorites(false);
                    setSearchQuery("");
                    setSelectedSituation("all");
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-black cursor-pointer"
                >
                  {lm("عرض جميع الأذكار")}
                </button>
              </div>
            ) : flashcardMode && activeFlashcard ? (
              <section className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-black text-slate-500 dark:text-slate-400 tabular-nums">
                    {lm("بطاقة ")}
                    {safeFlashIndex + 1} {lm(" من ")}
                    {filteredDhikr.length}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safeFlashIndex === 0}
                      onClick={() => {
                        setFlashcardIndex((i) => Math.max(0, i - 1));
                        setIsCardFlipped(false);
                      }}
                      className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronRight size={16} />
                      <span>{lm("السابق")}</span>
                    </button>
                    <button
                      type="button"
                      disabled={safeFlashIndex >= filteredDhikr.length - 1}
                      onClick={() => {
                        setFlashcardIndex((i) =>
                          Math.min(filteredDhikr.length - 1, i + 1)
                        );
                        setIsCardFlipped(false);
                      }}
                      className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                    >
                      <span>{lm("التالي")}</span>
                      <ChevronLeft size={16} />
                    </button>
                  </div>
                </div>

                {(() => {
                  const count = progress.dhikrCounts[activeFlashcard.id] || 0;
                  const isDone = count >= activeFlashcard.targetCount;
                  const pct = Math.min(
                    100,
                    Math.round((count / activeFlashcard.targetCount) * 100)
                  );
                  const catMeta = getCategoryMeta(activeFlashcard.situation);

                  return (
                    <div className="rounded-3xl bg-[#FAF9F6] dark:bg-slate-900 border border-emerald-500/25 dark:border-emerald-700/40 shadow-md overflow-hidden">
                      <div className="px-5 py-3 bg-emerald-950/5 dark:bg-emerald-950/50 border-b border-emerald-500/15 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-xs font-black text-slate-800 dark:text-emerald-200">
                          <span
                            className={cn(
                              "w-7 h-7 rounded-lg bg-gradient-to-br flex items-center justify-center",
                              catMeta.iconBg
                            )}
                          >
                            {catMeta.icon}
                          </span>
                          <span>{activeFlashcard.title}</span>
                        </span>
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                          {activeFlashcard.repeatLabel}
                        </span>
                      </div>

                      <div className="p-6 sm:p-8 text-center space-y-5">
                        {!isCardFlipped ? (
                          <div className="py-6 space-y-4">
                            <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-700 dark:text-emerald-300">
                              <HelpCircle size={15} />
                              <span>{lm("اختبر ذاكرتك يا بطل")}</span>
                            </span>
                            <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-relaxed">
                              {lm("ماذا نقول ")}
                              {activeFlashcard.whenToSay}
                              {lm("؟")}
                            </h3>
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic("light");
                                setIsCardFlipped(true);
                              }}
                              className="min-h-[48px] px-6 rounded-2xl bg-[#006A4E] hover:bg-[#00523C] text-white font-black text-sm inline-flex items-center gap-2 shadow-sm cursor-pointer"
                            >
                              <Eye size={18} />
                              <span>{lm("اكشف الإجابة والذكر")}</span>
                            </button>
                          </div>
                        ) : (
                          <motion.div
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="space-y-4"
                          >
                            <p className="text-xs font-bold text-teal-700 dark:text-teal-300">
                              {lm("متى أقوله؟ ")}
                              {activeFlashcard.whenToSay}
                            </p>
                            <div
                              className="py-4 px-4 rounded-2xl bg-white dark:bg-slate-800/60 border border-emerald-500/20 flex flex-wrap items-center justify-center content-center min-h-[110px]"
                              style={{ flexWrap: "wrap" }}
                            >
                              <p
                                className={cn(
                                  "font-extrabold w-full",
                                  activeColorMeta.textClass
                                )}
                                style={{
                                  fontFamily: activeFontStack,
                                  fontSize: `calc(${kidSettings.fontSize} + 2px)`,
                                  lineHeight: "1.45",
                                }}
                              >
                                {renderKidDhikrText(activeFlashcard.text)}
                              </p>
                            </div>
                            {kidSettings.showMeanings && (
                              <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed flex items-start justify-center gap-1.5">
                                <Lightbulb
                                  size={16}
                                  className="text-amber-500 shrink-0 mt-0.5"
                                />
                                <span>{activeFlashcard.meaningForChild}</span>
                              </p>
                            )}
                            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setIsCardFlipped(false)}
                                className="min-h-[44px] px-4 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                              >
                                {lm("إخفاء لإعادة الاختبار")}
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDhikrTap(activeFlashcard)}
                        disabled={isDone}
                        className={cn(
                          "block w-full relative overflow-hidden transition-all duration-200",
                          isDone
                            ? "bg-emerald-700 text-white cursor-default"
                            : "bg-gradient-to-b from-[#006A4E] to-[#00523C] text-white shadow-[0_5px_0_0_#003B2C] active:shadow-none active:translate-y-[5px] cursor-pointer"
                        )}
                      >
                        {!isDone && (
                          <div
                            className="absolute top-0 right-0 h-full bg-[#feb10b]/25 transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        )}
                        <div className="relative z-10 flex items-center justify-between px-5 py-3.5">
                          <span className="font-black text-sm sm:text-base flex items-center gap-2">
                            {isDone ? (
                              <CheckCircle2
                                size={19}
                                className="text-[#feb10b]"
                              />
                            ) : (
                              <Sparkles size={18} className="text-[#feb10b]" />
                            )}
                            <span>
                              {isDone
                                ? lm("أحسنت! أتممت هذا الذكر")
                                : count === 0
                                ? lm("اضغط للترديد والحفظ (+10 ★)")
                                : lm("باقي {{value0}}", {
                                    value0: activeFlashcard.targetCount - count,
                                  })}
                            </span>
                          </span>
                          <span className="px-3 py-1 rounded-xl bg-black/25 text-white font-black text-sm tabular-nums">
                            {count} / {activeFlashcard.targetCount}
                          </span>
                        </div>
                      </button>
                    </div>
                  );
                })()}
              </section>
            ) : (
              /* Signature Full-Width Responsive Dhikr Cards with flex-wrap and controlled content height */
              <section
                className="flex flex-wrap gap-3.5 w-full"
                style={{ flexWrap: "wrap" }}
              >
                {filteredDhikr.map((item) => {
                  const count = progress.dhikrCounts[item.id] || 0;
                  const isDone = count >= item.targetCount;
                  const isMastered = progress.masteredDhikrIds.includes(
                    item.id
                  );
                  const isPulsing = pulsingId === item.id;
                  const pct = Math.min(
                    100,
                    Math.round((count / item.targetCount) * 100)
                  );
                  const catMeta = getCategoryMeta(item.situation);

                  return (
                    <article
                      key={item.id}
                      className={cn(
                        "w-full md:w-[calc(50%-0.4375rem)] flex-initial rounded-2xl bg-[#FAF9F6] dark:bg-slate-900 border flex flex-col justify-between overflow-hidden shadow-sm transition-all",
                        isDone
                          ? "border-emerald-500/60 dark:border-emerald-600/70"
                          : "border-emerald-600/20 dark:border-slate-800"
                      )}
                    >
                      {/* Card Header */}
                      <div className="px-3.5 sm:px-5 py-3 bg-emerald-950/[0.04] dark:bg-slate-800/70 border-b border-black/[0.05] dark:border-white/[0.06] flex items-start justify-between gap-2">
                        <div className="min-w-0 flex items-start gap-2.5 flex-1">
                          <span
                            className={cn(
                              "w-9 h-9 rounded-xl bg-gradient-to-br flex items-center justify-center shrink-0 shadow-xs mt-0.5",
                              catMeta.iconBg
                            )}
                          >
                            {catMeta.icon}
                          </span>
                          <div className="min-w-0 flex-1">
                            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug flex items-center flex-wrap gap-1.5">
                              <span>{item.title}</span>
                              {isMastered && (
                                <Star
                                  size={14}
                                  className="fill-[#feb10b] text-[#feb10b] shrink-0"
                                />
                              )}
                            </h3>
                            <p className="text-xs sm:text-sm font-bold text-teal-700 dark:text-teal-300 leading-relaxed mt-0.5">
                              {item.whenToSay}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              toggleFavoriteKidDhikr(item.id, item.title)
                            }
                            className={cn(
                              "w-10 h-10 rounded-xl flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer transition-colors",
                              progress.favoriteDhikrIds.includes(item.id)
                                ? "text-rose-500"
                                : "text-slate-400 hover:text-rose-500"
                            )}
                            title={
                              progress.favoriteDhikrIds.includes(item.id)
                                ? lm("إزالة من مفضلتي")
                                : lm("إضافة إلى مفضلتي")
                            }
                          >
                            <Heart
                              size={16}
                              className={
                                progress.favoriteDhikrIds.includes(item.id)
                                  ? "fill-current"
                                  : ""
                              }
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => copyTextToClipboard(item.text)}
                            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                            title={lm("نسخ")}
                          >
                            <Copy size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleShareKidDhikr(item)}
                            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                            title={lm("مشاركة")}
                          >
                            <Share2 size={16} />
                          </button>
                          {count > 0 && (
                            <button
                              type="button"
                              onClick={() => resetSingleDhikrCount(item.id)}
                              className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                              title={lm("إعادة العد")}
                            >
                              <RotateCcw size={16} />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Card Body with flex-wrap and controlled content height to eliminate extra whitespace between lines */}
                      <div
                        className="px-3.5 sm:px-6 py-3.5 flex flex-wrap items-center justify-center content-center text-center min-h-[112px] sm:min-h-[120px] flex-1"
                        style={{ flexWrap: "wrap" }}
                      >
                        <p
                          className={cn(
                            "font-extrabold select-text w-full",
                            activeColorMeta.textClass
                          )}
                          style={{
                            fontFamily: activeFontStack,
                            fontSize: kidSettings.fontSize,
                            lineHeight: "1.45",
                          }}
                        >
                          {renderKidDhikrText(item.text)}
                        </p>
                      </div>

                      {/* Lesson Strip */}
                      {kidSettings.showMeanings && (
                        <div className="px-3.5 sm:px-5 py-3 border-t border-black/[0.05] dark:border-white/[0.06] flex items-start gap-2 bg-white/50 dark:bg-slate-950/30">
                          <Lightbulb
                            size={17}
                            className="text-amber-500 shrink-0 mt-0.5"
                          />
                          <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 leading-relaxed">
                            {item.meaningForChild}
                          </p>
                        </div>
                      )}

                      {/* Tactile 3D Progress Button */}
                      <motion.button
                        type="button"
                        animate={
                          isPulsing
                            ? { scale: [1, 0.985, 1.01, 1] }
                            : { scale: 1 }
                        }
                        transition={{ duration: 0.22 }}
                        data-testid={`kid-dhikr-${item.id}`}
                        onClick={() => handleDhikrTap(item)}
                        disabled={isDone}
                        className={cn(
                          "block w-full relative overflow-hidden transition-all duration-150",
                          isDone
                            ? "bg-emerald-700 text-white cursor-default"
                            : "bg-gradient-to-b from-[#006A4E] to-[#00523C] text-white shadow-[0_5px_0_0_#003B2C] active:shadow-none active:translate-y-[5px] cursor-pointer"
                        )}
                      >
                        {!isDone && (
                          <div
                            className="absolute top-0 right-0 h-full bg-[#feb10b]/25 transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        )}
                        <div className="relative z-10 flex items-center justify-between px-4 sm:px-5 py-3.5">
                          <span className="font-black text-sm sm:text-base flex items-center gap-2">
                            {isDone ? (
                              <CheckCircle2
                                size={19}
                                className="text-[#feb10b]"
                              />
                            ) : (
                              <Star size={17} className="text-[#feb10b]" />
                            )}
                            <span>
                              {isDone
                                ? lm("أحسنت! أتممت الذكر")
                                : count === 0
                                ? lm("اضغط للترديد ({{value0}})", {
                                    value0: item.repeatLabel,
                                  })
                                : lm("باقي {{value0}}", {
                                    value0: item.targetCount - count,
                                  })}
                            </span>
                          </span>

                          <div className="flex items-center gap-1 px-3 py-1 rounded-xl bg-black/25 text-white font-black text-sm sm:text-base tabular-nums">
                            <span>{count}</span>
                            <span className="opacity-80">
                              / {item.targetCount}
                            </span>
                          </div>
                        </div>
                      </motion.button>
                    </article>
                  );
                })}
              </section>
            )}
          </div>
        )}

        {/* TAB 2: SALAH STEP-BY-STEP CLASSROOM, DAILY 5-PRAYER TRACKER & WUDU GUIDE */}
        {activeTab === "salah_wudu" && (
          <div className="space-y-6">
            {/* 1. Interactive 5 Prayers Rakat Table & Detailed Explanation (At the Top) */}
            <section className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 sm:p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <MoonStar size={20} />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                      {lm("جدول الصلوات الخمس وعدد ركعاتها")}
                    </h2>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {lm(
                        "اضغط على أي صلاة لعرض ركعاتها، وقتها، وشرح كيفية أدائها وفضلها"
                      )}
                    </p>
                  </div>
                </div>

                <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-black bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
                  <Sparkles size={13} className="text-[#feb10b]" />
                  <span>
                    {lm("الصلاة المعروضة: ")}
                    {selectedPrayer.name}
                  </span>
                </span>
              </div>

              {/* 5 Prayers Cards Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {PRAYER_RAKATS.map((pr, idx) => {
                  const isSelected = selectedPrayerIndex === idx;
                  return (
                    <button
                      key={idx}
                      data-testid={`kid-prayer-lesson-${idx}`}
                      type="button"
                      onClick={() => {
                        triggerHaptic("light");
                        setSelectedPrayerIndex(idx);
                      }}
                      className={cn(
                        "rounded-2xl bg-gradient-to-br text-white p-3.5 sm:p-4 text-center space-y-1 shadow-sm transition-all cursor-pointer relative",
                        pr.accent,
                        idx === 4 && "col-span-2 sm:col-span-1",
                        isSelected
                          ? "ring-4 ring-[#feb10b] scale-[1.02] shadow-md z-10"
                          : "opacity-90 hover:opacity-100 hover:scale-[1.01]"
                      )}
                    >
                      {isSelected && (
                        <div className="absolute -top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#feb10b] text-[#021810] text-[10px] font-black flex items-center gap-0.5 shadow-xs whitespace-nowrap">
                          <Check size={11} strokeWidth={3} />
                          <span>{lm("المختارة")}</span>
                        </div>
                      )}
                      <h3 className="text-base sm:text-lg font-black leading-tight">
                        {pr.name}
                      </h3>
                      <p className="text-sm sm:text-base font-black text-[#feb10b]">
                        {pr.rakats}
                      </p>
                      <p className="text-[11px] sm:text-xs font-bold text-white/90 leading-tight">
                        {pr.time}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Detailed Explanation Panel Shown Directly Below the Cards */}
              <AnimatePresence mode="wait">
                {selectedPrayer && (
                  <motion.div
                    key={selectedPrayer.name}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="rounded-2xl sm:rounded-3xl bg-slate-50 dark:bg-slate-800/60 border-2 border-emerald-500/40 dark:border-emerald-600/40 p-4 sm:p-5 space-y-3.5 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-slate-200/80 dark:border-slate-700/80">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={cn(
                            "w-10 h-10 rounded-xl bg-gradient-to-br text-white flex items-center justify-center font-black text-sm shadow-xs",
                            selectedPrayer.accent
                          )}
                        >
                          {selectedPrayer.name[0]}
                        </div>
                        <div>
                          <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                            <span>
                              {lm("شرح صلاة ")}
                              {selectedPrayer.name}
                            </span>
                            <span className="text-xs font-bold px-2.5 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-200">
                              {selectedPrayer.type}
                            </span>
                          </h3>
                          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                            {selectedPrayer.detailedTime}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black px-3 py-1.5 rounded-xl bg-[#feb10b] text-[#021810] shadow-2xs tabular-nums">
                          {selectedPrayer.rakats}
                        </span>
                      </div>
                    </div>

                    {/* Educational explanation content */}
                    <div className="space-y-2.5">
                      <div className="rounded-xl bg-white dark:bg-slate-900 p-3.5 sm:p-4 border border-slate-200/70 dark:border-slate-800 space-y-1.5">
                        <p className="text-xs font-black text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                          <BookOpen size={15} />
                          <span>
                            {lm("كيفية أدائها وفضلها للمسلم الصغير:")}
                          </span>
                        </p>
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 leading-relaxed">
                          {selectedPrayer.explanation}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {/* Sunnah Rawatib */}
                        <div className="rounded-xl bg-teal-50/70 dark:bg-teal-950/30 p-3 sm:p-3.5 border border-teal-200/70 dark:border-teal-800/60 space-y-1">
                          <p className="text-xs font-black text-teal-800 dark:text-teal-300 flex items-center gap-1.5">
                            <Sparkles size={14} className="text-[#feb10b]" />
                            <span>{lm("السُّنّة الراتبة:")}</span>
                          </p>
                          <p className="text-xs sm:text-sm font-bold text-teal-900 dark:text-teal-100 leading-relaxed">
                            {selectedPrayer.sunnah}
                          </p>
                        </div>

                        {/* Practical Kid Tip */}
                        <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 p-3 sm:p-3.5 border border-amber-200/70 dark:border-amber-800/60 space-y-1">
                          <p className="text-xs font-black text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                            <Lightbulb size={14} className="text-amber-500" />
                            <span>{lm("نصيحة للمسلم الصغير:")}</span>
                          </p>
                          <p className="text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-100 leading-relaxed">
                            {selectedPrayer.kidTip}
                          </p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>

            {/* Kids Daily 5 Prayers Tracker */}
            <section className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-2.5 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center shadow-sm">
                    <Flame size={22} />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                      {lm("متتبع صلواتي الخمس اليوم")}
                    </h2>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {lm(
                        "اضغط على كل صلاة أتممتها لتجمع النجوم وتحقق «اليوم الذهبي»"
                      )}
                    </p>
                  </div>
                </div>

                <div className="text-xs font-black text-amber-700 dark:text-amber-300 tabular-nums">
                  {lm("الأيام الذهبية: ")}
                  {goldenPrayerDaysCount} {lm(" · صلوات اليوم: ")}
                  {todayPrayers.length} / 5
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {DAILY_FIVE_PRAYERS.map((pr) => {
                  const checked = todayPrayers.includes(pr.id);
                  return (
                    <button
                      key={pr.id}
                      type="button"
                      data-testid={`kid-prayer-${pr.id}`}
                      onClick={() => toggleTodayPrayer(pr.id, pr.name)}
                      className={cn(
                        "min-h-[112px] p-3.5 rounded-2xl border flex flex-col items-center justify-between text-center transition-all cursor-pointer",
                        checked
                          ? "bg-emerald-50/90 dark:bg-emerald-950/50 border-emerald-500 ring-1 ring-emerald-500/25"
                          : "bg-slate-50 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700 hover:border-emerald-400"
                      )}
                    >
                      <div
                        className={cn(
                          "w-10 h-10 rounded-xl bg-gradient-to-br text-white flex items-center justify-center shadow-xs",
                          pr.gradient
                        )}
                      >
                        {checked ? <Check size={20} /> : <MoonStar size={18} />}
                      </div>
                      <div>
                        <p className="text-sm font-black text-slate-900 dark:text-white">
                          {pr.name}
                        </p>
                        <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                          {pr.rakats} · {pr.time}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "text-[11px] font-black",
                          checked
                            ? "text-emerald-700 dark:text-emerald-300"
                            : "text-slate-400 dark:text-slate-500"
                        )}
                      >
                        {checked ? lm("صليت (+5 ★)") : lm("اضغط للتأكيد")}
                      </span>
                    </button>
                  );
                })}
              </div>

              {todayPrayers.length >= 5 && (
                <div className="rounded-2xl bg-gradient-to-r from-amber-500/15 via-emerald-500/15 to-amber-500/15 border border-amber-400/50 p-3.5 flex items-center justify-center gap-2 text-xs sm:text-sm font-black text-amber-800 dark:text-amber-200">
                  <Trophy size={18} className="text-amber-500 shrink-0" />
                  <span>
                    {lm(
                      "ما شاء الله! حقّقت اليوم الذهبي الكامل بإتمام الصلوات الخمس في وقتها"
                    )}
                  </span>
                </div>
              )}
            </section>

            {/* NEW Interactive 10-Step Salah Classroom (كيف أصلّي خطوة بخطوة) */}
            <section className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-2.5 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 flex items-center justify-center">
                    <Compass size={20} />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                      {lm("كيف أصلّي خطوة بخطوة؟ (دليل الصلاة الكامل)")}
                    </h2>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {lm("تعلّم حركات الصلاة وأذكارها بالتسلسل الصحيح (")}
                      {progress.checkedSalahStepIds.length} /{" "}
                      {SALAH_STEPS.length})
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 w-full">
                {SALAH_STEPS.map((ss) => {
                  const checked = progress.checkedSalahStepIds.includes(ss.id);
                  return (
                    <button
                      key={ss.id}
                      type="button"
                      onClick={() => toggleSalahStep(ss.id)}
                      className={cn(
                        "w-full text-start rounded-2xl sm:rounded-3xl p-4 sm:p-5 border flex flex-col justify-between gap-3.5 transition-all cursor-pointer shadow-xs",
                        checked
                          ? "bg-blue-50/90 dark:bg-blue-950/45 border-blue-500 ring-1 ring-blue-500/25"
                          : "bg-[#FAF9F6] dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-blue-400 hover:shadow-sm"
                      )}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start gap-3">
                          <span
                            className={cn(
                              "w-11 h-11 rounded-2xl flex items-center justify-center font-black text-sm shrink-0 shadow-xs tabular-nums",
                              checked
                                ? "bg-blue-600 text-white"
                                : "bg-gradient-to-br from-blue-900 to-slate-950 text-[#feb10b] border border-blue-400/30"
                            )}
                          >
                            {checked ? (
                              <Check size={20} strokeWidth={3} />
                            ) : (
                              ss.step
                            )}
                          </span>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug">
                                {ss.title}
                              </h3>
                              <span className="px-2.5 py-1 rounded-xl text-xs font-black bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60 shrink-0">
                                {ss.repeatHint}
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm font-bold text-teal-700 dark:text-teal-300 leading-relaxed flex items-center gap-1.5">
                              <Compass
                                size={14}
                                className="text-teal-600 shrink-0"
                              />
                              <span>{ss.postureHint}</span>
                            </p>
                          </div>
                        </div>

                        {/* What to Say / Dhikr Box */}
                        <div className="rounded-2xl bg-white dark:bg-slate-800/80 border-2 border-blue-400/35 dark:border-blue-700/50 p-4 text-center shadow-2xs space-y-1.5">
                          <span className="text-[11px] sm:text-xs font-black text-blue-700 dark:text-blue-300 flex items-center justify-center gap-1.5">
                            <Sparkles size={14} className="text-[#feb10b]" />
                            <span>{lm("ماذا نقول في هذه الخطوة:")}</span>
                          </span>
                          <p
                            className={cn(
                              "text-base sm:text-lg font-black leading-relaxed select-text",
                              activeColorMeta.textClass
                            )}
                            style={{
                              fontFamily: activeFontStack,
                              fontSize: kidSettings.fontSize,
                            }}
                          >
                            {renderKidDhikrText(ss.dhikrText)}
                          </p>
                        </div>

                        {/* Full Detailed Explanation Box */}
                        <div className="rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 p-3.5 sm:p-4 border border-blue-200/70 dark:border-blue-800/60 space-y-1">
                          <div className="flex items-center gap-1.5 text-xs font-black text-blue-900 dark:text-blue-300">
                            <BookOpen
                              size={15}
                              className="text-blue-600 dark:text-blue-400 shrink-0"
                            />
                            <span>{lm("الشرح والتفصيل الكامل للخطوة:")}</span>
                          </div>
                          <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 leading-relaxed">
                            {ss.explanation}
                          </p>
                        </div>
                      </div>

                      {/* Bottom Completion Status Bar */}
                      <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800/80 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                          {checked
                            ? lm("تم تعلّم هذه الخطوة بنجاح")
                            : lm("اضغط على البطاقة لتأكيد إتقانها")}
                        </span>
                        <span
                          className={cn(
                            "px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-colors shadow-2xs",
                            checked
                              ? "bg-emerald-600 text-white"
                              : "bg-blue-600 hover:bg-blue-700 text-white"
                          )}
                        >
                          {checked ? (
                            <CheckCircle2 size={16} />
                          ) : (
                            <Star size={15} className="text-[#feb10b]" />
                          )}
                          <span>
                            {checked
                              ? lm("مُتقنة (+5 ★)")
                              : lm("تأكيد الإتقان")}
                          </span>
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Interactive Step-by-Step Wudu */}
            <section className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-2.5 sm:p-5 space-y-3.5">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center">
                  <Droplets size={20} />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                    {lm("كيف أتوضأ خطوة بخطوة؟")}
                  </h2>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                    {lm("اضغط على كل خطوة بعد تعلّمها لتجمع النجوم (")}
                    {progress.checkedWuduStepIds.length} / {WUDU_STEPS.length})
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 w-full">
                {WUDU_STEPS.map((ws) => {
                  const checked = progress.checkedWuduStepIds.includes(ws.id);
                  return (
                    <button
                      key={ws.id}
                      type="button"
                      onClick={() => toggleWuduStep(ws.id)}
                      className={cn(
                        "text-start rounded-2xl p-3.5 sm:p-4 border flex items-start justify-between gap-3 transition-all cursor-pointer",
                        checked
                          ? "bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-700"
                          : "bg-slate-50 dark:bg-slate-800/50 border-slate-200/70 dark:border-slate-700/70 hover:border-emerald-400"
                      )}
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <span
                          className={cn(
                            "w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black shrink-0 tabular-nums",
                            checked
                              ? "bg-emerald-600 text-white"
                              : "bg-[#006A4E] text-[#feb10b]"
                          )}
                        >
                          {checked ? <Check size={16} /> : ws.step}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm font-black text-slate-900 dark:text-white">
                              {ws.title}
                            </h3>
                            <span className="text-[11px] font-bold text-teal-700 dark:text-teal-300">
                              {ws.countHint}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                            {ws.detail}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: KIDS AQEEDAH & TAWHEED (الأصول الثلاثة ومبادئ العقيدة والتوحيد للأطفال) */}
        {activeTab === "creed" && (
          <div className="space-y-5 w-full min-w-0">
            {/* Aqeedah School Banner + Three Fundamentals Interactive Explorer */}
            {(() => {
              const activeFundamental =
                THREE_FUNDAMENTALS_KIDS.find(
                  (f) => f.id === activeFundamentalId
                ) || THREE_FUNDAMENTALS_KIDS[0];
              const isFundamentalDone = progress.learnedAqeedahIds.includes(
                activeFundamental.id
              );
              const selectedCheckAnswer =
                fundamentalCheckAnswers[activeFundamental.id] ?? null;
              const learnedThreeCount = THREE_FUNDAMENTALS_KIDS.filter((f) =>
                progress.learnedAqeedahIds.includes(f.id)
              ).length;

              return (
                <section className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 sm:p-5 space-y-4">
                  {/* Top Header & Progress */}
                  <div className="rounded-2xl bg-gradient-to-br from-violet-700 via-indigo-800 to-slate-900 p-4 sm:p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 relative overflow-hidden">
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 opacity-15 mix-blend-overlay pointer-events-none"
                      style={{
                        backgroundImage: "url('/images/arabesque.png')",
                      }}
                    />
                    <div className="relative z-10 flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-2xl bg-white/15 border border-[#feb10b]/60 text-[#feb10b] flex items-center justify-center shrink-0">
                        <ShieldCheck size={24} />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[11px] font-black text-[#feb10b]">
                          {lm("أساس المسلم الصغير · العقيدة الصحيحة")}
                        </span>
                        <h2 className="text-base sm:text-xl font-black text-white leading-snug">
                          {lm("الأصول الثلاثة الميسّرة للأطفال")}
                        </h2>
                        <p className="text-xs font-semibold text-indigo-100/90 mt-0.5">
                          {lm(
                            "الأسئلة الثلاثة العظيمة التي يحبها كل مسلم صغير: من ربك؟ ما دينك؟ من نبيك؟"
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="relative z-10 bg-black/25 rounded-2xl px-3.5 py-2.5 border border-white/15 shrink-0 flex items-center justify-between sm:flex-col sm:items-end gap-1 tabular-nums">
                      <span className="text-[11px] font-bold text-indigo-100">
                        {lm("إتقان الأصول الثلاثة")}
                      </span>
                      <span className="text-sm sm:text-base font-black text-[#feb10b]">
                        {learnedThreeCount} / {THREE_FUNDAMENTALS_KIDS.length}{" "}
                        {lm(" أصول")}
                      </span>
                    </div>
                  </div>

                  {/* Interactive 3-Card Selector for الأصول الثلاثة */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full">
                    {THREE_FUNDAMENTALS_KIDS.map((tf) => {
                      const active = tf.id === activeFundamental.id;
                      const learned = progress.learnedAqeedahIds.includes(
                        tf.id
                      );
                      return (
                        <button
                          key={tf.id}
                          type="button"
                          onClick={() => {
                            triggerHaptic("light");
                            setActiveFundamentalId(tf.id);
                          }}
                          className={cn(
                            "w-full min-w-0 rounded-2xl p-3 sm:p-3.5 border text-start flex items-center justify-between gap-2.5 transition-all cursor-pointer",
                            active
                              ? cn(
                                  "bg-gradient-to-br text-white border-transparent shadow-md",
                                  tf.accentGradient
                                )
                              : learned
                              ? "bg-emerald-50/85 dark:bg-emerald-950/35 border-emerald-400 dark:border-emerald-700 text-slate-900 dark:text-white"
                              : "bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700 hover:border-indigo-400 text-slate-900 dark:text-white"
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={cn(
                                "w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center shrink-0 tabular-nums",
                                active
                                  ? "bg-white/20 text-[#feb10b]"
                                  : learned
                                  ? "bg-emerald-600 text-white"
                                  : "bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300"
                              )}
                            >
                              {learned ? (
                                <Check size={15} strokeWidth={3} />
                              ) : (
                                tf.number
                              )}
                            </span>
                            <div className="min-w-0">
                              <p
                                className={cn(
                                  "text-[11px] font-black",
                                  active
                                    ? "text-[#feb10b]"
                                    : "text-indigo-700 dark:text-indigo-300"
                                )}
                              >
                                {tf.questionPrompt}
                              </p>
                              <p className="text-xs sm:text-sm font-black truncate">
                                {tf.title}
                              </p>
                            </div>
                          </div>
                          {learned && !active && (
                            <CheckCircle2
                              size={17}
                              className="text-emerald-600 dark:text-emerald-400 shrink-0"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Principle Interactive Learning Card */}
                  <article className="rounded-2xl sm:rounded-3xl bg-[#FAF9F6] dark:bg-slate-950/70 border border-slate-200/90 dark:border-slate-800 overflow-hidden">
                    <div
                      className={cn(
                        "p-4 sm:p-5 bg-gradient-to-r text-white flex flex-wrap items-center justify-between gap-3",
                        activeFundamental.accentGradient
                      )}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#feb10b]">
                          <Sparkles size={14} />
                          <span>
                            {lm("السؤال ")}
                            {activeFundamental.number}:{" "}
                            {activeFundamental.questionPrompt}
                          </span>
                        </span>
                        <h3 className="text-base sm:text-xl font-black text-white leading-snug">
                          {activeFundamental.title}
                        </h3>
                      </div>
                      <span className="w-10 h-10 rounded-2xl bg-black/25 border border-white/20 text-[#feb10b] font-black text-base flex items-center justify-center shrink-0 tabular-nums">
                        {activeFundamental.number}
                      </span>
                    </div>

                    <div className="p-4 sm:p-6 space-y-4">
                      {/* Concise Child Answer Highlight */}
                      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-emerald-300/70 dark:border-emerald-800/70 p-4 space-y-1.5">
                        <p className="text-[11px] font-black text-emerald-700 dark:text-emerald-300">
                          {lm("الإجابة المختصرة للحفظ:")}
                        </p>
                        <p
                          className={cn(
                            "font-extrabold leading-[1.9]",
                            activeColorMeta.textClass
                          )}
                          style={{
                            fontFamily: activeFontStack,
                            fontSize: kidSettings.fontSize,
                          }}
                        >
                          {renderKidDhikrText(activeFundamental.shortAnswer)}
                        </p>
                      </div>

                      {/* Simple Explanation + Quranic Proof */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-1.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-black text-indigo-700 dark:text-indigo-300">
                            <Lightbulb size={15} className="text-amber-500" />
                            <span>{lm("الشرح المبسّط:")}</span>
                          </span>
                          <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 leading-relaxed">
                            {activeFundamental.explanation}
                          </p>
                        </div>

                        <div className="rounded-2xl bg-amber-50/75 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 p-4 flex flex-col justify-between gap-2.5">
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1.5 text-xs font-black text-amber-800 dark:text-amber-300">
                              <BookOpenCheck size={15} />
                              <span>{lm("الدليل من القرآن الكريم:")}</span>
                            </span>
                            <p className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-relaxed">
                              {activeFundamental.proof}
                            </p>
                          </div>
                          <div className="pt-2 border-t border-amber-200/70 dark:border-amber-800/50 flex items-start gap-1.5 text-xs font-bold text-teal-800 dark:text-teal-200">
                            <Target
                              size={14}
                              className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                            />
                            <span>
                              {lm("عملي اليومي: ")}
                              {activeFundamental.kidAction}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Mini Interactive Quick-Check inside the Card */}
                      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-indigo-200/80 dark:border-indigo-800/60 p-4 space-y-2.5">
                        <p className="text-xs sm:text-sm font-black text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
                          <HelpCircle
                            size={16}
                            className="text-indigo-600 dark:text-indigo-400 shrink-0"
                          />
                          <span>
                            {lm("تأكّد من فهمك: ")}
                            {activeFundamental.quickCheck.prompt}
                          </span>
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {activeFundamental.quickCheck.options.map(
                            (opt, idx) => {
                              const answered = selectedCheckAnswer !== null;
                              const isCorrect =
                                idx ===
                                activeFundamental.quickCheck.correctIndex;
                              const isSelected = selectedCheckAnswer === idx;
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    triggerHaptic(
                                      isCorrect ? "success" : "light"
                                    );
                                    setFundamentalCheckAnswers((prev) => ({
                                      ...prev,
                                      [activeFundamental.id]: idx,
                                    }));
                                  }}
                                  className={cn(
                                    "w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-start text-xs font-bold flex items-center justify-between gap-2 transition-all cursor-pointer",
                                    !answered &&
                                      "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-slate-800 dark:text-slate-100",
                                    answered &&
                                      isCorrect &&
                                      "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-100",
                                    answered &&
                                      isSelected &&
                                      !isCorrect &&
                                      "bg-rose-50 dark:bg-rose-950/50 border-rose-400 text-rose-900 dark:text-rose-100",
                                    answered &&
                                      !isSelected &&
                                      !isCorrect &&
                                      "bg-slate-50 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800 text-slate-400"
                                  )}
                                >
                                  <span>{opt}</span>
                                  {answered && isCorrect && (
                                    <CheckCircle2
                                      size={16}
                                      className="text-emerald-600 dark:text-emerald-400 shrink-0"
                                    />
                                  )}
                                </button>
                              );
                            }
                          )}
                        </div>
                        {selectedCheckAnswer !== null && (
                          <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300 leading-relaxed pt-1">
                            {activeFundamental.quickCheck.feedback}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          toggleAqeedahCard(
                            activeFundamental.id,
                            activeFundamental.title
                          )
                        }
                        className={cn(
                          "w-full min-h-[48px] px-4 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs",
                          isFundamentalDone
                            ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                            : "bg-indigo-700 hover:bg-indigo-800 text-white"
                        )}
                      >
                        {isFundamentalDone ? (
                          <CheckCircle2 size={18} className="text-[#feb10b]" />
                        ) : (
                          <Star size={17} className="text-[#feb10b]" />
                        )}
                        <span>
                          {isFundamentalDone
                            ? lm("فهمتُ هذا الأصل وحفظته ★")
                            : lm("أتممت تعلّم هذا الأصل (+10 ★)")}
                        </span>
                      </button>
                    </div>
                  </article>
                </section>
              );
            })()}

            {/* Concise Kids Aqeedah & Tawheed Foundations */}
            <section className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Compass size={20} />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                      {lm("عقيدة المسلم الصغير — التوحيد والإيمان باختصار")}
                    </h2>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {lm(
                        "دروس عقيدة مبسّطة لبناء قلبٍ يحب الله ويعبده وحده ("
                      )}
                      {progress.learnedAqeedahIds.length} /{" "}
                      {THREE_FUNDAMENTALS_KIDS.length +
                        KID_AQEEDAH_LESSONS.length}
                      )
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
                {KID_AQEEDAH_LESSONS.map((lesson) => {
                  const learned = progress.learnedAqeedahIds.includes(
                    lesson.id
                  );
                  return (
                    <article
                      key={lesson.id}
                      className={cn(
                        "w-full min-w-0 rounded-2xl bg-[#FAF9F6] dark:bg-slate-950/60 border overflow-hidden flex flex-col justify-between transition-all",
                        learned
                          ? "border-emerald-500"
                          : "border-slate-200/80 dark:border-slate-800"
                      )}
                    >
                      <div>
                        <div
                          className={cn(
                            "px-4 py-3 bg-gradient-to-r text-white flex items-center justify-between gap-2",
                            lesson.accentGradient
                          )}
                        >
                          <div className="min-w-0">
                            <span className="text-[11px] font-black text-[#feb10b]">
                              {lesson.tag}
                            </span>
                            <h3 className="text-sm sm:text-base font-black text-white leading-snug">
                              {lesson.title}
                            </h3>
                          </div>
                          <span className="w-8 h-8 rounded-xl bg-black/25 text-[#feb10b] font-black text-xs flex items-center justify-center shrink-0 tabular-nums">
                            {lesson.order}
                          </span>
                        </div>

                        <div className="p-4 space-y-3">
                          <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 leading-relaxed">
                            {lesson.summary}
                          </p>
                          <div className="rounded-xl bg-white dark:bg-slate-900 border border-emerald-200/70 dark:border-emerald-800/60 p-3 space-y-1">
                            <span className="text-[11px] font-black text-emerald-700 dark:text-emerald-300 block">
                              {lm("الدليل:")}
                            </span>
                            <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-relaxed">
                              {lesson.proof}
                            </p>
                          </div>
                          <div className="rounded-xl bg-amber-50/75 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/60 px-3 py-2.5 flex items-start gap-2 text-xs font-bold text-amber-900 dark:text-amber-200">
                            <Lightbulb
                              size={15}
                              className="text-amber-500 shrink-0 mt-0.5"
                            />
                            <span className="leading-relaxed">
                              {lm("تطبيقي اليومي: ")}
                              {lesson.kidPractice}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="px-4 pb-4">
                        <button
                          type="button"
                          onClick={() =>
                            toggleAqeedahCard(lesson.id, lesson.title)
                          }
                          className={cn(
                            "w-full min-h-[44px] px-4 rounded-xl font-black text-xs flex items-center justify-center gap-2 transition-all cursor-pointer",
                            learned
                              ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                              : "bg-[#006A4E] hover:bg-[#00523C] text-white"
                          )}
                        >
                          {learned ? (
                            <CheckCircle2
                              size={17}
                              className="text-[#feb10b]"
                            />
                          ) : (
                            <Star size={16} className="text-[#feb10b]" />
                          )}
                          <span>
                            {learned
                              ? lm("فهمتُ العقيدة وحفظتها ★")
                              : lm("فهمتُ هذا الدرس (+10 ★)")}
                          </span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* 3 Levels of Religion Ladder */}
            <section className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 sm:p-5 space-y-3.5">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Layers size={20} />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                    {lm("مراتب الدين الثلاث")}
                  </h2>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {lm(
                      "سلّم الدين الجميل كما علّمه جبريل عليه السلام للنبي ﷺ"
                    )}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {RELIGION_LEVELS.map((lv) => (
                  <div
                    key={lv.num}
                    className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/55 border border-slate-200/80 dark:border-slate-700/70 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "inline-flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-br text-white text-xs font-black tabular-nums",
                          lv.accent
                        )}
                      >
                        {lv.num}
                      </span>
                      <span className="text-[11px] font-black text-teal-700 dark:text-teal-300">
                        {lv.pillarsCount}
                      </span>
                    </div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white">
                      {lv.title}
                    </h3>
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                      {lv.summary}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Pillars of Islam */}
            <section className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 sm:p-5 space-y-3.5">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                    {lm("أركان الإسلام الخمسة")}
                  </h2>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {lm("الأسس الخمسة التي يُبنى عليها ديننا الجميل")}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {ISLAM_PILLARS.map((p) => (
                  <div
                    key={p.num}
                    className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70 p-3.5 space-y-1.5 min-w-0"
                  >
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#006A4E] text-[#feb10b] text-xs font-black tabular-nums">
                      {p.num}
                    </span>
                    <h3 className="text-sm font-black text-slate-900 dark:text-white">
                      {p.title}
                    </h3>
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300 leading-relaxed">
                      {p.desc}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Pillars of Iman */}
            <section className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 sm:p-5 space-y-3.5">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Heart size={20} />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                    {lm("أركان الإيمان الستة")}
                  </h2>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {lm("ما يملأ قلب المسلم الصغير يقيناً ومحبةً لله")}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {IMAN_PILLARS.map((p) => (
                  <div
                    key={p.num}
                    className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/70 p-3.5 flex items-start gap-3 min-w-0"
                  >
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-teal-700 text-white text-xs font-black shrink-0 tabular-nums">
                      {p.num}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-slate-900 dark:text-white">
                        {p.title}
                      </h3>
                      <p className="text-xs font-medium text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">
                        {p.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Kids Asma ul-Husna (توحيد الأسماء والصفات للأطفال) */}
            <section className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Sparkles size={20} />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                      {lm("من أسماء الله الحسنى للأطفال")}
                    </h2>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {lm(
                        "تعرّف على أسماء الله الجميلة وكيف نحبّه ونطيعه بها ("
                      )}
                      {progress.learnedNameIds.length} /{" "}
                      {KIDS_ALLAH_NAMES.length})
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {KIDS_ALLAH_NAMES.map((item) => {
                  const learned = progress.learnedNameIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleAllahName(item.id, item.name)}
                      className={cn(
                        "w-full min-w-0 text-start rounded-2xl p-3.5 border flex flex-col justify-between gap-2.5 transition-all cursor-pointer",
                        learned
                          ? "bg-emerald-50/90 dark:bg-emerald-950/45 border-emerald-500"
                          : "bg-slate-50 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700 hover:border-emerald-400"
                      )}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-base font-black text-[#006A4E] dark:text-[#feb10b]">
                            {item.name}
                          </h3>
                          {learned ? (
                            <CheckCircle2
                              size={17}
                              className="text-emerald-600 dark:text-emerald-400 shrink-0"
                            />
                          ) : (
                            <Star
                              size={15}
                              className="text-amber-500 shrink-0"
                            />
                          )}
                        </div>
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 leading-relaxed">
                          {item.meaning}
                        </p>
                      </div>
                      <p className="text-[11px] font-bold text-teal-700 dark:text-teal-300 pt-1.5 border-t border-black/5 dark:border-white/10">
                        {lm("أثري اليومي: ")}
                        {item.kidAction}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 4: PROPHET STORIES FOR KIDS & DAILY MANNERS */}
        {activeTab === "stories" && (
          <div className="space-y-6">
            {/* Illustrated Stories Reader */}
            <section className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-2.5 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                    <BookOpen size={20} />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                      {lm("قصص الأنبياء ومواقف السيرة للأطفال")}
                    </h2>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {lm("اقرأ القصة وتعلّم الدعاء والعِبرة منها (")}
                      {progress.completedStoryIds.length} / {KID_STORIES.length}
                      )
                    </p>
                  </div>
                </div>
              </div>

              {/* Story Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {KID_STORIES.map((st) => {
                  const selected = st.id === activeStory.id;
                  const readDone = progress.completedStoryIds.includes(st.id);
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic("light");
                        setActiveStoryId(st.id);
                      }}
                      className={cn(
                        "min-h-[58px] p-3 rounded-2xl border text-start flex items-center justify-between gap-2.5 transition-all cursor-pointer",
                        selected
                          ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 ring-1 ring-emerald-500/25"
                          : "bg-slate-50 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700 hover:border-emerald-400"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-black text-slate-900 dark:text-white leading-snug">
                          {st.title}
                        </p>
                        <p className="text-xs font-semibold text-teal-700 dark:text-teal-300 leading-relaxed mt-0.5">
                          {st.ageHint}
                        </p>
                      </div>
                      {readDone && (
                        <CheckCircle2
                          size={18}
                          className="text-emerald-600 dark:text-emerald-400 shrink-0"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Story Reading View */}
              <article className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-950/60 border border-emerald-500/20 overflow-hidden">
                <div
                  className={cn(
                    "p-4 sm:p-5 bg-gradient-to-r text-white flex items-center justify-between gap-3",
                    activeStory.accentGradient
                  )}
                >
                  <div>
                    <p className="text-[11px] font-bold text-white/85">
                      {activeStory.ageHint}
                    </p>
                    <h3 className="text-base sm:text-xl font-black text-white mt-0.5">
                      {activeStory.title}
                    </h3>
                    <p className="text-xs font-semibold text-white/90 mt-0.5">
                      {activeStory.subtitle}
                    </p>
                  </div>
                  <BookOpen size={28} className="text-white/90 shrink-0" />
                </div>

                <div className="p-4 sm:p-6 space-y-4">
                  <div className="space-y-3">
                    {activeStory.paragraphs.map((para, i) => (
                      <p
                        key={i}
                        className="text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-200 leading-loose"
                      >
                        {para}
                      </p>
                    ))}
                  </div>

                  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-800/60 p-4 space-y-2">
                    <div className="flex items-start gap-2">
                      <Lightbulb
                        size={17}
                        className="text-amber-500 shrink-0 mt-0.5"
                      />
                      <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-relaxed">
                        {lm("العِبرة المستفادة: ")}
                        {activeStory.lesson}
                      </p>
                    </div>
                    <p
                      className={cn(
                        "text-center font-extrabold pt-2 border-t border-slate-100 dark:border-slate-800 leading-[1.9]",
                        activeColorMeta.textClass
                      )}
                      style={{
                        fontFamily: activeFontStack,
                        fontSize: kidSettings.fontSize,
                      }}
                    >
                      {renderKidDhikrText(activeStory.storyDua)}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={progress.completedStoryIds.includes(
                      activeStory.id
                    )}
                    onClick={() => markStoryCompleted(activeStory)}
                    className={cn(
                      "w-full min-h-[46px] px-4 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-all",
                      progress.completedStoryIds.includes(activeStory.id)
                        ? "bg-emerald-600 text-white cursor-default"
                        : "bg-[#006A4E] hover:bg-[#00523C] text-white cursor-pointer"
                    )}
                  >
                    {progress.completedStoryIds.includes(activeStory.id) ? (
                      <>
                        <CheckCircle2 size={18} className="text-[#feb10b]" />
                        <span>
                          {lm("أحسنت! قرأت هذه القصة وتعلّمت عبرتها")}
                        </span>
                      </>
                    ) : (
                      <>
                        <Star size={17} className="text-[#feb10b]" />
                        <span>{lm("أتممت قراءة القصة (+15 ★)")}</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            </section>

            {/* Prophet Muhammad Seerah & Identity Cards (relocated cleanly under Stories & Seerah tab) */}
            <section className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 flex items-center justify-center shrink-0">
                    <ScrollText size={20} />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                      {lm("بطاقات سيرة نبينا محمد ﷺ للناشئة")}
                    </h2>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {lm("تعرّف على نسب النبي ﷺ ومواقفه العظيمة وأخلاقه (")}
                      {progress.learnedSeerahIds.length} /{" "}
                      {PROPHET_SEERAH_CARDS.length})
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {PROPHET_SEERAH_CARDS.map((card) => {
                  const learned = progress.learnedSeerahIds.includes(card.id);
                  return (
                    <article
                      key={card.id}
                      className={cn(
                        "rounded-2xl bg-[#FAF9F6] dark:bg-slate-950/60 border overflow-hidden flex flex-col justify-between transition-all min-w-0",
                        learned
                          ? "border-emerald-500"
                          : "border-slate-200/80 dark:border-slate-800"
                      )}
                    >
                      <div
                        className={cn(
                          "px-4 py-3 bg-gradient-to-r text-white flex items-center justify-between gap-2",
                          card.accentGradient
                        )}
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-white/85">
                            {card.category}
                          </p>
                          <h3 className="text-sm sm:text-base font-black text-white leading-snug">
                            {card.title}
                          </h3>
                        </div>
                        <span className="w-8 h-8 rounded-xl bg-black/25 text-[#feb10b] font-black text-xs flex items-center justify-center shrink-0 tabular-nums">
                          {card.order}
                        </span>
                      </div>

                      <div className="p-4 space-y-3 flex-1">
                        <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 leading-relaxed">
                          {card.summary}
                        </p>
                        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-3 flex items-start gap-2">
                          <Lightbulb
                            size={15}
                            className="text-amber-500 shrink-0 mt-0.5"
                          />
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-200 leading-relaxed">
                            {lm("درسي من السيرة: ")}
                            {card.kidTakeaway}
                          </p>
                        </div>
                        <p className="text-center text-xs font-black text-blue-800 dark:text-blue-300">
                          {card.salawatPrompt}
                        </p>
                      </div>

                      <div className="px-4 pb-4">
                        <button
                          type="button"
                          onClick={() => toggleSeerahCard(card.id, card.title)}
                          className={cn(
                            "w-full min-h-[44px] px-4 rounded-xl font-black text-xs flex items-center justify-center gap-2 transition-all cursor-pointer",
                            learned
                              ? "bg-emerald-600 text-white"
                              : "bg-blue-800 hover:bg-blue-900 text-white"
                          )}
                        >
                          {learned ? (
                            <CheckCircle2 size={17} />
                          ) : (
                            <Star size={16} className="text-[#feb10b]" />
                          )}
                          <span>
                            {learned
                              ? lm("قرأتها وصلّيت على النبي ﷺ ★")
                              : lm("أتممت قراءة البطاقة (+5 ★)")}
                          </span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Kid Manners & Character */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <Award
                  size={19}
                  className="text-emerald-600 dark:text-emerald-400"
                />
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  {lm("آداب المسلم الصغير وتحديات الأخلاق")}
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 w-full">
                {KID_MANNERS.map((m) => {
                  const practiced = progress.practicedMannerIds.includes(m.id);
                  return (
                    <article
                      key={m.id}
                      className={cn(
                        "w-full rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all shadow-xs",
                        practiced
                          ? "border-emerald-500/80 dark:border-emerald-600/80"
                          : "border-slate-200/80 dark:border-slate-800"
                      )}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-xs">
                            <Award size={22} />
                          </div>
                          <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug">
                            {m.title}
                          </h3>
                        </div>

                        <p className="text-sm sm:text-base font-semibold text-slate-700 dark:text-slate-200 leading-relaxed">
                          {m.rule}
                        </p>

                        {/* Dedicated Clear Dhikr & Evidence Container */}
                        <div className="rounded-2xl bg-emerald-50/85 dark:bg-emerald-950/45 p-3.5 sm:p-4 border border-emerald-300/70 dark:border-emerald-800/70 space-y-1.5">
                          <span className="text-[11px] sm:text-xs font-black text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                            <Sparkles
                              size={14}
                              className="text-[#feb10b] shrink-0"
                            />
                            <span>{lm("الدليل والذكر النبوي الشريف:")}</span>
                          </span>
                          <p
                            className="text-sm sm:text-base font-black text-emerald-950 dark:text-emerald-100 leading-relaxed select-text"
                            style={{ fontFamily: activeFontStack }}
                          >
                            {renderKidDhikrText(m.evidence)}
                          </p>
                        </div>

                        <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 px-3.5 py-2.5 border border-amber-200/70 dark:border-amber-800/60 flex items-start gap-2 text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-200">
                          <Target
                            size={16}
                            className="text-amber-500 shrink-0 mt-0.5"
                          />
                          <span className="leading-relaxed">
                            {lm("تحدي اليوم: ")}
                            {m.challenge}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleManner(m.id, m.title)}
                        className={cn(
                          "w-full min-h-[48px] px-5 rounded-2xl font-black text-sm sm:text-base flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs",
                          practiced
                            ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                            : "bg-[#006A4E] hover:bg-[#00523C] text-white"
                        )}
                      >
                        {practiced ? (
                          <CheckCircle2 size={19} className="text-[#feb10b]" />
                        ) : (
                          <Star size={18} className="text-[#feb10b]" />
                        )}
                        <span>
                          {practiced
                            ? lm("أحسنت! طبّقتُ هذا الأدب اليوم ★")
                            : lm("طبّقتُ هذا الأدب اليوم (+10 ★)")}
                        </span>
                      </button>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* My Sunnah Garden (inside Stories & Manners) */}
            <section className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-2 sm:p-4 space-y-3.5">
              <div className="rounded-2xl bg-gradient-to-br from-[#065f46] to-[#022c22] text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-2xl bg-[#04281b] border border-[#feb10b]/50 flex items-center justify-center shrink-0">
                    <Flower2 size={28} className="text-[#feb10b]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-[#feb10b]">
                      <span>{lm("حديقة السُّنن النبوية")}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {todaySunnahs.length} / {DAILY_SUNNAH_DEEDS.length}{" "}
                        {lm(" أزهار")}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-black text-white mt-0.5">
                      {gardenStage.label}
                    </h3>
                    <p className="text-xs font-semibold text-emerald-100/85">
                      {gardenStage.desc}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 bg-black/25 px-3 py-2.5 rounded-xl border border-white/10 self-start sm:self-center">
                  {DAILY_SUNNAH_DEEDS.map((sn, i) => {
                    const lit = i < todaySunnahs.length;
                    return (
                      <Flower2
                        key={sn.id}
                        size={18}
                        className={cn(
                          "transition-transform duration-200",
                          lit ? "text-[#feb10b] scale-110" : "text-white/25"
                        )}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 w-full">
                {DAILY_SUNNAH_DEEDS.map((sn) => {
                  const doneToday = todaySunnahs.includes(sn.id);
                  return (
                    <button
                      key={sn.id}
                      type="button"
                      onClick={() => toggleTodaySunnah(sn.id, sn.title)}
                      className={cn(
                        "w-full min-h-[68px] p-3.5 sm:p-4 rounded-2xl border text-start flex items-center justify-between gap-3 transition-all cursor-pointer",
                        doneToday
                          ? "bg-emerald-50/90 dark:bg-emerald-950/45 border-emerald-500"
                          : "bg-slate-50 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700 hover:border-emerald-400"
                      )}
                    >
                      <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                        <span
                          className={cn(
                            "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                            doneToday
                              ? "bg-emerald-600 text-white"
                              : "bg-[#006A4E]/15 text-emerald-700 dark:text-emerald-300"
                          )}
                        >
                          {doneToday ? (
                            <Check size={18} />
                          ) : (
                            <Sprout size={18} />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-snug">
                            {sn.title}
                          </p>
                          <p className="text-xs sm:text-sm font-semibold text-teal-700 dark:text-teal-300 leading-relaxed mt-0.5">
                            {sn.rewardText}
                          </p>
                        </div>
                      </div>

                      <span
                        className={cn(
                          "text-xs sm:text-sm font-black shrink-0 tabular-nums",
                          doneToday
                            ? "text-emerald-700 dark:text-emerald-300"
                            : "text-amber-600 dark:text-amber-400"
                        )}
                      >
                        {doneToday ? lm("نُفّذت ★") : "+5 ★"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 5: SMART SCHOOL QUIZ, TROPHY BADGES CABINET & SHAREABLE CERTIFICATE */}
        {activeTab === "quiz" && (
          <div className="space-y-6">
            {/* Shareable Student Certificate Card */}
            <section className="rounded-3xl bg-gradient-to-br from-blue-800 via-blue-900 to-slate-950 border-2 border-[#feb10b]/70 p-5 sm:p-6 text-white shadow-lg space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#feb10b] text-[#021810] flex items-center justify-center shrink-0 shadow-md">
                    <Award size={26} />
                  </div>
                  <div>
                    <p className="text-xs font-black text-[#feb10b]">
                      {lm("شهادة تقدير وتفوّق من مدرسة المسلم الصغير")}
                    </p>
                    <h2 className="text-base sm:text-xl font-black text-white">
                      {progress.studentName?.trim() || lm("الطالب النجيب")} —{" "}
                      {heroRank.title}
                    </h2>
                    <p className="text-xs font-semibold text-blue-100/90 tabular-nums">
                      {heroRank.gradeLabel} · {totalStars} {lm(" ★ · حفظت ")}
                      {progress.memorizedSurahIds.length} {lm(" سور و ")}
                      {progress.masteredDhikrIds.length} {lm(" ذكراً")}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleShareCertificate}
                  className="min-h-[44px] px-4 rounded-2xl bg-[#feb10b] hover:bg-amber-400 text-[#021810] font-black text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer shadow-sm shrink-0"
                >
                  <Share2 size={16} />
                  <span>{lm("مشاركة الشهادة")}</span>
                </button>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                <label
                  className="text-xs font-bold text-blue-100 shrink-0"
                  htmlFor="kid-student-name"
                >
                  {lm("اكتب اسم الطالب في الشهادة:")}
                </label>
                <input
                  id="kid-student-name"
                  type="text"
                  maxLength={36}
                  value={progress.studentName || ""}
                  onChange={(e) =>
                    setProgress((prev) => ({
                      ...prev,
                      studentName: e.target.value,
                    }))
                  }
                  placeholder={lm("مثال: البطل عمر / سارة...")}
                  className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-white/10 border border-white/25 text-white placeholder:text-blue-200/70 text-xs sm:text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#feb10b]/60"
                />
              </div>
            </section>

            {/* Trophy Badges Shelf */}
            <section className="rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-2.5 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                    <Medal size={20} />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                      {lm("لوحة أوسمة المدرسة")}
                    </h2>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {lm("مفتوح الآن: ")}
                      {unlockedBadgesCount} {lm(" من ")}
                      {badges.length} {lm(" أوسمة إنجاز")}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {badges.map((b) => (
                  <div
                    key={b.id}
                    className={cn(
                      "rounded-2xl p-3.5 border flex items-center gap-3 transition-all",
                      b.unlocked
                        ? "bg-amber-50/70 dark:bg-amber-950/25 border-amber-400/70 dark:border-amber-700/70"
                        : "bg-slate-50 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800 opacity-80"
                    )}
                  >
                    <div
                      className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                        b.unlocked
                          ? cn(
                              "bg-gradient-to-br text-white shadow-sm",
                              b.accent
                            )
                          : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                      )}
                    >
                      {b.unlocked ? <Medal size={19} /> : <Lock size={16} />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-black text-slate-900 dark:text-white leading-snug">
                        {b.title}
                      </h3>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">
                        {b.criteria}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Interactive Quiz */}
            <section className="max-w-2xl mx-auto w-full">
              {quizCompleted ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 text-center space-y-5 shadow-sm"
                >
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-[#feb10b]">
                    <Trophy size={34} />
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                      {lm("ما شاء الله! أنهيت التحدي بنجاح")}
                    </h2>
                    <p className="text-sm font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                      {lm("نتيجتك في هذه الجولة: ")}
                      {sessionScore} {lm(" من ")}
                      {KID_QUIZ.length}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRestartQuiz}
                    className="min-h-[48px] px-6 rounded-2xl bg-[#006A4E] hover:bg-[#00523C] text-white font-black text-sm inline-flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw size={18} />
                    <span>{lm("العب جولة جديدة")}</span>
                  </button>
                </motion.div>
              ) : (
                <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-7 space-y-5 shadow-sm">
                  <div className="flex items-center justify-between text-xs font-black text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="flex items-center gap-1.5">
                      <HelpCircle
                        size={16}
                        className="text-emerald-600 dark:text-emerald-400"
                      />
                      {lm("السؤال ")}
                      {quizIdx + 1} {lm(" من ")}
                      {KID_QUIZ.length}
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {lm("النقاط الصحيحة: ")}
                      {sessionScore}
                    </span>
                  </div>

                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#006A4E] transition-all duration-300"
                      style={{
                        width: `${((quizIdx + 1) / KID_QUIZ.length) * 100}%`,
                      }}
                    />
                  </div>

                  <h2 className="text-base sm:text-xl font-black text-slate-900 dark:text-white leading-relaxed">
                    {currentQuestion.question}
                  </h2>

                  <div className="space-y-2.5">
                    {currentQuestion.options.map((opt, idx) => {
                      const answered = selectedAnswer !== null;
                      const isThisSelected = selectedAnswer === idx;
                      const isThisCorrect =
                        idx === currentQuestion.correctIndex;

                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={answered}
                          data-testid={`kid-quiz-answer-${idx}`}
                          onClick={() => handleSelectQuizAnswer(idx)}
                          className={cn(
                            "w-full min-h-[50px] px-4 py-3 rounded-2xl border text-start font-bold text-sm flex items-center justify-between gap-2 transition-all cursor-pointer",
                            !answered &&
                              "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-slate-900 dark:text-white",
                            answered &&
                              isThisCorrect &&
                              "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-100",
                            answered &&
                              isThisSelected &&
                              !isThisCorrect &&
                              "bg-rose-50 dark:bg-rose-950/50 border-rose-400 text-rose-900 dark:text-rose-100",
                            answered &&
                              !isThisSelected &&
                              !isThisCorrect &&
                              "bg-slate-50 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800 text-slate-400"
                          )}
                        >
                          <span>{opt}</span>
                          {answered && isThisCorrect && (
                            <CheckCircle2
                              size={19}
                              className="text-emerald-600 shrink-0"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <AnimatePresence>
                    {selectedAnswer !== null && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-3 pt-2"
                      >
                        <div
                          className={cn(
                            "p-3.5 rounded-2xl border text-xs sm:text-sm font-bold leading-relaxed flex items-start gap-2",
                            selectedAnswer === currentQuestion.correctIndex
                              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200"
                              : "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200"
                          )}
                        >
                          {selectedAnswer === currentQuestion.correctIndex ? (
                            <Star
                              size={17}
                              className="fill-[#feb10b] text-[#feb10b] shrink-0 mt-0.5"
                            />
                          ) : (
                            <Lightbulb
                              size={17}
                              className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
                            />
                          )}
                          <span>
                            {selectedAnswer === currentQuestion.correctIndex
                              ? lm("أحسنت إجابة رائعة! ")
                              : lm("معلومة مفيدة: ")}
                            {currentQuestion.explanation}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={handleNextQuestion}
                          className="w-full min-h-[48px] rounded-2xl bg-[#006A4E] hover:bg-[#00523C] text-white font-black text-sm cursor-pointer"
                        >
                          {quizIdx < KID_QUIZ.length - 1
                            ? lm("السؤال التالي")
                            : lm("عرض النتيجة النهائية")}
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 6: INTERACTIVE KIDS GAMES (DHIKR MATCH & PILLARS ORDER) */}
        {activeTab === "games" && (
          <LittleMuslimGames
            key={t("lm_title")}
            activeFontStack={activeFontStack}
            fontSize={kidSettings.fontSize}
            dhikrTextClass={activeColorMeta.textClass}
            renderDhikrText={renderKidDhikrText}
            hapticEnabled={settings.hapticTasbihEnabled !== false}
            completedGameRounds={progress.completedGameRounds}
            onGameRoundWon={handleGameRoundWon}
          />
        )}
      </div>

      {/* Smart Kid Settings Modal (No Sound/Audio Options) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isSettingsOpen && (
              <div
                className="fixed inset-0 z-[9998] flex items-end sm:items-center justify-center p-0 sm:p-4"
                dir={isRtl ? "rtl" : "ltr"}
              >
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsSettingsOpen(false)}
                  className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
                />

                <motion.div
                  initial={{ opacity: 0, y: 36 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 36 }}
                  className="relative z-10 w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 sm:p-6 space-y-5"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                        <SlidersHorizontal
                          size={19}
                          className="text-emerald-600 dark:text-emerald-400"
                        />
                        <span>{lm("إعدادات المسلم الصغير")}</span>
                      </h2>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {lm("خصص الخطوط الملونة وحجم القراءة لتناسب عمر الطفل")}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="kid-settings-close"
                      aria-label={t("close", "إغلاق")}
                      onClick={() => setIsSettingsOpen(false)}
                      className="w-11 h-11 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white flex items-center justify-center cursor-pointer"
                    >
                      <X size={19} />
                    </button>
                  </div>

                  {/* Live Preview */}
                  <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800/60 border border-emerald-500/25 p-4 text-center space-y-1">
                    <span className="text-[11px] font-bold text-slate-400 block">
                      {lm("معاينة شكل الذكر للطفل")}
                    </span>
                    <p
                      className={cn(
                        "font-bold leading-[1.95]",
                        activeColorMeta.textClass
                      )}
                      style={{
                        fontFamily: activeFontStack,
                        fontSize: kidSettings.fontSize,
                      }}
                    >
                      {renderKidDhikrText(
                        lm(
                          "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ"
                        )
                      )}
                    </p>
                  </div>

                  {/* Kid Avatar Selector */}
                  <div className="space-y-2.5">
                    <label className="flex items-center gap-1.5 text-xs font-black text-slate-700 dark:text-slate-300">
                      <GraduationCap
                        size={15}
                        className="text-blue-600 dark:text-blue-400"
                      />
                      <span>{lm("اختر شخصية البطل في المدرسة")}</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {KID_AVATARS.map((av) => {
                        const selected = activeAvatar.id === av.id;
                        return (
                          <button
                            key={av.id}
                            type="button"
                            onClick={() => {
                              triggerHaptic("light");
                              setProgress((prev) => ({
                                ...prev,
                                avatarId: av.id,
                              }));
                            }}
                            className={cn(
                              "min-h-[50px] p-2.5 rounded-2xl border text-start flex items-center gap-2.5 transition-all cursor-pointer",
                              selected
                                ? "bg-blue-50 dark:bg-blue-950/50 border-blue-600 ring-1 ring-blue-500/30"
                                : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-blue-400"
                            )}
                          >
                            <span
                              className={cn(
                                "w-9 h-9 rounded-xl bg-gradient-to-br flex items-center justify-center shrink-0 shadow-xs",
                                av.gradient,
                                av.accentText
                              )}
                            >
                              {av.id === "quran" ? (
                                <BookOpen size={17} />
                              ) : av.id === "dhikr" ? (
                                <Sparkles size={17} />
                              ) : av.id === "mosque" ? (
                                <MoonStar size={17} />
                              ) : (
                                <GraduationCap size={17} />
                              )}
                            </span>
                            <span className="text-xs font-black text-slate-900 dark:text-white truncate">
                              {av.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Kid Fonts */}
                  <div className="space-y-2.5">
                    <label className="flex items-center gap-1.5 text-xs font-black text-slate-700 dark:text-slate-300">
                      <Type
                        size={15}
                        className="text-emerald-600 dark:text-emerald-400"
                      />
                      <span>{lm("خطوط عصرية واضحة ومبهجة للأطفال")}</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {KID_FONT_OPTIONS.map((font) => {
                        const active = kidSettings.fontId === font.id;
                        return (
                          <button
                            key={font.id}
                            type="button"
                            onClick={() =>
                              setKidSettings((s) => ({ ...s, fontId: font.id }))
                            }
                            className={cn(
                              "p-3 rounded-2xl border text-start transition-all cursor-pointer flex items-center justify-between gap-2",
                              active
                                ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-600 ring-1 ring-emerald-500/30"
                                : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-emerald-400"
                            )}
                          >
                            <div className="min-w-0 flex items-center gap-2">
                              <span
                                className={cn(
                                  "w-8 h-8 rounded-lg bg-gradient-to-br text-white text-xs font-black flex items-center justify-center shrink-0",
                                  font.accentGradient
                                )}
                                style={{ fontFamily: font.stack }}
                              >
                                {lm("أ")}
                              </span>
                              <div className="min-w-0">
                                <span className="text-xs font-black text-slate-900 dark:text-white truncate block">
                                  {font.name}
                                </span>
                                <span
                                  className="text-xs font-bold text-slate-600 dark:text-slate-300 truncate block"
                                  style={{ fontFamily: font.stack }}
                                >
                                  {lm("بِسْمِ اللَّهِ")}
                                </span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Color Themes */}
                  <div className="space-y-2.5">
                    <label className="flex items-center gap-1.5 text-xs font-black text-slate-700 dark:text-slate-300">
                      <Palette size={15} className="text-amber-500" />
                      <span>{lm("ألوان خط الأذكار")}</span>
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {KID_COLOR_THEMES.map((ct) => {
                        const active = kidSettings.colorTheme === ct.id;
                        return (
                          <button
                            key={ct.id}
                            type="button"
                            onClick={() =>
                              setKidSettings((s) => ({
                                ...s,
                                colorTheme: ct.id,
                              }))
                            }
                            className={cn(
                              "min-h-[44px] px-3 rounded-xl border flex items-center gap-2 text-xs font-bold transition-all cursor-pointer",
                              active
                                ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-600 text-emerald-900 dark:text-emerald-100"
                                : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                            )}
                          >
                            <span
                              className={cn(
                                "w-4 h-4 rounded-md shrink-0 border border-black/10",
                                ct.swatchClass
                              )}
                            />
                            <span className="truncate">{ct.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Font Size */}
                  <div className="space-y-2">
                    <label className="block text-xs font-black text-slate-700 dark:text-slate-300">
                      {lm("حجم خط القراءة")}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {FONT_SIZE_OPTIONS.map((sz) => (
                        <button
                          key={sz.id}
                          type="button"
                          onClick={() =>
                            setKidSettings((s) => ({ ...s, fontSize: sz.id }))
                          }
                          className={cn(
                            "min-h-[44px] px-3 rounded-xl border text-xs font-black transition-all cursor-pointer",
                            kidSettings.fontSize === sz.id
                              ? "bg-[#006A4E] text-white border-[#006A4E]"
                              : "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                          )}
                        >
                          {sz.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Toggles: Meanings & Celebration Sounds */}
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() =>
                        setKidSettings((s) => ({
                          ...s,
                          celebrationSounds: !s.celebrationSounds,
                        }))
                      }
                      className="w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Bell
                          size={16}
                          className="text-emerald-600 dark:text-emerald-400"
                        />
                        <span>
                          {lm("أصوات تشجيعية لطيفة عند إنجاز المهام")}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "w-10 h-6 rounded-full p-1 transition-colors flex items-center",
                          kidSettings.celebrationSounds
                            ? "bg-emerald-600 justify-end"
                            : "bg-slate-300 dark:bg-slate-600 justify-start"
                        )}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setKidSettings((s) => ({
                          ...s,
                          showMeanings: !s.showMeanings,
                        }))
                      }
                      className="w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Lightbulb size={16} className="text-amber-500" />
                        <span>{lm("إظهار الشرح المبسط تحت كل ذكر")}</span>
                      </span>
                      <span
                        className={cn(
                          "w-10 h-6 rounded-full p-1 transition-colors flex items-center",
                          kidSettings.showMeanings
                            ? "bg-emerald-600 justify-end"
                            : "bg-slate-300 dark:bg-slate-600 justify-start"
                        )}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                      </span>
                    </button>
                  </div>

                  {/* Reset Child Progress */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    {confirmResetProgress ? (
                      <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
                        <span className="text-xs font-bold text-rose-700 dark:text-rose-300">
                          {lm("تصفير النجوم والتقدم لبدء رحلة جديدة؟")}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setProgress(DEFAULT_PROGRESS);
                              setConfirmResetProgress(false);
                              showToast(
                                lm("تم تصفير رحلة البطل بنجاح"),
                                "info"
                              );
                            }}
                            className="min-h-[38px] px-3 rounded-lg bg-rose-600 text-white text-xs font-black cursor-pointer"
                          >
                            {lm("تأكيد")}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmResetProgress(false)}
                            className="min-h-[38px] px-2.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                          >
                            {lm("إلغاء")}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmResetProgress(true)}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw size={15} />
                        <span>{lm("بدء رحلة جديدة (تصفير النجوم)")}</span>
                      </button>
                    )}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};

export default LittleMuslim;
