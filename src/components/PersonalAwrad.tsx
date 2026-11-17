import { awradText as pa } from "../i18n/personalAwradText";
import { useTranslation } from "../i18n";
import React, {
  useState,
  useMemo,
  useRef,
  useEffect,
  useCallback,
} from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Plus,
  Sparkles,
  BookOpen,
  Heart,
  Star,
  Droplets,
  Bookmark,
  Pin,
  PinOff,
  Check,
  CheckCircle2,
  RotateCcw,
  Edit3,
  Trash2,
  Copy,
  Share2,
  SlidersHorizontal,
  X,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Maximize2,
  List,
  Download,
  Upload,
  Sun,
  Moon,
  Clock,
  BedDouble,
  Layers,
  Wand2,
  Flame,
  Palette,
  Target,
  Volume2,
  VolumeX,
  Play,
  Pause,
  TrendingUp,
  Feather,
  Timer,
  CheckCheck,
  Award,
  Zap,
  Filter,
  StickyNote,
  LayoutGrid,
  ListChecks,
  Grid3x3,
  Columns2,
  Rows3,
  ArrowUpDown,
  Flower2,
  NotebookPen,
  Minus,
  Type,
  ALargeSmall,
  AlignJustify,
  GripVertical,
  FolderPlus,
  FolderOpen,
  FolderKanban,
  ArrowUp,
  ArrowDown,
  Compass,
  Tags,
  ShieldAlert,
  AlertTriangle,
  Lock,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useAppContext } from "../AppContext";
import {
  PersonalWirdCategory,
  PersonalWirdItem,
  PersonalWirdTimeSlot,
} from "../types";
import { BackButton } from "./ui/BackButton";
import {
  cn,
  copyTextToClipboard,
  shareContent,
  triggerHaptic,
} from "../lib/utils";
import { GOOGLE_PLAY_URL as PLAY_STORE_URL } from "../lib/appLinks";
import {
  checkInputSafety,
  validateFieldsSafety,
  dispatchSafetyWarning,
  type InputSafetyResult,
} from "../services/personalAwradSafety";
import { savePersonalAwradFile } from "../lib/personalAwradFiles";
import {
  personalDayKey,
  exportPersonalAwrad,
  parsePersonalAwradBackup,
} from "../services/personalAwradState";
import { useAppStability } from "../services/stabilityManager";
import {
  playTasbihBeadClick,
  startAmbientSoundscape,
  stopAmbientSoundscape,
  setAmbientVolume,
} from "../lib/spiritualAudio";
// ==========================================
// 1. Theme System for Personal Awrad
// ==========================================
export interface PersonalAwradTheme {
  id: string;
  name: string;
  subtitle: string;
  isDarkTheme?: boolean;
  badgeBg: string;
  swatchGradient: string;
  bannerGradient: string;
  bannerBorder: string;
  bannerShadow: string;
  primaryButton: string;
  primaryButtonHover: string;
  accentText: string;
  accentBg: string;
  accentBorder: string;
  activeRingColor: string;
  cardDoneBorder: string;
  cardHighlight: string;
  focusBg: string;
  focusAccentText: string;
}
export const PERSONAL_AWRAD_THEMES: PersonalAwradTheme[] = [
  {
    id: "ruby",
    name: "العقيق اليماني",
    subtitle: "قرمزي ملكي وياقوت أصيل",
    badgeBg:
      "bg-rose-500/20 text-rose-700 dark:text-rose-200 border-rose-300 dark:border-rose-700",
    swatchGradient: "from-rose-600 via-rose-700 to-red-950",
    bannerGradient: "from-rose-700 via-rose-800 to-red-950",
    bannerBorder: "border-rose-400/30",
    bannerShadow: "shadow-rose-950/25",
    primaryButton: "bg-rose-600 hover:bg-rose-700 text-white",
    primaryButtonHover: "hover:bg-rose-700",
    accentText: "text-rose-600 dark:text-rose-400",
    accentBg: "bg-rose-50 dark:bg-rose-950/40",
    accentBorder: "border-rose-200 dark:border-rose-800",
    activeRingColor: "#e11d48",
    cardDoneBorder: "border-rose-400/70 dark:border-rose-700/60",
    cardHighlight: "hover:border-rose-300 dark:hover:border-rose-800/80",
    focusBg: "bg-rose-950/30 border-rose-800/40",
    focusAccentText: "text-rose-400",
  },
  {
    id: "emerald",
    name: "الزمرد النبوي",
    subtitle: "روضة خضراء وسكينة نبوية",
    badgeBg:
      "bg-emerald-500/20 text-emerald-700 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700",
    swatchGradient: "from-emerald-600 via-teal-700 to-emerald-950",
    bannerGradient: "from-emerald-700 via-teal-800 to-emerald-950",
    bannerBorder: "border-emerald-400/30",
    bannerShadow: "shadow-emerald-950/25",
    primaryButton: "bg-emerald-600 hover:bg-emerald-700 text-white",
    primaryButtonHover: "hover:bg-emerald-700",
    accentText: "text-emerald-600 dark:text-emerald-400",
    accentBg: "bg-emerald-50 dark:bg-emerald-950/40",
    accentBorder: "border-emerald-200 dark:border-emerald-800",
    activeRingColor: "#059669",
    cardDoneBorder: "border-emerald-400/70 dark:border-emerald-700/60",
    cardHighlight: "hover:border-emerald-300 dark:hover:border-emerald-800/80",
    focusBg: "bg-emerald-950/30 border-emerald-800/40",
    focusAccentText: "text-emerald-400",
  },
  {
    id: "sapphire",
    name: "اللازورد الأندلسي",
    subtitle: "أزرق ملكي وسماء مكة",
    badgeBg:
      "bg-sky-500/20 text-sky-700 dark:text-sky-200 border-sky-300 dark:border-sky-700",
    swatchGradient: "from-sky-600 via-blue-800 to-indigo-950",
    bannerGradient: "from-sky-700 via-blue-900 to-slate-950",
    bannerBorder: "border-sky-400/30",
    bannerShadow: "shadow-blue-950/25",
    primaryButton: "bg-sky-600 hover:bg-sky-700 text-white",
    primaryButtonHover: "hover:bg-sky-700",
    accentText: "text-sky-600 dark:text-sky-400",
    accentBg: "bg-sky-50 dark:bg-sky-950/40",
    accentBorder: "border-sky-200 dark:border-sky-800",
    activeRingColor: "#0284c7",
    cardDoneBorder: "border-sky-400/70 dark:border-sky-700/60",
    cardHighlight: "hover:border-sky-300 dark:hover:border-sky-800/80",
    focusBg: "bg-sky-950/30 border-sky-800/40",
    focusAccentText: "text-sky-400",
  },
  {
    id: "amber",
    name: "العنبر السلطاني",
    subtitle: "ذهب خالص ودفء أصيل",
    badgeBg:
      "bg-amber-500/20 text-amber-700 dark:text-amber-200 border-amber-300 dark:border-amber-700",
    swatchGradient: "from-amber-600 via-amber-700 to-yellow-950",
    bannerGradient: "from-amber-600 via-amber-700 to-yellow-950",
    bannerBorder: "border-amber-400/30",
    bannerShadow: "shadow-amber-950/25",
    primaryButton: "bg-amber-600 hover:bg-amber-700 text-white",
    primaryButtonHover: "hover:bg-amber-700",
    accentText: "text-amber-600 dark:text-amber-400",
    accentBg: "bg-amber-50 dark:bg-amber-950/40",
    accentBorder: "border-amber-200 dark:border-amber-800",
    activeRingColor: "#d97706",
    cardDoneBorder: "border-amber-400/70 dark:border-amber-700/60",
    cardHighlight: "hover:border-amber-300 dark:hover:border-amber-800/80",
    focusBg: "bg-amber-950/30 border-amber-800/40",
    focusAccentText: "text-amber-400",
  },
  {
    id: "amethyst",
    name: "الخزامى المكي",
    subtitle: "بنفسج نقي وخشوع هادئ",
    badgeBg:
      "bg-purple-500/20 text-purple-700 dark:text-purple-200 border-purple-300 dark:border-purple-700",
    swatchGradient: "from-purple-700 via-violet-800 to-slate-950",
    bannerGradient: "from-purple-800 via-violet-900 to-slate-950",
    bannerBorder: "border-purple-400/30",
    bannerShadow: "shadow-purple-950/25",
    primaryButton: "bg-purple-600 hover:bg-purple-700 text-white",
    primaryButtonHover: "hover:bg-purple-700",
    accentText: "text-purple-600 dark:text-purple-400",
    accentBg: "bg-purple-50 dark:bg-purple-950/40",
    accentBorder: "border-purple-200 dark:border-purple-800",
    activeRingColor: "#9333ea",
    cardDoneBorder: "border-purple-400/70 dark:border-purple-700/60",
    cardHighlight: "hover:border-purple-300 dark:hover:border-purple-800/80",
    focusBg: "bg-purple-950/30 border-purple-800/40",
    focusAccentText: "text-purple-400",
  },
  {
    id: "obsidian",
    name: "المسك الفاحم",
    subtitle: "رخام الحرمين وكحل الحجاز",
    isDarkTheme: true,
    badgeBg: "bg-stone-800 text-amber-300 border-amber-400/40",
    swatchGradient: "from-stone-800 via-zinc-900 to-black",
    bannerGradient: "from-stone-900 via-zinc-900 to-black",
    bannerBorder: "border-amber-500/40",
    bannerShadow: "shadow-black/50",
    primaryButton:
      "bg-stone-800 hover:bg-black text-amber-300 border border-amber-400/40",
    primaryButtonHover: "hover:bg-black",
    accentText: "text-amber-600 dark:text-amber-400",
    accentBg: "bg-stone-100 dark:bg-stone-900/60",
    accentBorder: "border-stone-300 dark:border-stone-800",
    activeRingColor: "#eab308",
    cardDoneBorder: "border-amber-500/70 dark:border-amber-500/60",
    cardHighlight: "hover:border-amber-400/40 dark:hover:border-amber-600/40",
    focusBg: "bg-stone-900/60 border-amber-500/30",
    focusAccentText: "text-amber-300",
  },
  {
    id: "midnight_indigo",
    name: "ليل التهجد",
    subtitle: "كحلي حبري ونجوم الفجر",
    isDarkTheme: true,
    badgeBg: "bg-indigo-950 text-indigo-200 border-indigo-400/35",
    swatchGradient: "from-slate-800 via-indigo-950 to-black",
    bannerGradient: "from-slate-950 via-indigo-950 to-slate-900",
    bannerBorder: "border-indigo-400/35",
    bannerShadow: "shadow-indigo-950/50",
    primaryButton:
      "bg-indigo-950 hover:bg-slate-900 text-indigo-100 border border-indigo-400/35",
    primaryButtonHover: "hover:bg-slate-900",
    accentText: "text-indigo-700 dark:text-indigo-300",
    accentBg: "bg-indigo-50 dark:bg-indigo-950/50",
    accentBorder: "border-indigo-200 dark:border-indigo-800",
    activeRingColor: "#4f46e5",
    cardDoneBorder: "border-indigo-500/70 dark:border-indigo-500/60",
    cardHighlight: "hover:border-indigo-400/50 dark:hover:border-indigo-600/50",
    focusBg: "bg-indigo-950/50 border-indigo-700/40",
    focusAccentText: "text-indigo-300",
  },
  {
    id: "deep_emerald_night",
    name: "روض الليل",
    subtitle: "أخضر زمردي داكن وهادئ",
    isDarkTheme: true,
    badgeBg: "bg-emerald-950 text-emerald-200 border-emerald-400/35",
    swatchGradient: "from-emerald-900 via-teal-950 to-slate-950",
    bannerGradient: "from-emerald-950 via-teal-950 to-black",
    bannerBorder: "border-emerald-500/35",
    bannerShadow: "shadow-emerald-950/50",
    primaryButton:
      "bg-emerald-950 hover:bg-teal-950 text-emerald-100 border border-emerald-400/35",
    primaryButtonHover: "hover:bg-teal-950",
    accentText: "text-emerald-700 dark:text-emerald-300",
    accentBg: "bg-emerald-50 dark:bg-emerald-950/50",
    accentBorder: "border-emerald-200 dark:border-emerald-800",
    activeRingColor: "#047857",
    cardDoneBorder: "border-emerald-500/70 dark:border-emerald-500/60",
    cardHighlight:
      "hover:border-emerald-400/50 dark:hover:border-emerald-600/50",
    focusBg: "bg-emerald-950/50 border-emerald-700/40",
    focusAccentText: "text-emerald-300",
  },
  {
    id: "dark_oud",
    name: "العود الفاخر",
    subtitle: "بني عودي داكن ولمسة ذهب",
    isDarkTheme: true,
    badgeBg: "bg-stone-900 text-amber-200 border-amber-500/35",
    swatchGradient: "from-[#3A2518] via-[#22150D] to-black",
    bannerGradient: "from-[#2A1B12] via-[#1B110B] to-[#0B0704]",
    bannerBorder: "border-amber-500/35",
    bannerShadow: "shadow-black/55",
    primaryButton:
      "bg-[#2A1B12] hover:bg-[#1B110B] text-amber-200 border border-amber-500/35",
    primaryButtonHover: "hover:bg-[#1B110B]",
    accentText: "text-amber-700 dark:text-amber-300",
    accentBg: "bg-amber-50 dark:bg-amber-950/50",
    accentBorder: "border-amber-200 dark:border-amber-800",
    activeRingColor: "#b45309",
    cardDoneBorder: "border-amber-500/70 dark:border-amber-500/60",
    cardHighlight: "hover:border-amber-500/45 dark:hover:border-amber-600/45",
    focusBg: "bg-stone-900/70 border-amber-600/35",
    focusAccentText: "text-amber-300",
  },
  {
    id: "crimson_velvet",
    name: "مخمل الياقوت",
    subtitle: "عنابي داكن وفخامة شرقية",
    isDarkTheme: true,
    badgeBg: "bg-[#3B0A1E] text-rose-200 border-rose-400/35",
    swatchGradient: "from-[#58122E] via-[#2D0817] to-black",
    bannerGradient: "from-[#420C22] via-[#270613] to-[#110308]",
    bannerBorder: "border-rose-400/35",
    bannerShadow: "shadow-rose-950/55",
    primaryButton:
      "bg-[#3B0A1E] hover:bg-[#270613] text-rose-100 border border-rose-400/35",
    primaryButtonHover: "hover:bg-[#270613]",
    accentText: "text-rose-700 dark:text-rose-300",
    accentBg: "bg-rose-50 dark:bg-rose-950/50",
    accentBorder: "border-rose-200 dark:border-rose-800",
    activeRingColor: "#9f1239",
    cardDoneBorder: "border-rose-500/70 dark:border-rose-500/60",
    cardHighlight: "hover:border-rose-400/45 dark:hover:border-rose-600/45",
    focusBg: "bg-rose-950/50 border-rose-700/40",
    focusAccentText: "text-rose-300",
  },
];
function getTheme(themeId: string): PersonalAwradTheme {
  return (
    PERSONAL_AWRAD_THEMES.find((t) => t.id === themeId) ||
    PERSONAL_AWRAD_THEMES[0]
  );
}
// ==========================================
// 1B. Notebook Card Shapes & Paper Colors (Easy Notes Style)
// ==========================================
export type NotebookCardStyleId =
  | "lined_journal"
  | "sticky_pastel"
  | "bullet_grid"
  | "botanical_parchment"
  | "minimal_checklist"
  | "glass_modern";
export interface NotebookCardStyleMeta {
  id: NotebookCardStyleId;
  name: string;
  subtitle: string;
  tag: string;
}
export const NOTEBOOK_CARD_STYLES: NotebookCardStyleMeta[] = [
  {
    id: "lined_journal",
    name: "المفكرة المسطّرة",
    subtitle: "صفحة كلاسيكية بحلقات وسطور",
    tag: "أصلي",
  },
  {
    id: "sticky_pastel",
    name: "ملصقات ملونة",
    subtitle: "ورق باستيل مبهج بطية علوية",
    tag: "ملون",
  },
  {
    id: "bullet_grid",
    name: "دفتر النقاط الشبكي",
    subtitle: "خلفية نقطية منظمة ودقيقة",
    tag: "بولت",
  },
  {
    id: "botanical_parchment",
    name: "الورق المزهر",
    subtitle: "زخرفة نباتية هادئة وإطار لطيف",
    tag: "فني",
  },
  {
    id: "minimal_checklist",
    name: "قائمة المهام المدمجة",
    subtitle: "إنجاز سريع بتصميم مضغوط",
    tag: "سريع",
  },
  {
    id: "glass_modern",
    name: "البطاقة الزجاجية",
    subtitle: "مظهر عصري شفاف ومتوهج",
    tag: "عصري",
  },
];
export interface NotebookPaperColorMeta {
  id: string;
  name: string;
  isDark?: boolean;
  swatchClass: string;
  cardSurface: string;
  headerSurface: string;
  sheetSurface: string;
}
export const NOTEBOOK_PAPER_COLORS: NotebookPaperColorMeta[] = [
  {
    id: "auto",
    name: "كريمي دافئ",
    swatchClass:
      "bg-gradient-to-br from-[#EFE3C8] via-[#E8D7B5] to-[#D6E8D8] border-stone-400",
    cardSurface:
      "bg-[#F4ECDC] dark:bg-[#172030] border-[#DFD0B5] dark:border-slate-700/90",
    headerSurface:
      "bg-[#EAE0CA]/95 dark:bg-slate-950/65 border-[#DBCAAB] dark:border-slate-800",
    sheetSurface:
      "bg-[#FAF4E8] dark:bg-slate-900/80 border-[#E2D4BA] dark:border-slate-800",
  },
  {
    id: "amber",
    name: "ليموني دافئ",
    swatchClass: "bg-amber-300 border-amber-500",
    cardSurface:
      "bg-[#FCECA8] dark:bg-[#2B220D] border-amber-300 dark:border-amber-800/75",
    headerSurface:
      "bg-amber-200/85 dark:bg-amber-950/60 border-amber-300/90 dark:border-amber-800/70",
    sheetSurface:
      "bg-[#FEF6D3] dark:bg-[#1F1909] border-amber-300/75 dark:border-amber-800/50",
  },
  {
    id: "mint",
    name: "نعناعي هادئ",
    swatchClass: "bg-emerald-300 border-emerald-500",
    cardSurface:
      "bg-[#CEFAEA] dark:bg-[#0C2920] border-emerald-300 dark:border-emerald-800/75",
    headerSurface:
      "bg-emerald-200/80 dark:bg-emerald-950/60 border-emerald-300/90 dark:border-emerald-800/70",
    sheetSurface:
      "bg-[#E8FDF3] dark:bg-[#092018] border-emerald-300/75 dark:border-emerald-800/50",
  },
  {
    id: "sky",
    name: "سماوي صافي",
    swatchClass: "bg-sky-300 border-sky-500",
    cardSurface:
      "bg-[#CFEBFD] dark:bg-[#0D2338] border-sky-300 dark:border-sky-800/75",
    headerSurface:
      "bg-sky-200/80 dark:bg-sky-950/60 border-sky-300/90 dark:border-sky-800/70",
    sheetSurface:
      "bg-[#EAF6FE] dark:bg-[#0A1B2C] border-sky-300/75 dark:border-sky-800/50",
  },
  {
    id: "lavender",
    name: "خزامى ناعم",
    swatchClass: "bg-violet-300 border-violet-500",
    cardSurface:
      "bg-[#E4DBFE] dark:bg-[#201638] border-violet-300 dark:border-violet-800/75",
    headerSurface:
      "bg-violet-200/80 dark:bg-violet-950/60 border-violet-300/90 dark:border-violet-800/70",
    sheetSurface:
      "bg-[#F3EEFF] dark:bg-[#18102C] border-violet-300/75 dark:border-violet-800/50",
  },
  {
    id: "rose",
    name: "وردي لطيف",
    swatchClass: "bg-rose-300 border-rose-500",
    cardSurface:
      "bg-[#FFD8DF] dark:bg-[#31131C] border-rose-300 dark:border-rose-800/75",
    headerSurface:
      "bg-rose-200/80 dark:bg-rose-950/60 border-rose-300/90 dark:border-rose-800/70",
    sheetSurface:
      "bg-[#FFEFF2] dark:bg-[#250F16] border-rose-300/75 dark:border-rose-800/50",
  },
  {
    id: "warm",
    name: "كرافت تراثي",
    swatchClass: "bg-[#DFC19B] border-[#B28B5D]",
    cardSurface:
      "bg-[#EEDCC2] dark:bg-[#261E14] border-[#D3B68F] dark:border-stone-700",
    headerSurface:
      "bg-[#E3CBA9]/90 dark:bg-stone-900/70 border-[#D3B68F] dark:border-stone-700",
    sheetSurface:
      "bg-[#F7EBDA] dark:bg-[#1D1710] border-[#DBC2A0] dark:border-stone-800",
  },
  {
    id: "midnight_slate",
    name: "كحلي ليلي",
    isDark: true,
    swatchClass: "bg-[#0F172A] border-slate-400",
    cardSurface: "bg-[#0F172A] border-slate-700/90",
    headerSurface: "bg-[#090F1E]/95 border-slate-800/90",
    sheetSurface: "bg-[#17233B] border-slate-700/75",
  },
  {
    id: "charcoal_obsidian",
    name: "فحمي أنيق",
    isDark: true,
    swatchClass: "bg-[#18181B] border-zinc-400",
    cardSurface: "bg-[#18181B] border-zinc-700/90",
    headerSurface: "bg-[#101013]/95 border-zinc-800/90",
    sheetSurface: "bg-[#212126] border-zinc-700/75",
  },
  {
    id: "forest_night",
    name: "أخضر غابات",
    isDark: true,
    swatchClass: "bg-[#0A251C] border-emerald-500",
    cardSurface: "bg-[#0A231B] border-emerald-800/80",
    headerSurface: "bg-[#061812]/95 border-emerald-900/80",
    sheetSurface: "bg-[#103025] border-emerald-800/65",
  },
  {
    id: "deep_indigo",
    name: "نيلي غامق",
    isDark: true,
    swatchClass: "bg-[#17153B] border-indigo-400",
    cardSurface: "bg-[#17153B] border-indigo-800/80",
    headerSurface: "bg-[#100E2B]/95 border-indigo-900/85",
    sheetSurface: "bg-[#211E4F] border-indigo-800/65",
  },
  {
    id: "royal_plum",
    name: "بنفسجي داكن",
    isDark: true,
    swatchClass: "bg-[#261233] border-purple-400",
    cardSurface: "bg-[#261233] border-purple-800/80",
    headerSurface: "bg-[#1B0C25]/95 border-purple-900/85",
    sheetSurface: "bg-[#331944] border-purple-800/65",
  },
  {
    id: "burgundy_wine",
    name: "عنابي غامق",
    isDark: true,
    swatchClass: "bg-[#30101A] border-rose-500",
    cardSurface: "bg-[#2F0F19] border-rose-900/80",
    headerSurface: "bg-[#210A11]/95 border-rose-950/90",
    sheetSurface: "bg-[#3D1522] border-rose-800/65",
  },
  {
    id: "espresso_dark",
    name: "قهوة داكنة",
    isDark: true,
    swatchClass: "bg-[#261A13] border-amber-600",
    cardSurface: "bg-[#251A13] border-amber-900/75",
    headerSurface: "bg-[#1A120C]/95 border-stone-800/90",
    sheetSurface: "bg-[#31231A] border-amber-900/60",
  },
];
function getCategoryStickyPaperColorId(category: PersonalWirdCategory): string {
  switch (category) {
    case "dhikr":
      return "mint";
    case "prophetic_dua":
      return "sky";
    case "quranic_dua":
      return "lavender";
    case "salawat":
      return "amber";
    case "istighfar":
      return "rose";
    default:
      return "warm";
  }
}
function getPaperColorMeta(colorId: string): NotebookPaperColorMeta {
  return (
    NOTEBOOK_PAPER_COLORS.find((c) => c.id === colorId) ||
    NOTEBOOK_PAPER_COLORS[0]
  );
}
// ==========================================
// 2. Categories & Metadata
// ==========================================
interface CategoryMeta {
  id: PersonalWirdCategory;
  label: string;
  shortLabel: string;
  accentText: string;
  darkSurfaceText: string;
  accentBg: string;
  accentBorder: string;
  barColor: string;
  icon: React.ReactNode;
}
const CATEGORY_LIST: CategoryMeta[] = [
  {
    id: "dhikr",
    label: "ذكر وتسبيح",
    shortLabel: "ذكر",
    accentText: "text-emerald-700 dark:text-emerald-300",
    darkSurfaceText: "text-emerald-300",
    accentBg: "bg-emerald-50 dark:bg-emerald-950/50",
    accentBorder: "border-emerald-200 dark:border-emerald-800/60",
    barColor: "bg-emerald-500",
    icon: <Sparkles size={16} />,
  },
  {
    id: "prophetic_dua",
    label: "دعاء نبوي",
    shortLabel: "نبوي",
    accentText: "text-teal-700 dark:text-teal-300",
    darkSurfaceText: "text-teal-300",
    accentBg: "bg-teal-50 dark:bg-teal-950/50",
    accentBorder: "border-teal-200 dark:border-teal-800/60",
    barColor: "bg-teal-500",
    icon: <Heart size={16} />,
  },
  {
    id: "quranic_dua",
    label: "دعاء قرآني",
    shortLabel: "قرآني",
    accentText: "text-indigo-700 dark:text-indigo-300",
    darkSurfaceText: "text-indigo-300",
    accentBg: "bg-indigo-50 dark:bg-indigo-950/50",
    accentBorder: "border-indigo-200 dark:border-indigo-800/60",
    barColor: "bg-indigo-500",
    icon: <BookOpen size={16} />,
  },
  {
    id: "salawat",
    label: "صلاة على النبي ﷺ",
    shortLabel: "صلوات",
    accentText: "text-amber-700 dark:text-amber-300",
    darkSurfaceText: "text-amber-300",
    accentBg: "bg-amber-50 dark:bg-amber-950/50",
    accentBorder: "border-amber-200 dark:border-amber-800/60",
    barColor: "bg-amber-500",
    icon: <Star size={16} />,
  },
  {
    id: "istighfar",
    label: "استغفار وتوبة",
    shortLabel: "استغفار",
    accentText: "text-sky-700 dark:text-sky-300",
    darkSurfaceText: "text-sky-300",
    accentBg: "bg-sky-50 dark:bg-sky-950/50",
    accentBorder: "border-sky-200 dark:border-sky-800/60",
    barColor: "bg-sky-500",
    icon: <Droplets size={16} />,
  },
  {
    id: "other",
    label: "ورد خاص",
    shortLabel: "خاص",
    accentText: "text-violet-700 dark:text-violet-300",
    darkSurfaceText: "text-violet-300",
    accentBg: "bg-violet-50 dark:bg-violet-950/50",
    accentBorder: "border-violet-200 dark:border-violet-800/60",
    barColor: "bg-violet-500",
    icon: <Bookmark size={16} />,
  },
];
const TIME_SLOTS: {
  id: PersonalWirdTimeSlot;
  label: string;
  icon: React.ReactNode;
}[] = [
  { id: "anytime", label: "كل الأوقات", icon: <Clock size={14} /> },
  { id: "daily", label: "يومي", icon: <Flame size={14} /> },
  { id: "emergency", label: "طوارئ وكرب", icon: <Zap size={14} /> },
  { id: "before_sleep", label: "قبل النوم", icon: <BedDouble size={14} /> },
  { id: "morning", label: "ورد الصباح", icon: <Sun size={14} /> },
  { id: "evening", label: "ورد المساء", icon: <Moon size={14} /> },
  { id: "after_prayer", label: "دبر الصلوات", icon: <Layers size={14} /> },
  { id: "sleeping", label: "عند النوم", icon: <BedDouble size={14} /> },
];
// ==========================================
// 2B. Customizable Daily Categories (تصنيفات الأوراد القابلة للتخصيص)
// ==========================================
type CustomCategoryIconId =
  | "sun"
  | "moon"
  | "prayer"
  | "sleep"
  | "sparkles"
  | "heart"
  | "book"
  | "star"
  | "bookmark"
  | "compass";
type CustomCategoryColorId =
  | "amber"
  | "indigo"
  | "emerald"
  | "sky"
  | "rose"
  | "violet";
interface CustomAwradCategory {
  id: string;
  name: string;
  iconId: CustomCategoryIconId;
  colorId: CustomCategoryColorId;
}
const CUSTOM_CATEGORY_COLORS: Record<
  CustomCategoryColorId,
  {
    id: CustomCategoryColorId;
    name: string;
    textClass: string;
    darkSurfaceTextClass: string;
    bgClass: string;
    borderClass: string;
    barClass: string;
    swatchClass: string;
  }
> = {
  amber: {
    id: "amber",
    name: "كهرماني",
    textClass: "text-amber-700 dark:text-amber-300",
    darkSurfaceTextClass: "text-amber-300",
    bgClass: "bg-amber-50 dark:bg-amber-950/50",
    borderClass: "border-amber-300/80 dark:border-amber-800/70",
    barClass: "bg-amber-500",
    swatchClass: "bg-amber-500",
  },
  indigo: {
    id: "indigo",
    name: "نيلي",
    textClass: "text-indigo-700 dark:text-indigo-300",
    darkSurfaceTextClass: "text-indigo-300",
    bgClass: "bg-indigo-50 dark:bg-indigo-950/50",
    borderClass: "border-indigo-300/80 dark:border-indigo-800/70",
    barClass: "bg-indigo-500",
    swatchClass: "bg-indigo-500",
  },
  emerald: {
    id: "emerald",
    name: "زمردي",
    textClass: "text-emerald-700 dark:text-emerald-300",
    darkSurfaceTextClass: "text-emerald-300",
    bgClass: "bg-emerald-50 dark:bg-emerald-950/50",
    borderClass: "border-emerald-300/80 dark:border-emerald-800/70",
    barClass: "bg-emerald-500",
    swatchClass: "bg-emerald-500",
  },
  sky: {
    id: "sky",
    name: "سماوي",
    textClass: "text-sky-700 dark:text-sky-300",
    darkSurfaceTextClass: "text-sky-300",
    bgClass: "bg-sky-50 dark:bg-sky-950/50",
    borderClass: "border-sky-300/80 dark:border-sky-800/70",
    barClass: "bg-sky-500",
    swatchClass: "bg-sky-500",
  },
  rose: {
    id: "rose",
    name: "وردي",
    textClass: "text-rose-700 dark:text-rose-300",
    darkSurfaceTextClass: "text-rose-300",
    bgClass: "bg-rose-50 dark:bg-rose-950/50",
    borderClass: "border-rose-300/80 dark:border-rose-800/70",
    barClass: "bg-rose-500",
    swatchClass: "bg-rose-500",
  },
  violet: {
    id: "violet",
    name: "بنفسجي",
    textClass: "text-violet-700 dark:text-violet-300",
    darkSurfaceTextClass: "text-violet-300",
    bgClass: "bg-violet-50 dark:bg-violet-950/50",
    borderClass: "border-violet-300/80 dark:border-violet-800/70",
    barClass: "bg-violet-500",
    swatchClass: "bg-violet-500",
  },
};
const CUSTOM_CATEGORY_ICON_OPTIONS: {
  id: CustomCategoryIconId;
  label: string;
}[] = [
  { id: "sun", label: "صباح" },
  { id: "moon", label: "مساء" },
  { id: "prayer", label: "صلاة" },
  { id: "sleep", label: "نوم" },
  { id: "sparkles", label: "تسبيح" },
  { id: "heart", label: "دعاء" },
  { id: "book", label: "قرآن" },
  { id: "star", label: "مميز" },
  { id: "bookmark", label: "ورد" },
  { id: "compass", label: "سفر" },
];
function renderCustomCategoryIcon(
  iconId: CustomCategoryIconId,
  size: number = 14
): React.ReactNode {
  switch (iconId) {
    case "sun":
      return <Sun size={size} />;
    case "moon":
      return <Moon size={size} />;
    case "prayer":
      return <Layers size={size} />;
    case "sleep":
      return <BedDouble size={size} />;
    case "sparkles":
      return <Sparkles size={size} />;
    case "heart":
      return <Heart size={size} />;
    case "book":
      return <BookOpen size={size} />;
    case "star":
      return <Star size={size} />;
    case "compass":
      return <Compass size={size} />;
    case "bookmark":
    default:
      return <Bookmark size={size} />;
  }
}
const DEFAULT_CUSTOM_CATEGORIES: CustomAwradCategory[] = [
  { id: "cat_morning", name: "أذكار الصباح", iconId: "sun", colorId: "amber" },
  {
    id: "cat_evening",
    name: "أذكار المساء",
    iconId: "moon",
    colorId: "indigo",
  },
  {
    id: "cat_prayer",
    name: "أذكار الصلاة",
    iconId: "prayer",
    colorId: "emerald",
  },
  { id: "cat_sleep", name: "أذكار النوم", iconId: "sleep", colorId: "sky" },
  {
    id: "cat_general",
    name: "أوراد يومية عامة",
    iconId: "bookmark",
    colorId: "violet",
  },
];
const DEFAULT_CUSTOM_CAT_IDS = new Set(
  DEFAULT_CUSTOM_CATEGORIES.map((c) => c.id)
);
const SUGGESTED_CUSTOM_CATEGORY_PRESETS: {
  name: string;
  iconId: CustomCategoryIconId;
  colorId: CustomCategoryColorId;
}[] = [
  { name: "أذكار الاستيقاظ", iconId: "sun", colorId: "amber" },
  { name: "أدعية الرزق والبركة", iconId: "sparkles", colorId: "emerald" },
  { name: "أذكار بعد الفجر", iconId: "star", colorId: "sky" },
  { name: "أوراد يوم الجمعة", iconId: "book", colorId: "indigo" },
  { name: "أذكار السفر والخروج", iconId: "compass", colorId: "violet" },
  { name: "أدعية التفريج والهم", iconId: "heart", colorId: "rose" },
];
function inferCustomCatIdFromTimeSlot(
  timeSlot: PersonalWirdTimeSlot,
  categories: CustomAwradCategory[]
): string {
  const bySlot: Record<PersonalWirdTimeSlot, string> = {
    morning: "cat_morning",
    evening: "cat_evening",
    after_prayer: "cat_prayer",
    sleeping: "cat_sleep",
    daily: "cat_general",
    emergency: "cat_general",
    before_sleep: "cat_sleep",
    anytime: "cat_general",
  };
  const preferredId = bySlot[timeSlot] || "cat_general";
  if (categories.some((c) => c.id === preferredId)) return preferredId;
  if (categories.some((c) => c.id === "cat_general")) return "cat_general";
  return categories[0]?.id || "cat_general";
}
function resolveItemCustomCategoryId(
  item: PersonalWirdItem,
  categories: CustomAwradCategory[]
): string {
  if (
    item.customCategoryId &&
    categories.some((c) => c.id === item.customCategoryId)
  ) {
    return item.customCategoryId;
  }
  return inferCustomCatIdFromTimeSlot(item.timeSlot, categories);
}
function inferTimeSlotFromCustomCategoryId(
  customCatId?: string
): PersonalWirdTimeSlot | undefined {
  switch (customCatId) {
    case "cat_morning":
      return "morning";
    case "cat_evening":
      return "evening";
    case "cat_prayer":
      return "after_prayer";
    case "cat_sleep":
      return "sleeping";
    case "cat_general":
      return "anytime";
    default:
      return undefined;
  }
}
const COUNT_PRESETS = [1, 3, 7, 10, 33, 100];
const FONT_OPTIONS = [
  { id: "Amiri", label: "الأميري (تراثي أصيل)" },
  { id: "Scheherazade New", label: "شهرزاد (نسخ واضح)" },
  { id: "Tajawal", label: "تجوال (عصري ومريح)" },
  { id: "Cairo", label: "القاهرة (حديث وبارز)" },
];
const FONT_SIZE_PRESETS = [
  { px: 16, label: "صغير" },
  { px: 20, label: "متوازن" },
  { px: 24, label: "مريح" },
  { px: 28, label: "كبير" },
  { px: 34, label: "مُكبّر" },
];
const LINE_HEIGHT_OPTIONS = [
  { val: 1.75, label: "متقارب" },
  { val: 2.05, label: "متوازن" },
  { val: 2.35, label: "واسع ومريح" },
];
function getFontSizeTierLabel(px: number): string {
  if (px <= 17) return pa("دقيق ومضغوط");
  if (px <= 21) return pa("متوازن للقراءة اليومية");
  if (px <= 25) return pa("مريح للعين");
  if (px <= 30) return pa("كبير وواضح");
  return pa("خط عريض ومُكبّر");
}
const GRAND_GOAL_PRESETS = [100, 300, 500, 1000, 2000];
// Hadiths about Dhikr virtues
const DHIKR_VIRTUES = [
  "«مَثَلُ الَّذِي يَذْكُرُ رَبَّهُ وَالَّذِي لا يَذْكُرُ رَبَّهُ، مَثَلُ الحَيِّ وَالمَيِّتِ» — متفق عليه",
  "«أَلَا أُنَبِّئُكُمْ بِخَيْرِ أَعْمَالِكُمْ، وَأَزْكَاهَا عِنْدَ مَلِيكِكُمْ... ذِكْرُ اللَّهِ» — سنن الترمذي",
  "«كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ، ثَقِيلَتَانِ فِي المِيزَانِ، حَبِيبَتَانِ إِلَى الرَّحْمَنِ: سُبْحَانَ اللَّهِ وَبِحَمْدِهِ» — متفق عليه",
  "«أَحَبُّ الْكَلَامِ إِلَى اللَّهِ أَرْبَعٌ: سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ» — صحيح مسلم",
  "«مَنْ صَلَّى عَلَيَّ صَلَاةً صَلَّى اللَّهُ عَلَيْهِ بِهَا عَشْرًا» — صحيح مسلم",
  "«يَقُولُ اللَّهُ تَعَالَى: أَنَا عِنْدَ ظَنِّ عَبْدِي بِي، وَأَنَا مَعَهُ إِذَا ذَكَرَنِي...» — متفق عليه",
];
interface StarterTemplate {
  title: string;
  text: string;
  category: PersonalWirdCategory;
  timeSlot: PersonalWirdTimeSlot;
  targetCount: number;
  sourceOrNote: string;
}
const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    title: "جامع الدعاء القرآني",
    text: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
    category: "quranic_dua",
    timeSlot: "anytime",
    targetCount: 3,
    sourceOrNote: "سورة البقرة - آية ٢٠١",
  },
  {
    title: "دعاء ذي النون عند الكرب",
    text: "لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ",
    category: "quranic_dua",
    timeSlot: "anytime",
    targetCount: 7,
    sourceOrNote: "سورة الأنبياء - آية ٨٧",
  },
  {
    title: "دعاء التوفيق والتيسير",
    text: "رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي وَاحْلُلْ عُقْدَةً مِنْ لِسَانِي يَفْقَهُوا قَوْلِي",
    category: "quranic_dua",
    timeSlot: "anytime",
    targetCount: 3,
    sourceOrNote: "سورة طه - آية ٢٥-٢٨",
  },
  {
    title: "دعاء طلب الثبات والهداية",
    text: "رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِنْ لَدُنْكَ رَحْمَةً إِنَّكَ أَنْتَ الْوَهَّابُ",
    category: "quranic_dua",
    timeSlot: "after_prayer",
    targetCount: 1,
    sourceOrNote: "سورة آل عمران - آية ٨",
  },
  {
    title: "دعاء المغفرة والرضوان",
    text: "رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِنْ ذُرِّيَّتِي ۚ رَبَّنَا وَتَقَبَّلْ دُعَاءِ",
    category: "quranic_dua",
    timeSlot: "anytime",
    targetCount: 3,
    sourceOrNote: "سورة إبراهيم - آية ٤٠",
  },
  {
    title: "دعاء الشكر وبر الوالدين",
    text: "رَبِّ أَوْزِعْنِي أَنْ أَشْكُرَ نِعْمَتَكَ الَّتِي أَنْعَمْتَ عَلَيَّ وَعَلَىٰ وَالِدَيَّ وَأَنْ أَعْمَلَ صَالِحًا تَرْضَاهُ وَأَدْخِلْنِي بِرَحْمَتِكَ فِي عِبَادِكَ الصَّالِحِينَ",
    category: "quranic_dua",
    timeSlot: "anytime",
    targetCount: 3,
    sourceOrNote: "سورة النمل - آية ١٩",
  },
  {
    title: "دعاء قبول الأعمال والبركة",
    text: "رَبَّنَا تَقَبَّلْ مِنَّا ۖ إِنَّكَ أَنْتَ السَّمِيعُ الْعَلِيمُ وَتُبْ عَلَيْنَا إِنَّكَ أَنْتَ التَّوَّابُ الرَّحِيمُ",
    category: "quranic_dua",
    timeSlot: "anytime",
    targetCount: 5,
    sourceOrNote: "سورة البقرة - آية ١٢٧-١٢٨",
  },
  {
    title: "دعاء إصلاح الشأن والتفويض",
    text: "يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ",
    category: "prophetic_dua",
    timeSlot: "morning",
    targetCount: 3,
    sourceOrNote: "حديث نبوي صحيح · حسن الألباني",
  },
  {
    title: "سؤال العفو والعافية",
    text: "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي",
    category: "prophetic_dua",
    timeSlot: "evening",
    targetCount: 1,
    sourceOrNote: "سنن أبي داود وابن ماجه",
  },
  {
    title: "دعاء نور القلب والبصيرة",
    text: "اللَّهُمَّ اجْعَلْ فِي قَلْبِي نُورًا، وَفِي بَصَرِي نُورًا، وَفِي سَمْعِي نُورًا، وَعَنْ يَمِينِي نُورًا، وَعَنْ يَسَارِي نُورًا",
    category: "prophetic_dua",
    timeSlot: "anytime",
    targetCount: 1,
    sourceOrNote: "صحيح مسلم · دعاء الاستفتاح والنور",
  },
  {
    title: "دعاء العافية في الأبدان والأسماع",
    text: "اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ",
    category: "prophetic_dua",
    timeSlot: "morning",
    targetCount: 3,
    sourceOrNote: "سنن أبي داود · أذكار الصباح والمساء",
  },
  {
    title: "الكلمتان الخفيفتان الثقيلتان",
    text: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ",
    category: "dhikr",
    timeSlot: "anytime",
    targetCount: 100,
    sourceOrNote: "متفق عليه · خفيفتان على اللسان ثقيلتان في الميزان",
  },
  {
    title: "الصلاة على النبي ﷺ",
    text: "اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى نَبِيِّنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ",
    category: "salawat",
    timeSlot: "anytime",
    targetCount: 10,
    sourceOrNote: "من صلى عليَّ صلاة صلى الله عليه بها عشراً",
  },
  {
    title: "الاستغفار الجامع",
    text: "أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ الَّذِي لَا إِلَهَ إِلَّا هُوَ الْحَيَّ الْقَيُّومَ وَأَتُوبُ إِلَيْهِ",
    category: "istighfar",
    timeSlot: "anytime",
    targetCount: 3,
    sourceOrNote: "غُفر له وإن كان فرَّ من الزحف",
  },
  {
    title: "كفاية الله وتفريج الهم",
    text: "حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ",
    category: "other",
    timeSlot: "morning",
    targetCount: 7,
    sourceOrNote: "كفاه الله ما أهمه من أمر الدنيا والآخرة",
  },
  {
    title: "حكمة بالغة في الصبر واليقين",
    text: "اصبر جميلًا، واصبر لحكم ربك فإنك بأعيننا. من لزم الاستغفار جعل الله له من كل هم فرجا ومن كل ضيق مخرجا.",
    category: "other",
    timeSlot: "anytime",
    targetCount: 1,
    sourceOrNote: "حكمة إيمانية وتوجيه نبوي مبارك",
  },
  {
    title: "موعظة في اغتنام الأوقات",
    text: "اغتنم خمساً قبل خمس: شبابك قبل هرمك، وصحتك قبل سقمك، وفراغك قبل شغلك، وغناك قبل فقرك، وحياتك قبل موتك.",
    category: "other",
    timeSlot: "anytime",
    targetCount: 1,
    sourceOrNote: "موعظة نبوية جامعة · المستدرك على الصحيحين",
  },
  {
    title: "حكمة في التوكل واليقين",
    text: "توكل على الله حق توكله، واعلم أن الرضا بما قسم الله لك هو أروح للقلب وأعظم لليقين في السراء والضراء.",
    category: "other",
    timeSlot: "anytime",
    targetCount: 1,
    sourceOrNote: "حكمة سلفية صافية وموعظة جامعة",
  },
];
function getCategoryMeta(id: PersonalWirdCategory): CategoryMeta {
  return CATEGORY_LIST.find((c) => c.id === id) || CATEGORY_LIST[0];
}
function getTimeSlotLabel(id: PersonalWirdTimeSlot): string {
  return pa(TIME_SLOTS.find((s) => s.id === id)?.label) || pa("كل الأوقات");
}
function showToastMessage(
  message: string,
  type: "success" | "info" | "error" = "success"
) {
  window.dispatchEvent(
    new CustomEvent("show-toast", { detail: { message, type } })
  );
}
interface PersonalStreakData {
  streakDays: number;
  bestStreak: number;
  lastActiveDate: string;
  activeDates: string[];
}
function loadStreakData(): PersonalStreakData {
  try {
    const raw = localStorage.getItem("personal_awrad_streak_v1");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        typeof parsed.streakDays === "number" &&
        Array.isArray(parsed.activeDates)
      ) {
        return {
          streakDays: Math.max(0, parsed.streakDays),
          bestStreak: Math.max(0, Number(parsed.bestStreak) || 0),
          lastActiveDate:
            typeof parsed.lastActiveDate === "string"
              ? parsed.lastActiveDate
              : "",
          activeDates: parsed.activeDates.filter(
            (day: unknown) =>
              typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day)
          ),
        };
      }
    }
  } catch {
    // ignore
  }
  return { streakDays: 0, bestStreak: 0, lastActiveDate: "", activeDates: [] };
}
// Real-Time Smart Recommendation
function getSmartRecommendation(): {
  slot: PersonalWirdTimeSlot;
  category?: PersonalWirdCategory;
  periodName: string;
  badgeText: string;
  suggestionText: string;
} {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 12) {
    return {
      slot: "morning",
      category: "dhikr",
      periodName: pa("ورد الصباح والبركة"),
      badgeText: pa("وقت الصباح المبارك ☀️"),
      suggestionText: pa(
        "استفتح نهارك بأذكار الصباح والتوكل على الله لبسط البركة"
      ),
    };
  } else if (hour >= 12 && hour < 16) {
    return {
      slot: "after_prayer",
      category: "prophetic_dua",
      periodName: pa("أدعية النهار وتيسير الرزق"),
      badgeText: pa("أوقات السعي والظهيرة 🌤️"),
      suggestionText: pa(
        "اربط كدّ النهار بالدعاء وصلاح الحال والاستعانة بالله"
      ),
    };
  } else if (hour >= 16 && hour < 19) {
    return {
      slot: "evening",
      category: "dhikr",
      periodName: pa("ورد المساء وحصن الحفظ"),
      badgeText: pa("وقت الأصيل والمساء 🌇"),
      suggestionText: pa("حصّن نفسك بأوراد المساء واستجلب السكينة إلى قلبك"),
    };
  } else if (hour >= 19 && hour < 23) {
    return {
      slot: "anytime",
      category: "salawat",
      periodName: pa("الصلاة على النبي ﷺ والسكينة"),
      badgeText: pa("ساعات المساء الهادئة 🌙"),
      suggestionText: pa(
        "أكثر من الصلاة على النبي ﷺ والاستغفار بعد عناء اليوم"
      ),
    };
  } else {
    return {
      slot: "sleeping",
      category: "istighfar",
      periodName: pa("ورد السحر وسيد الاستغفار"),
      badgeText: pa("جوف الليل والوتر 🌌"),
      suggestionText: pa("ساعة النزول الإلهي وقرب الإجابة؛ استغفر وناجِ مولاك"),
    };
  }
}
// ==========================================
// Spiritual Rank & Energy System
// ==========================================
export interface SpiritualRank {
  title: string;
  badge: string;
  level: string;
  description: string;
  prevThreshold: number;
  nextThreshold: number;
}
export const getSpiritualRank = (count: number): SpiritualRank => {
  if (count <= 0) {
    return {
      title: pa("استفتح بالذكر 🌿"),
      badge: pa("نور البداية"),
      level: pa("المستفتح"),
      description: pa("ابدأ بقراءة وردك الأول لتشعل همة اليوم"),
      prevThreshold: 0,
      nextThreshold: 30,
    };
  }
  if (count < 30) {
    return {
      title: pa("بداية مباركة ☀️"),
      badge: pa("غرس أول"),
      level: pa("الذاكر"),
      description: pa("خطوتك الأولى في روضة الذكر اليوم"),
      prevThreshold: 0,
      nextThreshold: 30,
    };
  }
  if (count < 100) {
    return {
      title: pa("همة متوقدة ⚡"),
      badge: pa("سعي مشكور"),
      level: pa("المجتهد"),
      description: pa("ثبات جميل وإقبال على التسبيح"),
      prevThreshold: 30,
      nextThreshold: 100,
    };
  }
  if (count < 300) {
    return {
      title: pa("سابق بالخيرات 🌟"),
      badge: pa("قلب حاضر"),
      level: pa("المقرّب"),
      description: pa("اقتربت من بلوغ التمام في أورادك"),
      prevThreshold: 100,
      nextThreshold: 300,
    };
  }
  if (count < 500) {
    return {
      title: pa("نور على نور ✨"),
      badge: pa("ذكر موصول"),
      level: pa("السابق"),
      description: pa("ما شاء الله! همة عالية تملأ الميزان"),
      prevThreshold: 300,
      nextThreshold: 500,
    };
  }
  return {
    title: pa("تاج الذاكرين 👑"),
    badge: pa("صفوة الذاكرين"),
    level: pa("الصفوة"),
    description: pa("تقبّل الله منك ورفع قدرك وأثابك الجزاء الأوفى"),
    prevThreshold: 500,
    nextThreshold: 1000,
  };
};
// Days of the week abbreviations in Arabic
const DAY_LETTERS = ["ح", "ن", "ث", "ر", "خ", "ج", "س"]; // Sun-Sat
interface DragHandleBind {
  attributes: ReturnType<typeof useSortable>["attributes"];
  listeners: ReturnType<typeof useSortable>["listeners"];
  isDragging: boolean;
}
const SortableWirdCard: React.FC<{
  id: string;
  disabled?: boolean;
  children: (drag: DragHandleBind) => React.ReactNode;
}> = ({ id, disabled = false, children }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });
  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    zIndex: isDragging ? 40 : undefined,
    position: isDragging ? "relative" : undefined,
  };
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn("h-full flex flex-col", isDragging && "select-none")}
    >
      {children({ attributes, listeners, isDragging })}
    </div>
  );
};
export const PersonalAwrad: React.FC = () => {
  const { currentLang, isRtl } = useTranslation();
  useAppStability({
    componentName: "PersonalAwrad",
    autoRecycleOnUnmount: true,
  });
  const {
    progress,
    settings,
    updateSettings,
    addPersonalWird,
    updatePersonalWird,
    deletePersonalWird,
    incrementPersonalWird,
    resetPersonalWirdCount,
    resetAllPersonalAwradDaily,
    togglePinPersonalWird,
    reorderPersonalAwrad,
    importPersonalAwrad,
    personalAwradDailyTotal,
    savePersonalAwradCategories,
  } = useAppContext();
  const personalAwrad = useMemo(
    () => progress.personalAwrad || [],
    [progress.personalAwrad]
  );
  // View & filter state
  const [selectedCategory, setSelectedCategory] = useState<
    "all" | PersonalWirdCategory
  >("all");
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<
    "all" | "pinned" | PersonalWirdTimeSlot
  >("all");
  const [selectedCustomCategoryId, setSelectedCustomCategoryId] = useState<
    "all" | string
  >("all");
  const [viewMode, setViewMode] = useState<"list" | "focus">("list");
  const [focusIndex, setFocusIndex] = useState(0);
  const [hideCompleted, setHideCompleted] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [clockMinute, setClockMinute] = useState(() =>
    Math.floor(Date.now() / 60000)
  );
  useEffect(() => {
    const timer = setInterval(
      () => setClockMinute(Math.floor(Date.now() / 60000)),
      15000
    );
    return () => clearInterval(timer);
  }, []);
  // Customizable Daily Categories (تصنيفات الأوراد القابلة للتخصيص)
  const [customCategories, setCustomCategories] = useState<
    CustomAwradCategory[]
  >(() => {
    try {
      const raw = localStorage.getItem("personal_awrad_custom_categories_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const restored = parsed.filter(
            (c: any) =>
              c &&
              typeof c.id === "string" &&
              typeof c.name === "string" &&
              c.name.trim()
          );
          return restored.length ? restored : DEFAULT_CUSTOM_CATEGORIES;
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_CUSTOM_CATEGORIES;
  });
  const persistCustomCategories = useCallback(
    (next: CustomAwradCategory[], move?: { ids: string[]; to: string }) => {
      const saved = savePersonalAwradCategories(next, move);
      if (saved) setCustomCategories(next);
      return saved;
    },
    [savePersonalAwradCategories]
  );
  const [groupByCustomCategory, setGroupByCustomCategory] = useState<boolean>(
    () => {
      try {
        const saved = localStorage.getItem("personal_awrad_grouped_v1");
        return saved === null ? true : saved === "true";
      } catch {
        return true;
      }
    }
  );
  const toggleGroupByCustomCategory = () => {
    setGroupByCustomCategory((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("personal_awrad_grouped_v1", String(next));
      } catch {
        // ignore
      }
      if (settings.hapticTasbihEnabled !== false) triggerHaptic("light");
      return next;
    });
  };
  const [collapsedCategoryIds, setCollapsedCategoryIds] = useState<
    Record<string, boolean>
  >(() => {
    try {
      const raw = localStorage.getItem("personal_awrad_collapsed_cats_v1");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const toggleCategorySectionCollapsed = (catId: string) => {
    setCollapsedCategoryIds((prev) => {
      const next = { ...prev, [catId]: !prev[catId] };
      try {
        localStorage.setItem(
          "personal_awrad_collapsed_cats_v1",
          JSON.stringify(next)
        );
      } catch {
        // ignore
      }
      return next;
    });
    if (settings.hapticTasbihEnabled !== false) triggerHaptic("light");
  };
  const [quickMoveCatItemId, setQuickMoveCatItemId] = useState<string | null>(
    null
  );
  // Collapsible Hero Card state (persisted, compact collapsed by default)
  const [isHeroCardCollapsed, setIsHeroCardCollapsed] = useState<boolean>(
    () => {
      try {
        const saved = localStorage.getItem("personal_awrad_hero_collapsed_v2");
        return saved === null ? true : saved === "true";
      } catch {
        return true;
      }
    }
  );
  const toggleHeroCardCollapsed = () => {
    setIsHeroCardCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("personal_awrad_hero_collapsed_v2", String(next));
      } catch {
        // ignore
      }
      if (settings.hapticTasbihEnabled !== false) triggerHaptic("light");
      return next;
    });
  };
  // Themes state (persisted)
  const [activeThemeId, setActiveThemeId] = useState<string>(() => {
    return localStorage.getItem("personal_awrad_theme_v2") || "ruby";
  });
  const currentTheme = useMemo(() => getTheme(activeThemeId), [activeThemeId]);
  const handleSelectTheme = (themeId: string) => {
    setActiveThemeId(themeId);
    try {
      localStorage.setItem("personal_awrad_theme_v2", themeId);
    } catch {
      // ignore
    }
    if (settings.hapticTasbihEnabled !== false) triggerHaptic("light");
    showToastMessage(
      pa("تم تفعيل ثيم «{{v0}}»", { v0: pa(getTheme(themeId).name) })
    );
  };
  // Grand Daily Goal state (persisted)
  const [dailyGrandGoal, setDailyGrandGoal] = useState<number>(() => {
    const saved = localStorage.getItem("personal_awrad_grand_goal");
    return saved ? Math.max(10, Number(saved) || 300) : 300;
  });
  const handleSelectGrandGoal = (goal: number) => {
    setDailyGrandGoal(goal);
    try {
      localStorage.setItem("personal_awrad_grand_goal", String(goal));
    } catch {
      // ignore
    }
    showToastMessage(pa("تم ضبط هدفك اليومي إلى {{v0}} تسبيحة", { v0: goal }));
  };
  // Habit Streak state (persisted)
  const [streakData, setStreakData] =
    useState<PersonalStreakData>(loadStreakData);
  // Display typography local preferences (persisted)
  const [fontFamily, setFontFamilyState] = useState<string>(() => {
    try {
      return (
        localStorage.getItem("personal_awrad_font_family_v1") ||
        settings.adhkarFontFamily ||
        "Amiri"
      );
    } catch {
      return settings.adhkarFontFamily || "Amiri";
    }
  });
  const setFontFamily = (nextFamily: string) => {
    setFontFamilyState(nextFamily);
    try {
      localStorage.setItem("personal_awrad_font_family_v1", nextFamily);
    } catch {
      // ignore
    }
    if (settings.hapticTasbihEnabled !== false) triggerHaptic("light");
  };
  const [fontSizePx, setFontSizePxState] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem("personal_awrad_font_size_v1"));
      return saved >= 14 && saved <= 38 ? saved : 21;
    } catch {
      return 21;
    }
  });
  const updateFontSizePx = (nextPx: number) => {
    const clamped = Math.min(38, Math.max(14, Math.round(nextPx)));
    setFontSizePxState(clamped);
    try {
      localStorage.setItem("personal_awrad_font_size_v1", String(clamped));
    } catch {
      // ignore
    }
  };
  const fontSize = `${fontSizePx}px`;
  const [lineHeightScale, setLineHeightScaleState] = useState<number>(() => {
    try {
      const saved = Number(
        localStorage.getItem("personal_awrad_line_height_v1")
      );
      return saved >= 1.6 && saved <= 2.5 ? saved : 2.05;
    } catch {
      return 2.05;
    }
  });
  const updateLineHeightScale = (nextScale: number) => {
    setLineHeightScaleState(nextScale);
    try {
      localStorage.setItem("personal_awrad_line_height_v1", String(nextScale));
    } catch {
      // ignore
    }
    if (settings.hapticTasbihEnabled !== false) triggerHaptic("light");
  };
  const [defaultPaperColorId, setDefaultPaperColorIdState] = useState<string>(
    () => {
      try {
        const saved = localStorage.getItem("personal_awrad_default_paper_v1");
        return saved && NOTEBOOK_PAPER_COLORS.some((c) => c.id === saved)
          ? saved
          : "auto";
      } catch {
        return "auto";
      }
    }
  );
  const handleSelectDefaultPaperColor = (colorId: string) => {
    setDefaultPaperColorIdState(colorId);
    try {
      localStorage.setItem("personal_awrad_default_paper_v1", colorId);
    } catch {
      // ignore
    }
    if (settings.hapticTasbihEnabled !== false) triggerHaptic("light");
    showToastMessage(
      pa("تم اعتماد لون خلفية «{{v0}}» للبطاقات", {
        v0: pa(getPaperColorMeta(colorId).name),
      })
    );
  };
  // Focus Mode enhancements (Web Audio & Auto-pace)
  const [ambientSoundType, setAmbientSoundType] = useState<
    "silent" | "bead" | "stream" | "breeze"
  >("silent");
  const [ambientVolumeLevel, setAmbientVolumeLevel] = useState<number>(0.25);
  const [autoPaceSec, setAutoPaceSec] = useState<number>(0); // 0 = off, 2, 3, 5
  const autoPaceTimerRef = useRef<NodeJS.Timeout | null>(null);
  // Notebook Card Style, Layout, Sort & Per-Card Paper Colors (persisted)
  const [cardStyleId, setCardStyleId] = useState<NotebookCardStyleId>(() => {
    try {
      const saved = localStorage.getItem(
        "personal_awrad_card_style_v1"
      ) as NotebookCardStyleId | null;
      return NOTEBOOK_CARD_STYLES.some((s) => s.id === saved)
        ? (saved as NotebookCardStyleId)
        : "lined_journal";
    } catch {
      return "lined_journal";
    }
  });
  const handleSelectCardStyle = (styleId: NotebookCardStyleId) => {
    setCardStyleId(styleId);
    try {
      localStorage.setItem("personal_awrad_card_style_v1", styleId);
    } catch {
      // ignore
    }
    if (settings.hapticTasbihEnabled !== false) triggerHaptic("light");
    const styleName =
      pa(NOTEBOOK_CARD_STYLES.find((s) => s.id === styleId)?.name) ||
      pa("المفكرة");
    showToastMessage(pa("تم تفعيل شكل «{{v0}}» للبطاقات", { v0: styleName }));
  };
  const [gridLayoutMode, setGridLayoutMode] = useState<"auto" | "single">(
    () => {
      return localStorage.getItem("personal_awrad_layout_v1") === "single"
        ? "single"
        : "auto";
    }
  );
  const handleSelectGridLayout = (mode: "auto" | "single") => {
    setGridLayoutMode(mode);
    try {
      localStorage.setItem("personal_awrad_layout_v1", mode);
    } catch {
      // ignore
    }
    if (settings.hapticTasbihEnabled !== false) triggerHaptic("light");
  };
  const [sortMode, setSortMode] = useState<
    "custom" | "pinned_newest" | "pending_first" | "most_recited"
  >(() => {
    const saved = localStorage.getItem("personal_awrad_sort_v1");
    if (
      saved === "custom" ||
      saved === "pending_first" ||
      saved === "most_recited"
    )
      return saved;
    return "pinned_newest";
  });
  const handleSelectSortMode = (
    mode: "custom" | "pinned_newest" | "pending_first" | "most_recited"
  ) => {
    setSortMode(mode);
    try {
      localStorage.setItem("personal_awrad_sort_v1", mode);
    } catch {
      // ignore
    }
    if (settings.hapticTasbihEnabled !== false) triggerHaptic("light");
  };
  const [cardPaperColors, setCardPaperColors] = useState<
    Record<string, string>
  >(() => {
    try {
      const raw = localStorage.getItem("personal_awrad_card_colors_v1");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const setPaperColorForItem = useCallback(
    (itemId: string, colorId: string) => {
      setCardPaperColors((prev) => {
        const next = { ...prev };
        if (!colorId || colorId === "auto") {
          delete next[itemId];
        } else {
          next[itemId] = colorId;
        }
        try {
          localStorage.setItem(
            "personal_awrad_card_colors_v1",
            JSON.stringify(next)
          );
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );
  const clearAllCardPaperOverrides = useCallback(() => {
    setCardPaperColors({});
    try {
      localStorage.removeItem("personal_awrad_card_colors_v1");
    } catch {
      // ignore
    }
    if (settings.hapticTasbihEnabled !== false) triggerHaptic("light");
    showToastMessage(
      pa("تم توحيد خلفية جميع البطاقات حسب اللون الافتراضي"),
      "info"
    );
  }, [settings.hapticTasbihEnabled]);
  // Modals state
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PersonalWirdItem | null>(null);
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const [isDisplayModalOpen, setIsDisplayModalOpen] = useState(false);
  const [isCategoriesModalOpen, setIsCategoriesModalOpen] = useState(false);
  const [isHeaderMenuOpen, setIsHeaderMenuOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<
    "cards" | "theme" | "font" | "goal" | "backup"
  >("cards");
  const [paperToneFilter, setPaperToneFilter] = useState<
    "all" | "light" | "dark"
  >("all");
  const sharePosterRef = useRef<HTMLDivElement>(null);
  const [isSharingPoster, setIsSharingPoster] = useState(false);
  const [shareCardItem, setShareCardItem] = useState<PersonalWirdItem | null>(
    null
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  // Category Manager Form state
  const [editingCustomCatId, setEditingCustomCatId] = useState<string | null>(
    null
  );
  const [catFormName, setCatFormName] = useState("");
  const [catFormIconId, setCatFormIconId] =
    useState<CustomCategoryIconId>("sun");
  const [catFormColorId, setCatFormColorId] =
    useState<CustomCategoryColorId>("amber");
  const [catFormError, setCatFormError] = useState<string | null>(null);
  // Form state
  const [formCategory, setFormCategory] =
    useState<PersonalWirdCategory>("dhikr");
  const [formCustomCategoryId, setFormCustomCategoryId] =
    useState<string>("cat_morning");
  const [formTitle, setFormTitle] = useState("");
  const [formText, setFormText] = useState("");
  const [formTargetCount, setFormTargetCount] = useState<number>(3);
  const [formTimeSlot, setFormTimeSlot] =
    useState<PersonalWirdTimeSlot>("anytime");
  const [formSourceOrNote, setFormSourceOrNote] = useState("");
  const [formPinned, setFormPinned] = useState(false);
  const [formAddToRandom, setFormAddToRandom] = useState(false);
  const [formPaperColor, setFormPaperColor] = useState<string>("auto");
  const [formError, setFormError] = useState<string | null>(null);
  const pendingNewColorRef = useRef<{
    text: string;
    colorId: string;
  } | null>(null);
  // Real-time strict content moderation for editor & category forms
  const titleFieldSafety = useMemo(
    () => checkInputSafety(formTitle),
    [formTitle]
  );
  const textFieldSafety = useMemo(() => checkInputSafety(formText), [formText]);
  const sourceFieldSafety = useMemo(
    () => checkInputSafety(formSourceOrNote),
    [formSourceOrNote]
  );
  const liveFormSafety = useMemo<InputSafetyResult>(() => {
    if (!titleFieldSafety.isSafe) return titleFieldSafety;
    if (!textFieldSafety.isSafe) return textFieldSafety;
    if (!sourceFieldSafety.isSafe) return sourceFieldSafety;
    return { isSafe: true };
  }, [titleFieldSafety, textFieldSafety, sourceFieldSafety]);
  const liveCatSafety = useMemo(
    () => checkInputSafety(catFormName),
    [catFormName]
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  // Virtues of dhikr rotating quote
  const [virtueIndex, setVirtueIndex] = useState(0);
  // Smart Real-time Recommendation
  const smartRec = useMemo(
    () => getSmartRecommendation(),
    [clockMinute, currentLang]
  );
  // Total recitations completed today across all personal awrad
  const todayRecitationsSum = useMemo(() => {
    return personalAwradDailyTotal;
  }, [personalAwradDailyTotal]);
  // Grand Goal Progress Percentage
  const grandGoalPct = useMemo(() => {
    return Math.min(
      100,
      Math.round((todayRecitationsSum / dailyGrandGoal) * 100)
    );
  }, [todayRecitationsSum, dailyGrandGoal]);
  // Statistics
  const stats = useMemo(() => {
    const total = personalAwrad.length;
    const completedToday = personalAwrad.filter(
      (item) => item.currentCount >= item.targetCount
    ).length;
    const totalRecitations = personalAwrad.reduce(
      (acc, item) => acc + (item.totalRecitations || 0),
      0
    );
    const hasAnyProgressToday = personalAwrad.some(
      (item) => item.currentCount > 0
    );
    const completionPct =
      total > 0 ? Math.round((completedToday / total) * 100) : 0;
    return {
      total,
      completedToday,
      totalRecitations,
      hasAnyProgressToday,
      completionPct,
    };
  }, [personalAwrad]);
  // First pending wird item for 1-tap direct action from the hero card
  const firstPendingItem = useMemo(() => {
    return (
      personalAwrad.find(
        (item) =>
          item.currentCount < item.targetCount &&
          validateFieldsSafety([item.title, item.text, item.sourceOrNote])
            .isSafe
      ) ||
      personalAwrad.find(
        (item) =>
          validateFieldsSafety([item.title, item.text, item.sourceOrNote])
            .isSafe
      ) ||
      null
    );
  }, [personalAwrad]);
  // Current spiritual rank based on recitations
  const spiritualRank = useMemo(
    () => getSpiritualRank(todayRecitationsSum),
    [todayRecitationsSum, currentLang]
  );
  // Next rank progress percentage
  const rankProgressPct = useMemo(() => {
    const range = spiritualRank.nextThreshold - spiritualRank.prevThreshold;
    if (range <= 0) return 100;
    const progressVal = todayRecitationsSum - spiritualRank.prevThreshold;
    return Math.min(100, Math.max(0, Math.round((progressVal / range) * 100)));
  }, [todayRecitationsSum, spiritualRank]);
  // Last 7 days history for streak visualization
  const last7Days = useMemo(() => {
    const days: {
      dateStr: string;
      dayLetter: string;
      isToday: boolean;
      isActive: boolean;
    }[] = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const dateStr = personalDayKey(d);
      const isToday = i === 0;
      const dayLetter = new Intl.DateTimeFormat(currentLang, {
        weekday: "short",
      }).format(d);
      const isActive =
        streakData.activeDates?.includes(dateStr) ||
        (isToday && todayRecitationsSum > 0);
      days.push({ dateStr, dayLetter, isToday, isActive });
    }
    return days;
  }, [streakData.activeDates, todayRecitationsSum, currentLang]);
  // Filtered and sorted list
  const filteredAwrad = useMemo(() => {
    const list = personalAwrad.filter((item) => {
      if (
        searchTerm.trim() &&
        ![item.title, item.text, item.sourceOrNote || ""]
          .join(" ")
          .normalize("NFKC")
          .toLocaleLowerCase()
          .includes(searchTerm.trim().normalize("NFKC").toLocaleLowerCase())
      )
        return false;
      if (selectedCategory !== "all" && item.category !== selectedCategory)
        return false;
      if (selectedTimeSlot === "pinned" && !item.isPinned) return false;
      if (
        selectedTimeSlot !== "all" &&
        selectedTimeSlot !== "pinned" &&
        item.timeSlot !== selectedTimeSlot
      ) {
        return false;
      }
      if (selectedCustomCategoryId !== "all") {
        const resolvedId = resolveItemCustomCategoryId(item, customCategories);
        if (resolvedId !== selectedCustomCategoryId) return false;
      }
      if (hideCompleted && item.currentCount >= item.targetCount) return false;
      return true;
    });
    if (sortMode === "custom") {
      return list;
    }
    return [...list].sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      if (sortMode === "pending_first") {
        const aDone = a.currentCount >= a.targetCount ? 1 : 0;
        const bDone = b.currentCount >= b.targetCount ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
      } else if (sortMode === "most_recited") {
        const diff = (b.totalRecitations || 0) - (a.totalRecitations || 0);
        if (diff !== 0) return diff;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [
    personalAwrad,
    selectedCategory,
    selectedTimeSlot,
    selectedCustomCategoryId,
    customCategories,
    hideCompleted,
    sortMode,
    searchTerm,
  ]);
  // Grouped Daily Awrad by User's Customizable Categories
  const groupedAwradSections = useMemo(() => {
    const byCatId = new Map<string, PersonalWirdItem[]>();
    for (const cat of customCategories) {
      byCatId.set(cat.id, []);
    }
    for (const item of filteredAwrad) {
      const cid = resolveItemCustomCategoryId(item, customCategories);
      const bucket = byCatId.get(cid);
      if (bucket) {
        bucket.push(item);
      } else {
        const fallbackId = customCategories[0]?.id;
        if (fallbackId) {
          const fb = byCatId.get(fallbackId) || [];
          fb.push(item);
          byCatId.set(fallbackId, fb);
        }
      }
    }
    const noSubFilter =
      selectedCategory === "all" &&
      selectedTimeSlot === "all" &&
      !hideCompleted;
    return customCategories
      .map((cat) => ({
        category: cat,
        items: byCatId.get(cat.id) || [],
      }))
      .filter(
        (sec) =>
          sec.items.length > 0 ||
          (noSubFilter && !DEFAULT_CUSTOM_CAT_IDS.has(sec.category.id))
      );
  }, [
    filteredAwrad,
    customCategories,
    selectedCategory,
    selectedTimeSlot,
    hideCompleted,
  ]);
  // Drag & Drop Reorder Sensors & Handler
  const dndSensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );
  const handleDragStartAwrad = useCallback(() => {
    if (settings.hapticTasbihEnabled !== false) triggerHaptic("light");
  }, [settings.hapticTasbihEnabled]);
  const handleDragEndScoped = useCallback(
    (event: DragEndEvent, listScope: PersonalWirdItem[]) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;
      const oldIndex = listScope.findIndex((item) => item.id === active.id);
      const newIndex = listScope.findIndex((item) => item.id === over.id);
      if (oldIndex === -1 || newIndex === -1) return;
      const reordered = arrayMove(listScope, oldIndex, newIndex);
      reorderPersonalAwrad(reordered.map((item) => item.id));
      if (sortMode !== "custom") {
        handleSelectSortMode("custom");
        showToastMessage(pa("تم التبديل للترتيب اليدوي حسب أولويتك"), "info");
      } else if (settings.hapticTasbihEnabled !== false) {
        triggerHaptic("light");
      }
    },
    [reorderPersonalAwrad, sortMode, settings.hapticTasbihEnabled]
  );
  const handleDragEndAwrad = useCallback(
    (event: DragEndEvent) => {
      handleDragEndScoped(event, filteredAwrad);
    },
    [handleDragEndScoped, filteredAwrad]
  );
  // Custom Category CRUD Helpers
  const openCategoryManagerModal = (catToEdit?: CustomAwradCategory) => {
    if (catToEdit) {
      setEditingCustomCatId(catToEdit.id);
      setCatFormName(pa(catToEdit.name));
      setCatFormIconId(catToEdit.iconId);
      setCatFormColorId(catToEdit.colorId);
    } else {
      setEditingCustomCatId(null);
      setCatFormName("");
      setCatFormIconId("sparkles");
      setCatFormColorId("emerald");
    }
    setCatFormError(null);
    setIsCategoriesModalOpen(true);
  };
  const handleSaveCustomCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = catFormName.trim();
    if (!cleaned) {
      setCatFormError(pa("يرجى إدخال اسم التصنيف"));
      return;
    }
    const safety = checkInputSafety(cleaned);
    if (!safety.isSafe) {
      const msg =
        pa(safety.reasonAr) ||
        pa(
          "تحذير هام: اسم التصنيف يحتوي على كلمات أو رموز غير مناسبة، يرجى التعديل."
        );
      setCatFormError(msg);
      dispatchSafetyWarning(msg);
      return;
    }
    const duplicate = customCategories.some(
      (c) => pa(c.name).trim() === cleaned && c.id !== editingCustomCatId
    );
    if (duplicate) {
      setCatFormError(pa("يوجد تصنيف بهذا الاسم بالفعل"));
      return;
    }
    if (editingCustomCatId) {
      const next = customCategories.map((c) =>
        c.id === editingCustomCatId
          ? {
              ...c,
              name: cleaned,
              iconId: catFormIconId,
              colorId: catFormColorId,
            }
          : c
      );
      if (!persistCustomCategories(next)) return;
      showToastMessage(pa("تم تحديث التصنيف «{{v0}}»", { v0: cleaned }));
    } else {
      const newCat: CustomAwradCategory = {
        id: `cat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: cleaned,
        iconId: catFormIconId,
        colorId: catFormColorId,
      };
      if (!persistCustomCategories([...customCategories, newCat])) return;
      setFormCustomCategoryId(newCat.id);
      showToastMessage(pa("تم إنشاء تصنيف «{{v0}}»", { v0: cleaned }));
    }
    setEditingCustomCatId(null);
    setCatFormName("");
    setCatFormError(null);
    if (settings.hapticTasbihEnabled !== false) triggerHaptic("success");
  };
  const handleMoveCustomCategory = (catId: string, dir: "up" | "down") => {
    const idx = customCategories.findIndex((c) => c.id === catId);
    if (idx === -1) return;
    const targetIdx = dir === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= customCategories.length) return;
    const next = arrayMove(customCategories, idx, targetIdx);
    if (!persistCustomCategories(next)) return;
    if (settings.hapticTasbihEnabled !== false) triggerHaptic("light");
  };
  const handleDeleteCustomCategory = (catId: string) => {
    if (customCategories.length <= 1) {
      showToastMessage(pa("يجب الإبقاء على تصنيف واحد على الأقل"), "info");
      return;
    }
    const remaining = customCategories.filter((c) => c.id !== catId);
    const fallbackId =
      remaining.find((c) => c.id === "cat_general")?.id || remaining[0].id;
    // Safely reassign cards belonging to deleted category so no card is lost
    const movingIds = personalAwrad
      .filter(
        (item) => resolveItemCustomCategoryId(item, customCategories) === catId
      )
      .map((item) => item.id);
    if (!persistCustomCategories(remaining, { ids: movingIds, to: fallbackId }))
      return;
    if (selectedCustomCategoryId === catId) setSelectedCustomCategoryId("all");
    if (formCustomCategoryId === catId) setFormCustomCategoryId(fallbackId);
    if (editingCustomCatId === catId) {
      setEditingCustomCatId(null);
      setCatFormName("");
    }
    showToastMessage(pa("تم حذف التصنيف ونقل أوراده بأمان"), "info");
  };
  const handleQuickAssignCustomCategory = (
    item: PersonalWirdItem,
    newCatId: string
  ) => {
    const inferredSlot = inferTimeSlotFromCustomCategoryId(newCatId);
    const saved = updatePersonalWird(item.id, {
      customCategoryId: newCatId,
      ...(inferredSlot ? { timeSlot: inferredSlot } : {}),
    });
    if (!saved) return;
    setQuickMoveCatItemId(null);
    const targetName =
      pa(customCategories.find((c) => c.id === newCatId)?.name) ||
      pa("التصنيف");
    if (settings.hapticTasbihEnabled !== false) triggerHaptic("light");
    showToastMessage(
      pa("تم نقل «{{v0}}» إلى {{v1}}", { v0: item.title, v1: targetName })
    );
  };
  // Ensure focusIndex stays in bounds
  const safeFocusIndex =
    filteredAwrad.length > 0
      ? Math.min(focusIndex, filteredAwrad.length - 1)
      : 0;
  const activeFocusItem = filteredAwrad[safeFocusIndex] || null;
  // Streak Registration helper
  const registerActivityForStreak = useCallback(() => {
    const today = personalDayKey();
    setStreakData((prev) => {
      if (prev.lastActiveDate === today) {
        return prev;
      }
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = personalDayKey(yesterday);
      const newStreakDays =
        prev.lastActiveDate === yesterdayStr ? prev.streakDays + 1 : 1;
      const newBest = Math.max(prev.bestStreak, newStreakDays);
      const updatedDates = Array.from(
        new Set([...(prev.activeDates || []), today])
      ).slice(-30);
      const nextState: PersonalStreakData = {
        streakDays: newStreakDays,
        bestStreak: newBest,
        lastActiveDate: today,
        activeDates: updatedDates,
      };
      try {
        localStorage.setItem(
          "personal_awrad_streak_v1",
          JSON.stringify(nextState)
        );
      } catch {
        // ignore
      }
      return nextState;
    });
  }, []);
  // Ambient sound handling
  const handleToggleAmbient = (
    type: "silent" | "bead" | "stream" | "breeze"
  ) => {
    setAmbientSoundType(type);
    if (type === "silent" || type === "bead") {
      stopAmbientSoundscape();
    } else {
      startAmbientSoundscape(type, ambientVolumeLevel);
    }
  };
  const handleVolumeChange = (newVol: number) => {
    setAmbientVolumeLevel(newVol);
    setAmbientVolume(newVol);
  };
  useEffect(() => {
    if (viewMode !== "focus") {
      stopAmbientSoundscape();
      setAmbientSoundType("silent");
    }
  }, [viewMode]);
  // Clean up ambient audio on unmount or when leaving focus mode
  useEffect(() => {
    return () => {
      stopAmbientSoundscape();
      if (autoPaceTimerRef.current) {
        clearInterval(autoPaceTimerRef.current);
      }
    };
  }, []);
  useEffect(() => {
    if (pendingNewColorRef.current) {
      const { text, colorId } = pendingNewColorRef.current;
      const created = personalAwrad.find((item) => item.text.trim() === text);
      if (created) {
        setPaperColorForItem(created.id, colorId);
        pendingNewColorRef.current = null;
      }
    }
  }, [personalAwrad, setPaperColorForItem]);
  const openAddModal = (
    prefill?: Partial<StarterTemplate> & {
      customCategoryId?: string;
    }
  ) => {
    setEditingItem(null);
    setFormCategory(
      prefill?.category ||
        (selectedCategory !== "all" ? selectedCategory : "dhikr")
    );
    const defaultCustomId =
      prefill?.customCategoryId ||
      (prefill?.timeSlot
        ? inferCustomCatIdFromTimeSlot(prefill.timeSlot, customCategories)
        : undefined) ||
      (selectedCustomCategoryId !== "all"
        ? selectedCustomCategoryId
        : customCategories[0]?.id || "cat_general");
    setFormCustomCategoryId(defaultCustomId);
    setFormTitle(prefill?.title || "");
    setFormText(prefill?.text || "");
    setFormTargetCount(prefill?.targetCount || 3);
    setFormTimeSlot(
      prefill?.timeSlot ||
        inferTimeSlotFromCustomCategoryId(defaultCustomId) ||
        (selectedTimeSlot !== "all" && selectedTimeSlot !== "pinned"
          ? selectedTimeSlot
          : "anytime")
    );
    setFormSourceOrNote(prefill?.sourceOrNote || "");
    setFormPinned(false);
    setFormAddToRandom(false);
    setFormPaperColor("auto");
    setFormError(null);
    setIsEditorOpen(true);
  };
  const openEditModal = (item: PersonalWirdItem) => {
    setEditingItem(item);
    setFormCategory(item.category);
    setFormCustomCategoryId(
      resolveItemCustomCategoryId(item, customCategories)
    );
    setFormTitle(item.title);
    setFormText(item.text);
    setFormTargetCount(item.targetCount);
    setFormTimeSlot(item.timeSlot);
    setFormSourceOrNote(item.sourceOrNote || "");
    setFormPinned(Boolean(item.isPinned));
    setFormAddToRandom(false);
    setFormPaperColor(cardPaperColors[item.id] || "auto");
    setFormError(null);
    setIsEditorOpen(true);
  };
  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedText = formText.trim();
    const cleanedTitle = formTitle.trim();
    const cleanedSource = formSourceOrNote.trim();
    if (!cleanedText) {
      setFormError(pa("يرجى كتابة نص الذكر أو الدعاء قبل الحفظ."));
      return;
    }
    for (const val of [cleanedText, cleanedTitle, cleanedSource]) {
      if (val) {
        const safety = checkInputSafety(val);
        if (!safety.isSafe) {
          const msg =
            pa(safety.reasonAr) ||
            pa(
              "تحذير هام: النص يحتوي على عبارات أو رموز غير مناسبة، يرجى التعديل."
            );
          setFormError(msg);
          dispatchSafetyWarning(msg);
          return;
        }
      }
    }
    const safeTarget = Math.min(
      10000,
      Math.max(1, Number(formTargetCount) || 1)
    );
    const fallbackTitle = pa(getCategoryMeta(formCategory).label);
    if (editingItem) {
      const saved = updatePersonalWird(editingItem.id, {
        title: cleanedTitle || fallbackTitle,
        text: cleanedText,
        category: formCategory,
        timeSlot: formTimeSlot,
        customCategoryId: formCustomCategoryId,
        targetCount: safeTarget,
        sourceOrNote: cleanedSource || undefined,
        isPinned: formPinned,
      });
      if (!saved) return;
      setPaperColorForItem(editingItem.id, formPaperColor);
      showToastMessage(pa("تم تحديث الذكر في أورادك الخاصة"));
    } else {
      if (formPaperColor && formPaperColor !== "auto") {
        pendingNewColorRef.current = {
          text: cleanedText,
          colorId: formPaperColor,
        };
      }
      const saved = addPersonalWird({
        title: cleanedTitle || fallbackTitle,
        text: cleanedText,
        category: formCategory,
        timeSlot: formTimeSlot,
        customCategoryId: formCustomCategoryId,
        targetCount: safeTarget,
        sourceOrNote: cleanedSource || undefined,
        isPinned: formPinned,
      });
      if (!saved) {
        pendingNewColorRef.current = null;
        return;
      }
      if (formAddToRandom) {
        const currentCustom = settings.customRandomAdhkar || [];
        if (!currentCustom.some((c) => c.trim() === cleanedText)) {
          updateSettings({
            customRandomAdhkar: [cleanedText, ...currentCustom],
          });
        }
      }
      showToastMessage(pa("تمت إضافة الذكر إلى أورادك الخاصة"));
    }
    if (settings.hapticTasbihEnabled !== false) triggerHaptic("success");
    setIsEditorOpen(false);
  };
  const handleQuickAddTemplate = (tpl: StarterTemplate) => {
    const alreadyExists = personalAwrad.some(
      (item) => item.text.trim() === tpl.text.trim()
    );
    if (alreadyExists) {
      showToastMessage(pa("هذا الذكر موجود بالفعل في أورادك الخاصة"), "info");
      return;
    }
    const saved = addPersonalWird({
      title: pa(tpl.title),
      text: tpl.text,
      category: tpl.category,
      timeSlot: tpl.timeSlot,
      customCategoryId: inferCustomCatIdFromTimeSlot(
        tpl.timeSlot,
        customCategories
      ),
      targetCount: tpl.targetCount,
      sourceOrNote: tpl.sourceOrNote,
      isPinned: false,
    });
    if (settings.hapticTasbihEnabled !== false) triggerHaptic("light");
    if (saved)
      showToastMessage(pa("تمت إضافة «{{v0}}» بنجاح", { v0: pa(tpl.title) }));
  };
  const handleCountIncrement = (item: PersonalWirdItem, amount: number = 1) => {
    const safety = validateFieldsSafety([
      item.title,
      item.text,
      item.sourceOrNote,
    ]);
    if (!safety.isSafe) {
      dispatchSafetyWarning(
        pa(
          "تحذير هام: تم إيقاف هذا الورد لاحتوائه على عبارات أو رموز غير مناسبة. يرجى تعديله أو حذفه."
        )
      );
      return;
    }
    const willCompleteNow =
      item.currentCount < item.targetCount &&
      item.currentCount + amount >= item.targetCount;
    if (!incrementPersonalWird(item.id, amount)) return;
    registerActivityForStreak();
    // Sound & tactile feedback
    if (ambientSoundType === "bead" && ambientVolumeLevel > 0)
      playTasbihBeadClick(ambientVolumeLevel);
    if (settings.hapticTasbihEnabled !== false) {
      triggerHaptic(willCompleteNow ? "success" : "light");
    }
    if (willCompleteNow) {
      showToastMessage(
        pa("تقبّل الله! أتممت «{{v0}}»", { v0: item.title }),
        "success"
      );
      if (viewMode === "focus" && safeFocusIndex < filteredAwrad.length - 1) {
        setTimeout(() => {
          setFocusIndex((prev) => Math.min(filteredAwrad.length - 1, prev + 1));
        }, 550);
      }
    }
  };
  const handleSafeCopyItem = (item: PersonalWirdItem) => {
    const safety = validateFieldsSafety([
      item.title,
      item.text,
      item.sourceOrNote,
    ]);
    if (!safety.isSafe) {
      dispatchSafetyWarning(
        pa(safety.reasonAr) ||
          pa("تحذير هام: يُمنع نسخ أو مشاركة محتوى مخالف لضوابط التطبيق.")
      );
      return;
    }
    copyTextToClipboard(item.text);
  };
  // Auto-Pace Rhythm Effect in Focus Mode
  useEffect(() => {
    if (autoPaceTimerRef.current) {
      clearInterval(autoPaceTimerRef.current);
      autoPaceTimerRef.current = null;
    }
    if (
      viewMode === "focus" &&
      autoPaceSec > 0 &&
      activeFocusItem &&
      !isEditorOpen &&
      !isDisplayModalOpen &&
      validateFieldsSafety([
        activeFocusItem.title,
        activeFocusItem.text,
        activeFocusItem.sourceOrNote,
      ]).isSafe
    ) {
      autoPaceTimerRef.current = setInterval(() => {
        if (document.visibilityState === "visible")
          handleCountIncrement(activeFocusItem, 1);
      }, autoPaceSec * 1000);
    }
    return () => {
      if (autoPaceTimerRef.current) {
        clearInterval(autoPaceTimerRef.current);
      }
    };
  }, [
    viewMode,
    autoPaceSec,
    activeFocusItem,
    isEditorOpen,
    isDisplayModalOpen,
    ambientSoundType,
    ambientVolumeLevel,
  ]);
  const handleOpenShareCard = (item: PersonalWirdItem) => {
    const safety = validateFieldsSafety([
      item.title,
      item.text,
      item.sourceOrNote,
    ]);
    if (!safety.isSafe) {
      dispatchSafetyWarning(
        pa(safety.reasonAr) ||
          pa(
            "تحذير هام: لا يمكن مشاركة هذه البطاقة لاحتوائها على عبارات أو رموز غير مناسبة لتطبيق أذكار المؤمن. يرجى تعديلها أولاً."
          )
      );
      return;
    }
    setShareCardItem(item);
  };
  const handleShareItem = async (item: PersonalWirdItem) => {
    const safety = validateFieldsSafety([
      item.title,
      item.text,
      item.sourceOrNote,
    ]);
    if (!safety.isSafe) {
      dispatchSafetyWarning(
        pa(safety.reasonAr) ||
          pa(
            "تحذير هام: يُمنع مشاركة أي محتوى غير لائق أو مخالف للآداب الإسلامية باسم تطبيق أذكار المؤمن. يرجى التعديل أولاً."
          )
      );
      return;
    }
    const meta = pa(getCategoryMeta(item.category).label);
    const shareBody = [
      `🌿 ${item.title} (${meta})`,
      "",
      item.text,
      item.sourceOrNote ? `\n📌 ${item.sourceOrNote}` : "",
      pa("\n— من أورادي الخاصة في تطبيق أذكار المؤمن"),
      PLAY_STORE_URL,
    ]
      .filter(Boolean)
      .join("\n");
    await shareContent(item.title, shareBody, PLAY_STORE_URL);
  };
  const handleExportAwrad = async () => {
    try {
      const payload = {
        type: "azkar_almumin_personal_awrad",
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        ...exportPersonalAwrad(personalAwrad),
      };
      await savePersonalAwradFile(
        "azkari-al-khasa.json",
        JSON.stringify(payload, null, 2),
        "application/json"
      );
      showToastMessage(pa("تم تصدير نسخة من أذكارك الخاصة"));
    } catch (error) {
      if (!/cancel|abort/i.test(String(error)))
        dispatchSafetyWarning(
          error instanceof Error ? error.message : undefined
        );
    }
  };
  const handleExportPoster = async () => {
    if (!shareCardItem || !sharePosterRef.current || isSharingPoster) return;
    const safety = validateFieldsSafety([
      shareCardItem.title,
      shareCardItem.text,
      shareCardItem.sourceOrNote,
    ]);
    if (!safety.isSafe) {
      dispatchSafetyWarning(pa(safety.reasonAr));
      return;
    }
    setIsSharingPoster(true);
    try {
      const { toPng } = await import("html-to-image");
      const data = await toPng(sharePosterRef.current, {
        pixelRatio: 2,
        backgroundColor: "#881337",
      });
      await savePersonalAwradFile("personal-wird-card.png", data, "image/png");
    } catch (error) {
      if (!/cancel|abort/i.test(String(error)))
        showToastMessage(
          pa("تعذر تصدير البطاقة. يرجى المحاولة مجدداً."),
          "error"
        );
    } finally {
      setIsSharingPoster(false);
    }
  };
  const handleImportFile = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToastMessage(
        pa("حجم الملف كبير جداً. الحد الأقصى 2 ميغابايت."),
        "error"
      );
      return;
    }
    try {
      const backup = parsePersonalAwradBackup(JSON.parse(await file.text()));
      if (!backup.items.length) {
        showToastMessage(
          pa("الملف لا يحتوي على أذكار صالحة للاستيراد"),
          "error"
        );
        return;
      }
      if (!importPersonalAwrad(backup.items, backup)) return;
      showToastMessage(pa("تم استيراد الأذكار والأوراد بنجاح"));
      setIsDisplayModalOpen(false);
      if (Object.keys(backup.preferences || {}).length)
        window.location.reload();
    } catch (error) {
      dispatchSafetyWarning(
        error instanceof Error
          ? error.message
          : pa("تعذر قراءة الملف. تأكد من اختيار ملف JSON صحيح.")
      );
    }
  };
  return (
    <div
      className="min-h-full flex flex-col bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
      dir={isRtl ? "rtl" : "ltr"}
    >
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-b border-slate-200/70 dark:border-slate-800/80 px-4 sm:px-6 py-3">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 basis-full sm:basis-0 sm:flex-1">
            <BackButton />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="text-base sm:text-xl font-black text-slate-900 dark:text-white leading-tight break-words">
                  {pa("أذكاري الخاصة")}
                </h1>
                <span
                  className={cn(
                    "text-[10px] font-black px-2 py-0.5 rounded-full border inline-flex items-center gap-1 shrink-0",
                    currentTheme.badgeBg
                  )}
                >
                  <Palette size={11} />
                  <span>{pa(currentTheme.name)}</span>
                </span>
              </div>
              <p className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 leading-relaxed">
                {pa("مساحتك الذكية للأوراد اليومية والأدعية المختارة")}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 w-full sm:w-auto shrink-0 relative">
            {/* Quick Tools & Settings Dropdown Menu */}
            <div className="static sm:relative">
              <button
                type="button"
                onClick={() => setIsHeaderMenuOpen((prev) => !prev)}
                className="min-h-[42px] px-3 rounded-xl flex items-center gap-1.5 text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors cursor-pointer shadow-2xs"
                title={pa("القائمة والإعدادات والأدوات")}
              >
                <SlidersHorizontal
                  size={16}
                  className={currentTheme.accentText}
                />
                <span>{pa("خيارات وأدوات")}</span>
                <ChevronDown
                  size={14}
                  className={cn(
                    "transition-transform duration-200",
                    isHeaderMenuOpen ? "rotate-180" : ""
                  )}
                />
              </button>

              {/* Dropdown Menu Popup */}
              {isHeaderMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsHeaderMenuOpen(false)}
                  />
                  <div data-testid="personal-awrad-tools" className="absolute inset-x-0 sm:inset-x-auto sm:left-0 mt-2 w-full sm:w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 z-50 p-2 space-y-1 text-start">
                    <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 mb-1">
                      <div className="text-xs font-black text-slate-900 dark:text-white">
                        {pa("خيارات أذكاري الخاصة")}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {pa("إدارة القوالب، الوضع، والثيمات")}
                      </div>
                    </div>

                    {filteredAwrad.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setViewMode((prev) =>
                            prev === "list" ? "focus" : "list"
                          );
                          setIsHeaderMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        {viewMode === "focus" ? (
                          <List size={16} className="text-amber-500" />
                        ) : (
                          <Maximize2 size={16} className="text-sky-500" />
                        )}
                        <span>
                          {viewMode === "focus"
                            ? pa("العودة لعرض القائمة العادية")
                            : pa("تشغيل وضع الخشوع والتركيز")}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setIsTemplatesOpen(true);
                        setIsHeaderMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <Wand2 size={16} className="text-amber-500" />
                      <span>{pa("قوالب الأذكار والأدعية الجاهزة")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSettingsTab("theme");
                        setIsDisplayModalOpen(true);
                        setIsHeaderMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <Palette size={16} className="text-rose-500" />
                      <span>{pa("الثيمات الملكية والمظهر والخطوط")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSettingsTab("cards");
                        setIsDisplayModalOpen(true);
                        setIsHeaderMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <NotebookPen size={16} className="text-emerald-500" />
                      <span>{pa("أنماط وأشكال بطاقات المفكرة")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSettingsTab("backup");
                        setIsDisplayModalOpen(true);
                        setIsHeaderMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <Download
                        size={16}
                        className="text-emerald-500 shrink-0"
                      />
                      <span>
                        {pa("تصدير ملف أورادي")} · {pa("استيراد ملف")}
                      </span>
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Primary Add Button */}
            <button
              type="button"
              onClick={() => openAddModal()}
              className={cn(
                "min-h-[42px] px-4 rounded-xl active:scale-95 text-white font-black text-xs sm:text-sm flex items-center gap-1.5 shadow-sm transition-all cursor-pointer",
                currentTheme.primaryButton
              )}
            >
              <Plus size={18} strokeWidth={2.5} />
              <span>{pa("إضافة")}</span>
            </button>
          </div>
        </div>
      </header>
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4">
        <input
          type="search"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder={pa("ابحث في أذكارك وأدعيتك")}
          aria-label={pa("البحث في أذكاري الخاصة")}
          className="w-full min-h-[44px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 text-sm"
        />
      </div>

      {/* Main Container */}
      <div className="flex-1 w-full max-w-5xl mx-auto px-3.5 sm:px-6 py-3 sm:py-4 pb-16 space-y-3 sm:space-y-4">
        {/* Hero Banner / Profile Card — Ultra-Compact Collapsible Layout for Small Screens */}
        <section
          className={cn(
            "rounded-2xl sm:rounded-3xl border shadow-lg text-white relative overflow-hidden transition-all duration-300",
            `bg-gradient-to-br ${currentTheme.bannerGradient}`,
            currentTheme.bannerBorder,
            currentTheme.bannerShadow,
            isHeroCardCollapsed
              ? "px-2.5 py-1.5 sm:px-3.5 sm:py-2"
              : "px-3 py-2.5 sm:px-4 sm:py-3"
          )}
        >
          {/* Subtle Ambient Islamic Arabesque Pattern */}
          <div className="absolute inset-0 opacity-10 pointer-events-none mix-blend-overlay">
            <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern
                  id="islamicPatternHero"
                  width="40"
                  height="40"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M20 0 L40 20 L20 40 L0 20 Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1"
                  />
                  <circle
                    cx="20"
                    cy="20"
                    r="6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.8"
                  />
                </pattern>
              </defs>
              <rect
                width="100%"
                height="100%"
                fill="url(#islamicPatternHero)"
              />
            </svg>
          </div>

          {/* ======================================================== */}
          {/* A. COLLAPSED MODE: Sleek single-row mobile status bar */}
          {/* ======================================================== */}
          {isHeroCardCollapsed ? (
            <div className="relative z-10 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={toggleHeroCardCollapsed}
                className="flex items-center gap-2 min-w-0 cursor-pointer select-none group flex-1 min-h-[44px] -my-0.5 text-right"
                title={pa("انقر لتوسيع بطاقة الأوراد وعرض الإحصائيات")}
              >
                <div className="w-8 h-8 rounded-lg bg-white/20 border border-white/25 flex items-center justify-center text-white shrink-0 shadow-inner group-hover:scale-105 transition-transform">
                  <Bookmark size={15} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-xs sm:text-sm font-black text-white truncate leading-tight">
                      {stats.total === 0
                        ? pa("أذكاري الخاصة")
                        : stats.completedToday === stats.total
                        ? pa("أتممت أورادك اليوم ✨")
                        : pa("أنجزت {{v0}} من {{v1}} ورد", {
                            v0: stats.completedToday,
                            v1: stats.total,
                          })}
                    </h3>
                    {stats.total > 0 && (
                      <span className="text-[11px] font-black text-amber-200 tabular-nums shrink-0">
                        · {stats.completionPct}%
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold text-white/80 leading-tight mt-0.5 tabular-nums truncate">
                    <span className="flex items-center gap-0.5 text-amber-300 shrink-0">
                      <Flame size={10} className="fill-amber-400" />
                      <span>
                        {streakData.streakDays}{" "}
                        {streakData.streakDays === 1 ? pa("يوم") : pa("أيام")}
                      </span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">
                      {todayRecitationsSum}/{dailyGrandGoal}
                      {pa("تسبيحة")}
                    </span>
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                {firstPendingItem && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCountIncrement(firstPendingItem, 1);
                    }}
                    className="min-h-[44px] -my-0.5 px-2.5 sm:px-3 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-95 text-stone-950 text-xs font-black flex items-center gap-1 transition-all shadow-sm cursor-pointer"
                    title={pa("تسبيح سريع: {{v0}}", {
                      v0: firstPendingItem.title,
                    })}
                  >
                    <Zap size={13} className="fill-stone-950 shrink-0" />
                    <span className="hidden md:inline max-w-[90px] truncate">
                      {firstPendingItem.title}
                    </span>
                    <span className="px-1 py-0.5 rounded bg-black/15 text-[10px] font-black tabular-nums">
                      +1
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={toggleHeroCardCollapsed}
                  className="min-h-[44px] min-w-[44px] -my-0.5 px-2 sm:px-2.5 rounded-xl bg-white/20 hover:bg-white/30 border border-white/25 text-white text-xs font-black flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all"
                  aria-label={pa("توسيع البطاقة التعريفية")}
                  title={pa("توسيع البطاقة وعرض الإحصائيات والأهداف")}
                >
                  <span className="hidden sm:inline">{pa("توسيع")}</span>
                  <ChevronDown size={16} strokeWidth={2.5} />
                </button>
              </div>
            </div>
          ) : (
            /* ======================================================== */
            /* B. EXPANDED MODE: Unified slim layout with hairline dividers */
            /* ======================================================== */
            <div className="relative z-10 space-y-2">
              {/* 1. Compact Header Row */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white shrink-0 shadow-inner">
                    <Bookmark size={16} />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[13px] sm:text-base font-black text-white truncate leading-tight">
                      {stats.total === 0
                        ? pa("ابدأ ببناء وردك اليومي الخاص")
                        : stats.completedToday === stats.total
                        ? pa("أتممت جميع أورادك لليوم ✨")
                        : pa("أنجزت {{v0}} من {{v1}} ورد", {
                            v0: stats.completedToday,
                            v1: stats.total,
                          })}
                    </h2>
                    <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold text-white/80 leading-tight mt-0.5 tabular-nums truncate">
                      <span className="flex items-center gap-0.5 text-amber-300 shrink-0">
                        <Flame size={11} className="fill-amber-400" />
                        <span>
                          {streakData.streakDays}{" "}
                          {streakData.streakDays === 1 ? pa("يوم") : pa("أيام")}
                        </span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">
                        {stats.totalRecitations}
                        {pa("قراءة")}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Reset + Collapse */}
                <div className="flex items-center gap-1 shrink-0">
                  {stats.hasAnyProgressToday &&
                    (confirmResetAll ? (
                      <div className="flex items-center gap-1 bg-white/20 border border-white/30 rounded-xl px-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            resetAllPersonalAwradDaily();
                            setConfirmResetAll(false);
                            showToastMessage(
                              pa("تم تصفير عدادات اليوم لجميع الأوراد")
                            );
                          }}
                          className="min-h-[44px] -my-1 px-2.5 rounded-lg bg-white text-slate-900 text-[11px] font-black cursor-pointer"
                        >
                          {pa("تصفير")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmResetAll(false)}
                          className="min-h-[44px] -my-1 px-2 rounded-lg text-[11px] font-bold text-white/90 cursor-pointer"
                        >
                          {pa("إلغاء")}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmResetAll(true)}
                        className="min-h-[44px] min-w-[44px] -my-1 px-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        title={pa("إعادة عدادات اليوم للصفر")}
                      >
                        <RotateCcw size={14} />
                        <span className="hidden sm:inline">{pa("تصفير")}</span>
                      </button>
                    ))}

                  <button
                    type="button"
                    onClick={toggleHeroCardCollapsed}
                    className="min-h-[44px] min-w-[44px] -my-1 px-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-black flex items-center justify-center gap-1 transition-colors cursor-pointer active:scale-95"
                    title={pa("طي البطاقة التعريفية")}
                    aria-label={pa("طي البطاقة التعريفية")}
                  >
                    <ChevronUp size={16} strokeWidth={2.5} />
                    <span className="hidden sm:inline">{pa("طي")}</span>
                  </button>
                </div>
              </div>

              {/* 2. Slim Rank + Daily Goal Progress + Inline Actions (no nested box bloat) */}
              <div className="pt-2 border-t border-white/12 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold leading-tight">
                  <span className="flex items-center gap-1 text-amber-200 font-black truncate">
                    <Sparkles size={12} className="text-amber-300 shrink-0" />
                    <span className="truncate">{pa(spiritualRank.title)}</span>
                    <span className="text-white/70 font-semibold hidden sm:inline">
                      ({pa(spiritualRank.level)})
                    </span>
                  </span>
                  <span className="tabular-nums font-black text-amber-200 shrink-0 flex items-center gap-1">
                    <Target size={11} className="text-amber-300" />
                    <span>
                      {todayRecitationsSum}/{dailyGrandGoal} ({grandGoalPct}%)
                    </span>
                  </span>
                </div>

                <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-400 transition-all duration-300"
                    style={{ width: `${grandGoalPct}%` }}
                  />
                </div>

                {(firstPendingItem ||
                  (stats.completedToday > 0 &&
                    stats.completedToday < stats.total)) && (
                  <div className="flex items-center gap-1.5 pt-0.5">
                    {firstPendingItem && (
                      <button
                        type="button"
                        onClick={() =>
                          handleCountIncrement(firstPendingItem, 1)
                        }
                        className="flex-1 min-w-0 min-h-[44px] -my-0.5 px-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-stone-950 text-xs font-black flex items-center justify-between gap-1.5 transition-all cursor-pointer shadow-sm"
                        title={pa("تسبيح سريع لـ «{{v0}}»", {
                          v0: firstPendingItem.title,
                        })}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <Zap size={13} className="fill-stone-950 shrink-0" />
                          <span className="truncate">
                            {firstPendingItem.title}
                          </span>
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-black/15 text-[10px] font-black tabular-nums shrink-0">
                          +1
                        </span>
                      </button>
                    )}

                    {stats.completedToday > 0 &&
                      stats.completedToday < stats.total && (
                        <button
                          type="button"
                          onClick={() => {
                            setHideCompleted((prev) => !prev);
                            if (settings.hapticTasbihEnabled !== false)
                              triggerHaptic("light");
                          }}
                          className={cn(
                            "min-h-[44px] -my-0.5 px-2.5 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer border shrink-0",
                            hideCompleted
                              ? "bg-amber-400 text-stone-900 border-amber-300 font-black"
                              : "bg-white/15 hover:bg-white/25 text-white border-white/20"
                          )}
                          title={pa("إظهار الأوراد المتبقية لليوم فقط")}
                        >
                          <Filter size={12} />
                          <span>
                            {hideCompleted
                              ? pa("الكل")
                              : pa("المتبقي ({{v0}})", {
                                  v0: stats.total - stats.completedToday,
                                })}
                          </span>
                        </button>
                      )}
                  </div>
                )}
              </div>

              {/* 3. Ultra-Compact Consistency Strip + Single-Line Theme Swatches */}
              <div className="pt-2 border-t border-white/12 grid grid-cols-1 md:grid-cols-2 gap-1.5 md:gap-3 items-center">
                {/* 7-Day Chain (Inline slim row) */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-[11px] font-bold text-white/90 shrink-0">
                    <TrendingUp
                      size={12}
                      className="text-emerald-300 shrink-0"
                    />
                    <span className="font-black">{pa("المواظبة")}</span>
                    <span className="text-[10px] text-white/65 tabular-nums">
                      ({streakData.bestStreak}
                      {pa("ي)")}
                    </span>
                  </div>
                  <div className="flex items-center justify-end gap-1">
                    {last7Days.map((d, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col items-center gap-0.5"
                      >
                        <span className="text-[8.5px] font-bold text-white/65 leading-none">
                          {d.dayLetter}
                        </span>
                        <div
                          className={cn(
                            "w-5 h-5 sm:w-6 sm:h-6 rounded-md flex items-center justify-center text-[10px] font-black transition-all border",
                            d.isActive
                              ? "bg-amber-400 text-stone-900 border-amber-300 shadow-xs"
                              : "bg-white/10 text-white/40 border-white/15",
                            d.isToday ? "ring-1 ring-white/75" : ""
                          )}
                          title={d.isToday ? pa("اليوم") : d.dateStr}
                        >
                          {d.isActive ? (
                            <Check size={10} strokeWidth={3} />
                          ) : (
                            "·"
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Theme Gem Switcher (Single-Row Slim Bar) */}
                <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-white/10 md:border-t-0 md:pt-0">
                  <span className="text-[11px] font-bold text-white/85 flex items-center gap-1 shrink-0">
                    <Palette size={13} className="text-amber-300" />
                    <span>{pa("الثيم:")}</span>
                  </span>

                  <div className="flex items-center justify-start md:justify-end flex-1 gap-0.5 overflow-x-auto hide-scrollbar py-1">
                    {PERSONAL_AWRAD_THEMES.map((th) => {
                      const isCurrent = th.id === activeThemeId;
                      return (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => handleSelectTheme(th.id)}
                          className="min-w-[34px] sm:min-w-[38px] min-h-[44px] -my-2 flex items-center justify-center cursor-pointer active:scale-90 transition-transform shrink-0"
                          title={pa("تفعيل ثيم «{{v0}}» ({{v1}})", {
                            v0: pa(th.name),
                            v1: pa(th.subtitle),
                          })}
                          aria-label={pa(th.name)}
                        >
                          <span
                            className={cn(
                              "w-6 h-6 sm:w-7 sm:h-7 rounded-full transition-all duration-200 flex items-center justify-center shadow-sm",
                              `bg-gradient-to-br ${th.swatchGradient}`,
                              isCurrent
                                ? "ring-2 ring-white ring-offset-1 ring-offset-black/40 scale-110 shadow-md"
                                : "opacity-85 hover:opacity-100 hover:scale-105 border border-white/30"
                            )}
                          >
                            {isCurrent && (
                              <Check
                                size={11}
                                className="text-white drop-shadow-sm"
                                strokeWidth={3}
                              />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Smart Real-Time Recommendation Chip + Dhikr Virtue Hadith */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {/* Real-time period recommendation */}
          <div className="md:col-span-1 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-col justify-between gap-2 shadow-xs">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <Clock size={13} />
                  <span>{pa(smartRec.badgeText)}</span>
                </span>
                <span className="text-[10px] font-bold text-slate-400">
                  {pa("توصية ذكية")}
                </span>
              </div>
              <h3 className="text-xs font-black text-slate-900 dark:text-white">
                {pa(smartRec.periodName)}
              </h3>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-relaxed">
                {pa(smartRec.suggestionText)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const matchedCat = inferCustomCatIdFromTimeSlot(
                  smartRec.slot,
                  customCategories
                );
                if (matchedCat && smartRec.slot !== "anytime") {
                  setSelectedCustomCategoryId(matchedCat);
                  setSelectedTimeSlot("all");
                } else {
                  setSelectedTimeSlot(smartRec.slot);
                }
              }}
              className="min-h-[36px] w-full rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700/80 text-slate-800 dark:text-slate-200 text-xs font-black transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>{pa("تصفية أوراد هذا الوقت")}</span>
              <ChevronLeft size={14} />
            </button>
          </div>

          {/* Dhikr Virtue Hadith Ticker */}
          <div className="md:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-col justify-between gap-2 shadow-xs">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <Feather size={14} />
                  <span>{pa("قبس من فضل الذكر")}</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setVirtueIndex((prev) => (prev + 1) % DHIKR_VIRTUES.length)
                  }
                  className="text-[10px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1 cursor-pointer"
                  title={pa("حديث آخر")}
                >
                  <RotateCcw size={11} />
                  <span>{pa("حديث آخر")}</span>
                </button>
              </div>
              <p
                className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-relaxed pt-1"
                style={{ fontFamily }}
              >
                {DHIKR_VIRTUES[virtueIndex]}
              </p>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800/80">
              <span>{pa("فضل الذكر والمواظبة اليومية")}</span>
              <span className="tabular-nums font-bold">
                {virtueIndex + 1}
                {pa("من")}
                {DHIKR_VIRTUES.length}
              </span>
            </div>
          </div>
        </section>

        {/* Notebook Controls & Customizable Categories (shown when user has awrad) */}
        {personalAwrad.length > 0 && (
          <section className="space-y-2.5">
            {/* Quick Notebook View Controls: Card Shape + Group Toggle + Layout + Sort */}
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSettingsTab("cards");
                    setIsDisplayModalOpen(true);
                  }}
                  className="min-h-[44px] px-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  title={pa("تغيير شكل ونمط بطاقات المفكرة")}
                >
                  <NotebookPen size={15} className={currentTheme.accentText} />
                  <span>{pa("شكل المفكرة")}</span>
                </button>

                <button
                  type="button"
                  onClick={toggleGroupByCustomCategory}
                  className={cn(
                    "min-h-[44px] px-3 rounded-2xl border text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs",
                    groupByCustomCategory
                      ? `${currentTheme.accentBg} ${currentTheme.accentText} ${currentTheme.accentBorder}`
                      : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  )}
                  title={
                    groupByCustomCategory
                      ? pa("عرض البطاقات مجمعة حسب التصنيفات اليومية")
                      : pa("عرض جميع البطاقات بشكل متتابع")
                  }
                >
                  <FolderKanban size={15} />
                  <span>
                    {groupByCustomCategory
                      ? pa("حسب التصنيف")
                      : pa("قائمة موحدة")}
                  </span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    handleSelectGridLayout(
                      gridLayoutMode === "auto" ? "single" : "auto"
                    )
                  }
                  className="min-h-[44px] min-w-[44px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hidden lg:flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
                  title={
                    gridLayoutMode === "auto"
                      ? pa("تبديل إلى عرض عمود واحد مريح")
                      : pa("تبديل إلى عرض عمودين")
                  }
                >
                  {gridLayoutMode === "auto" ? (
                    <Rows3 size={17} />
                  ) : (
                    <Columns2 size={17} />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const nextOrder: (
                      | "custom"
                      | "pinned_newest"
                      | "pending_first"
                      | "most_recited"
                    )[] = [
                      "custom",
                      "pinned_newest",
                      "pending_first",
                      "most_recited",
                    ];
                    const nextIdx =
                      (nextOrder.indexOf(sortMode) + 1) % nextOrder.length;
                    const next = nextOrder[nextIdx];
                    handleSelectSortMode(next);
                    const labels = {
                      custom: pa("الترتيب: ترتيبك اليدوي (السحب والإفلات)"),
                      pinned_newest: pa("الترتيب: المثبت ثم الأحدث"),
                      pending_first: pa("الترتيب الذكي: المتبقية لليوم أولاً"),
                      most_recited: pa("الترتيب: الأكثر قراءة"),
                    };
                    showToastMessage(labels[next], "info");
                  }}
                  className={cn(
                    "min-h-[44px] px-3 rounded-2xl border flex items-center justify-center gap-1.5 text-xs font-bold transition-colors cursor-pointer shadow-2xs",
                    sortMode !== "pinned_newest"
                      ? `${currentTheme.accentBg} ${currentTheme.accentText} ${currentTheme.accentBorder}`
                      : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  )}
                  title={pa("تغيير ترتيب البطاقات")}
                >
                  <ArrowUpDown size={15} />
                  <span>
                    {sortMode === "custom"
                      ? pa("ترتيب يدوي")
                      : sortMode === "pending_first"
                      ? pa("المتبقية أولاً")
                      : sortMode === "most_recited"
                      ? pa("الأكثر قراءة")
                      : pa("الترتيب")}
                  </span>
                </button>
              </div>
            </div>

            {/* Primary Strip: Customizable Daily Categories + Manage Button */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 hide-scrollbar">
              <button
                type="button"
                onClick={() => {
                  setSelectedCustomCategoryId("all");
                  setSelectedTimeSlot("all");
                }}
                className={cn(
                  "min-h-[42px] px-3.5 rounded-xl text-xs font-black whitespace-nowrap border transition-all cursor-pointer shrink-0",
                  selectedCustomCategoryId === "all" &&
                    selectedTimeSlot !== "pinned"
                    ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-xs"
                    : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                {pa("الكل (")}
                {personalAwrad.length})
              </button>

              {customCategories.map((catItem) => {
                const count = personalAwrad.filter(
                  (i) =>
                    resolveItemCustomCategoryId(i, customCategories) ===
                    catItem.id
                ).length;
                const isActive = selectedCustomCategoryId === catItem.id;
                const cMeta =
                  CUSTOM_CATEGORY_COLORS[catItem.colorId] ||
                  CUSTOM_CATEGORY_COLORS.emerald;
                return (
                  <button
                    key={catItem.id}
                    type="button"
                    onClick={() => {
                      setSelectedCustomCategoryId(catItem.id);
                      if (selectedTimeSlot === "pinned")
                        setSelectedTimeSlot("all");
                    }}
                    className={cn(
                      "min-h-[42px] px-3 rounded-xl text-xs font-bold whitespace-nowrap border flex items-center gap-1.5 transition-all cursor-pointer shrink-0",
                      isActive
                        ? `${currentTheme.primaryButton} shadow-xs border-transparent`
                        : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
                    )}
                  >
                    <span className={cn(!isActive && cMeta.textClass)}>
                      {renderCustomCategoryIcon(catItem.iconId, 14)}
                    </span>
                    <span>{pa(catItem.name)}</span>
                    {count > 0 && (
                      <span
                        className={cn(
                          "text-[11px] tabular-nums",
                          isActive ? "text-white/80" : "text-slate-400"
                        )}
                      >
                        ({count})
                      </span>
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setSelectedCustomCategoryId("all");
                  setSelectedTimeSlot((prev) =>
                    prev === "pinned" ? "all" : "pinned"
                  );
                }}
                className={cn(
                  "min-h-[42px] px-3 rounded-xl text-xs font-bold whitespace-nowrap border flex items-center gap-1.5 transition-all cursor-pointer shrink-0",
                  selectedTimeSlot === "pinned"
                    ? "bg-amber-500 text-white border-amber-500 shadow-xs"
                    : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <Pin size={13} />
                <span>{pa("المثبتة")}</span>
              </button>

              <button
                type="button"
                onClick={() => openCategoryManagerModal()}
                className="min-h-[42px] px-3 rounded-xl text-xs font-black whitespace-nowrap border border-dashed border-emerald-400/80 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/40 flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                title={pa("إضافة وتعديل وترتيب التصنيفات اليومية")}
              >
                <FolderPlus size={14} />
                <span>{pa("تخصيص التصنيفات")}</span>
              </button>
            </div>

            {/* Secondary Compact Strip: Dhikr Type & Optional Time Filter Reset */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 hide-scrollbar">
              {selectedTimeSlot !== "all" && selectedTimeSlot !== "pinned" && (
                <button
                  type="button"
                  onClick={() => setSelectedTimeSlot("all")}
                  className="min-h-[36px] px-2.5 rounded-lg text-[11px] font-black bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-300/80 flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <span>
                    {pa("الوقت:")}
                    {getTimeSlotLabel(selectedTimeSlot)}
                  </span>
                  <X size={12} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={cn(
                  "min-h-[36px] px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap flex items-center gap-1 transition-colors cursor-pointer shrink-0",
                  selectedCategory === "all"
                    ? `${currentTheme.accentBg} ${currentTheme.accentText} border ${currentTheme.accentBorder}`
                    : "bg-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/70"
                )}
              >
                <span>{pa("كل الأنواع")}</span>
              </button>
              {CATEGORY_LIST.map((cat) => {
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      setSelectedCategory(isActive ? "all" : cat.id)
                    }
                    className={cn(
                      "min-h-[36px] px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap flex items-center gap-1 transition-colors cursor-pointer shrink-0",
                      isActive
                        ? `${currentTheme.accentBg} ${currentTheme.accentText} border ${currentTheme.accentBorder}`
                        : "bg-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/70"
                    )}
                  >
                    {cat.icon}
                    <span>{pa(cat.label)}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Empty State */}
        {personalAwrad.length === 0 ? (
          <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 text-center space-y-6">
            <div className="max-w-md mx-auto space-y-3">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <BookOpen size={30} />
              </div>
              <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                {pa("أضف أذكارك وأدعيتك التي تواظب عليها")}
              </h3>
              <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 leading-relaxed">
                {pa(
                  "اجمع هنا ما تحب من التسبيح، والأدعية القرآنية والنبوية، والصلاة على النبي ﷺ، مع عداد ذكي ومؤثرات صوتية هادئة وسلسلة مواظبة تعينك على الثبات."
                )}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => openAddModal()}
                  className={cn(
                    "min-h-[46px] px-5 rounded-xl font-black text-sm flex items-center gap-2 shadow-sm transition-all cursor-pointer",
                    currentTheme.primaryButton
                  )}
                >
                  <Plus size={18} />
                  <span>{pa("إضافة ذكر أو دعاء جديد")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsTemplatesOpen(true)}
                  className="min-h-[46px] px-5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-sm flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Wand2 size={18} className="text-amber-500" />
                  <span>{pa("تصفح القوالب الجاهزة")}</span>
                </button>
              </div>
            </div>

            {/* Quick Starter Preview */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-right space-y-3">
              <p className="text-xs font-black text-slate-500 dark:text-slate-400">
                {pa("مقترحات سريعة للإضافة بضغطة واحدة:")}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {STARTER_TEMPLATES.slice(0, 3).map((tpl, idx) => {
                  const cat = getCategoryMeta(tpl.category);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleQuickAddTemplate(tpl)}
                      className="text-right p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/30 border border-slate-200/80 dark:border-slate-700/70 transition-all flex flex-col justify-between gap-2 cursor-pointer group"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={cn(
                              "text-[11px] font-black",
                              cat.accentText
                            )}
                          >
                            {pa(cat.label)}
                          </span>
                          <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                            <Plus size={13} />
                            {pa("إضافة")}
                          </span>
                        </div>
                        <p className="text-xs font-black text-slate-800 dark:text-white">
                          {pa(tpl.title)}
                        </p>
                        <p
                          className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed"
                          style={{ fontFamily }}
                        >
                          {tpl.text}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        ) : filteredAwrad.length === 0 ? (
          /* Filtered Empty State */
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-8 text-center space-y-3">
            <p className="text-sm font-black text-slate-700 dark:text-slate-200">
              {pa("لا توجد أذكار مطابقة للتصفية الحالية")}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {pa(
                "جرّب تغيير التصنيف أو إظهار الأوراد المكتملة، أو أضف ذكراً جديداً في هذا القسم."
              )}
            </p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("all");
                  setSelectedTimeSlot("all");
                  setSelectedCustomCategoryId("all");
                  setHideCompleted(false);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {pa("عرض الكل")}
              </button>
              <button
                type="button"
                onClick={() => openAddModal()}
                className={cn(
                  "min-h-[42px] px-4 rounded-xl text-white text-xs font-black cursor-pointer",
                  currentTheme.primaryButton
                )}
              >
                {pa("إضافة هنا")}
              </button>
            </div>
          </section>
        ) : viewMode === "focus" && activeFocusItem ? (
          /* Focus Mode (Smart Khushu' Flow with Calming Ambiance & Auto-Pace) */
          <section
            className="fixed inset-0 z-[60] overflow-y-auto bg-slate-50 dark:bg-slate-950 p-4 space-y-4"
            data-testid="personal-awrad-focus"
          >
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className="min-h-[44px] px-4 rounded-xl bg-rose-700 text-white font-bold"
            >
              {pa("العودة لعرض القائمة العادية")}
            </button>
            {/* Top Toolbar of Focus Mode */}
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-slate-500 dark:text-slate-400 tabular-nums">
                  {pa("الورد")}
                  {safeFocusIndex + 1}
                  {pa("من")}
                  {filteredAwrad.length}
                </span>

                {/* Ambient Soundscape selector */}
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => handleToggleAmbient("silent")}
                    className={cn(
                      "min-h-[34px] px-2.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer",
                      ambientSoundType === "silent"
                        ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    )}
                    title={pa("بدون مؤثرات صوتية")}
                  >
                    <VolumeX size={14} />
                    <span className="hidden sm:inline">{pa("صامت")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleAmbient("bead")}
                    aria-pressed={ambientSoundType === "bead"}
                    className={cn(
                      "min-h-[34px] px-2.5 rounded-lg text-xs font-bold",
                      ambientSoundType === "bead" && currentTheme.primaryButton
                    )}
                    title={pa("صوت حبة المسبحة")}
                  >
                    {pa("حبة المسبحة")}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleAmbient("stream")}
                    className={cn(
                      "min-h-[34px] px-2.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer",
                      ambientSoundType === "stream"
                        ? "bg-teal-600 text-white shadow-xs"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    )}
                    title={pa("خرير ماء هادئ ومريح")}
                  >
                    <Droplets size={14} />
                    <span>{pa("خرير ماء")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleAmbient("breeze")}
                    className={cn(
                      "min-h-[34px] px-2.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer",
                      ambientSoundType === "breeze"
                        ? "bg-sky-600 text-white shadow-xs"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    )}
                    title={pa("نسيم الروضة والسكينة")}
                  >
                    <Volume2 size={14} />
                    <span>{pa("نسيم")}</span>
                  </button>
                </div>
              </div>

              {/* Auto-Pace Rhythm & Navigation */}
              <div className="flex items-center gap-2">
                {/* Auto-Pace Toggle */}
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1">
                  <span className="text-[11px] font-bold text-slate-500 px-1 hidden md:inline flex items-center gap-1">
                    <Timer size={13} />
                    <span>{pa("النبض:")}</span>
                  </span>
                  {[
                    { sec: 0, label: pa("يدوي") },
                    { sec: 2, label: pa("٢ ث") },
                    { sec: 3, label: pa("٣ ث") },
                    { sec: 5, label: pa("٥ ث") },
                  ].map((p) => (
                    <button
                      key={p.sec}
                      type="button"
                      onClick={() => setAutoPaceSec(p.sec)}
                      className={cn(
                        "min-h-[32px] px-2 rounded-lg text-xs font-bold transition-all cursor-pointer",
                        autoPaceSec === p.sec
                          ? "bg-amber-500 text-stone-900 shadow-xs"
                          : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                      )}
                    >
                      {pa(p.label)}
                    </button>
                  ))}
                </div>

                {/* Nav buttons */}
                <button
                  type="button"
                  disabled={safeFocusIndex === 0}
                  onClick={() => setFocusIndex((i) => Math.max(0, i - 1))}
                  className="min-h-[38px] min-w-[38px] px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-30 flex items-center gap-1 text-xs font-bold cursor-pointer"
                >
                  <ChevronRight size={16} />
                  <span className="hidden sm:inline">{pa("السابق")}</span>
                </button>
                <button
                  type="button"
                  disabled={safeFocusIndex >= filteredAwrad.length - 1}
                  onClick={() =>
                    setFocusIndex((i) =>
                      Math.min(filteredAwrad.length - 1, i + 1)
                    )
                  }
                  className="min-h-[38px] min-w-[38px] px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-30 flex items-center gap-1 text-xs font-bold cursor-pointer"
                >
                  <span className="hidden sm:inline">{pa("التالي")}</span>
                  <ChevronLeft size={16} />
                </button>
              </div>
            </div>

            {(() => {
              const cat = getCategoryMeta(activeFocusItem.category);
              const isDone =
                activeFocusItem.currentCount >= activeFocusItem.targetCount;
              const pct = Math.min(
                100,
                Math.round(
                  (activeFocusItem.currentCount / activeFocusItem.targetCount) *
                    100
                )
              );
              const activeFocusSafety = validateFieldsSafety([
                activeFocusItem.title,
                activeFocusItem.text,
                activeFocusItem.sourceOrNote,
              ]);
              const isFocusQuarantined = !activeFocusSafety.isSafe;
              return (
                <div
                  className={cn(
                    "rounded-3xl bg-white dark:bg-slate-900 border p-6 sm:p-10 shadow-md space-y-6 transition-all",
                    isFocusQuarantined
                      ? "border-rose-400 dark:border-rose-700"
                      : isDone
                      ? currentTheme.cardDoneBorder
                      : "border-slate-200/80 dark:border-slate-800"
                  )}
                >
                  {/* Focus Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        {activeFocusItem.isPinned && !isFocusQuarantined && (
                          <Pin
                            size={16}
                            className="text-amber-500 fill-amber-500"
                          />
                        )}
                        <h3
                          className={cn(
                            "text-lg sm:text-xl font-black",
                            isFocusQuarantined
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-slate-900 dark:text-white"
                          )}
                        >
                          {isFocusQuarantined
                            ? pa("بطاقة محجوبة لمخالفة الضوابط")
                            : activeFocusItem.title}
                        </h3>
                      </div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1">
                        <span className={cat.accentText}>{pa(cat.label)}</span>
                        {" · "}
                        <span>
                          {getTimeSlotLabel(activeFocusItem.timeSlot)}
                        </span>
                        {" · "}
                        <span className="tabular-nums font-bold">
                          {pa("الهدف:")}
                          {activeFocusItem.targetCount}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenShareCard(activeFocusItem)}
                        disabled={isFocusQuarantined}
                        className="min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30 cursor-pointer"
                        title={pa("مشاركة كبطاقة روحية مصممة")}
                      >
                        <Share2 size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          resetPersonalWirdCount(activeFocusItem.id);
                          if (settings.hapticTasbihEnabled !== false)
                            triggerHaptic("light");
                        }}
                        disabled={
                          activeFocusItem.currentCount === 0 ||
                          isFocusQuarantined
                        }
                        className="min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30 cursor-pointer"
                        title={pa("تصفير العداد")}
                      >
                        <RotateCcw size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(activeFocusItem)}
                        className="min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        title={pa("تعديل")}
                      >
                        <Edit3 size={18} />
                      </button>
                    </div>
                  </div>

                  {isFocusQuarantined ? (
                    <div className="p-6 rounded-3xl bg-rose-50 dark:bg-rose-950/50 border-2 border-rose-300 dark:border-rose-800 text-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-300 flex items-center justify-center mx-auto">
                        <Lock size={24} />
                      </div>
                      <h4 className="text-sm font-black text-rose-700 dark:text-rose-300">
                        {pa("⚠️ تم حجب محتوى هذه البطاقة لحماية التطبيق")}
                      </h4>
                      <p className="text-xs font-bold text-rose-700/90 dark:text-rose-200/90 leading-relaxed max-w-md mx-auto">
                        {pa(activeFocusSafety.reasonAr)}
                      </p>
                      <div className="flex items-center justify-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(activeFocusItem)}
                          className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer flex items-center gap-1.5"
                        >
                          <Edit3 size={15} />
                          <span>{pa("تعديل النص")}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deletePersonalWird(activeFocusItem.id);
                            showToastMessage(
                              pa("تم حذف البطاقة المخالفة"),
                              "info"
                            );
                          }}
                          className="min-h-[42px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer flex items-center gap-1.5"
                        >
                          <Trash2 size={15} />
                          <span>{pa("حذف البطاقة")}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Large Tap-Anywhere Recitation Surface */
                    <div
                      onClick={() => handleCountIncrement(activeFocusItem, 1)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          if (document.visibilityState === "visible")
                            handleCountIncrement(activeFocusItem, 1);
                        }
                      }}
                      className={cn(
                        "py-10 px-4 sm:px-10 rounded-3xl transition-all cursor-pointer select-none text-center space-y-4 border relative overflow-hidden",
                        isDone
                          ? "bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800/60"
                          : "bg-slate-50/80 dark:bg-slate-800/40 hover:bg-slate-100/90 dark:hover:bg-slate-800/70 border-slate-200/80 dark:border-slate-700/60"
                      )}
                    >
                      {/* Auto-pace pulsing indicator */}
                      {autoPaceSec > 0 && (
                        <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-[11px] font-bold">
                          <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                          <span>
                            {pa("نبض تلقائي كل")}
                            {autoPaceSec}
                            {pa("ثوانٍ")}
                          </span>
                        </div>
                      )}

                      <p
                        className="text-slate-900 dark:text-slate-50 leading-loose font-bold whitespace-pre-line"
                        style={{
                          fontFamily,
                          fontSize: `${Math.min(44, fontSizePx + 5)}px`,
                          lineHeight: lineHeightScale,
                        }}
                      >
                        {activeFocusItem.text}
                      </p>

                      {activeFocusItem.sourceOrNote && (
                        <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400">
                          {activeFocusItem.sourceOrNote}
                        </p>
                      )}

                      <p className="text-xs font-bold text-slate-400 pt-2">
                        {pa(
                          "💡 انقر في أي مكان داخل هذه المساحة للتسبيح والعد"
                        )}
                      </p>
                    </div>
                  )}

                  {/* Progress Bar & Actions */}
                  <div className="space-y-3">
                    <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-300",
                          isDone ? "bg-emerald-500" : cat.barColor
                        )}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Big Main Increment Button */}
                      <button
                        type="button"
                        onClick={() => handleCountIncrement(activeFocusItem, 1)}
                        className={cn(
                          "flex-1 min-h-[58px] rounded-2xl font-black text-base flex items-center justify-center gap-2.5 transition-all active:scale-[0.98] cursor-pointer tabular-nums shadow-sm",
                          isDone
                            ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                            : currentTheme.primaryButton
                        )}
                      >
                        {isDone ? <CheckCircle2 size={22} /> : null}
                        <span>
                          {isDone
                            ? pa("أتممت الورد اليوم ({{v0}} / {{v1}})", {
                                v0: activeFocusItem.currentCount,
                                v1: activeFocusItem.targetCount,
                              })
                            : pa("تسبيح ({{v0}} من {{v1}})", {
                                v0: activeFocusItem.currentCount,
                                v1: activeFocusItem.targetCount,
                              })}
                        </span>
                      </button>

                      {/* Quick +10 and +33 buttons */}
                      <button
                        type="button"
                        onClick={() =>
                          handleCountIncrement(activeFocusItem, 10)
                        }
                        className="min-h-[58px] px-4 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-black text-sm tabular-nums cursor-pointer transition-colors"
                        title={pa("إضافة ١٠ تسبيحات بنقرة واحدة")}
                      >
                        {pa("+١٠")}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleCountIncrement(activeFocusItem, 33)
                        }
                        className="min-h-[58px] px-4 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-black text-sm tabular-nums cursor-pointer transition-colors"
                        title={pa("إضافة دورة مسبحة كاملة (٣٣) بنقرة واحدة")}
                      >
                        {pa("+٣٣")}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </section>
        ) : (
          /* List / Notebook Journal Mode — Grouped by Customizable Daily Categories OR Unified Flat Grid */
          (() => {
            const renderWirdCardItem = (
              item: PersonalWirdItem,
              idx: number,
              canDrag: boolean
            ) => {
              const cat = getCategoryMeta(item.category);
              const resolvedCustomCatId = resolveItemCustomCategoryId(
                item,
                customCategories
              );
              const customCat =
                customCategories.find((c) => c.id === resolvedCustomCatId) ||
                customCategories[0] ||
                DEFAULT_CUSTOM_CATEGORIES[4];
              const customCatColor =
                CUSTOM_CATEGORY_COLORS[customCat.colorId] ||
                CUSTOM_CATEGORY_COLORS.emerald;
              const isQuickMoveOpen = quickMoveCatItemId === item.id;
              const itemSafety = validateFieldsSafety([
                item.title,
                item.text,
                item.sourceOrNote,
              ]);
              const isQuarantined = !itemSafety.isSafe;
              const isDone =
                !isQuarantined && item.currentCount >= item.targetCount;
              const pct = isQuarantined
                ? 0
                : Math.min(
                    100,
                    Math.round((item.currentCount / item.targetCount) * 100)
                  );
              const isConfirmingDelete = confirmDeleteId === item.id;
              const ringRadius = 18;
              const ringCircumference = 2 * Math.PI * ringRadius;
              const ringStrokeDashoffset =
                ringCircumference - (pct / 100) * ringCircumference;
              const customPaperId = cardPaperColors[item.id];
              const resolvedPaperId =
                customPaperId ||
                (defaultPaperColorId !== "auto"
                  ? defaultPaperColorId
                  : cardStyleId === "sticky_pastel"
                  ? getCategoryStickyPaperColorId(item.category)
                  : "auto");
              const paper = getPaperColorMeta(resolvedPaperId);
              const isAutoNeutral = resolvedPaperId === "auto";
              const isDarkCard = Boolean(paper.isDark);
              // Outer card surface depending on selected notebook style
              const outerStyleClass = (() => {
                if (cardStyleId === "glass_modern") {
                  if (isDone && isAutoNeutral) {
                    return `bg-gradient-to-br from-emerald-100/90 via-emerald-50/95 to-teal-100/90 dark:from-emerald-950/75 dark:via-slate-900/90 dark:to-emerald-900/70 backdrop-blur-xl ${currentTheme.cardDoneBorder} shadow-md`;
                  }
                  if (!isAutoNeutral) {
                    return cn(
                      paper.cardSurface,
                      "backdrop-blur-xl shadow-md",
                      isDone
                        ? currentTheme.cardDoneBorder
                        : currentTheme.cardHighlight
                    );
                  }
                  return `bg-gradient-to-br from-slate-200/80 via-white/90 to-stone-200/85 dark:from-slate-800/90 dark:via-slate-900/90 dark:to-slate-950/95 backdrop-blur-xl border-slate-300/85 dark:border-slate-700/80 shadow-[0_8px_28px_-10px_rgba(15,23,42,0.18)] dark:shadow-[0_10px_30px_-10px_rgba(0,0,0,0.55)] ${currentTheme.cardHighlight}`;
                }
                if (cardStyleId === "bullet_grid") {
                  return cn(
                    isDone && isAutoNeutral
                      ? `bg-[#DCF4E6] dark:bg-[#102A20] ${currentTheme.cardDoneBorder}`
                      : isDone
                      ? `${paper.cardSurface} ${currentTheme.cardDoneBorder}`
                      : `${paper.cardSurface} ${currentTheme.cardHighlight}`,
                    isDarkCard
                      ? "bg-[radial-gradient(rgba(255,255,255,0.13)_1px,transparent_1px)] [background-size:16px_16px] shadow-[0_8px_24px_-6px_rgba(0,0,0,0.5)]"
                      : "bg-[radial-gradient(rgba(92,80,66,0.24)_1px,transparent_1px)] dark:bg-[radial-gradient(rgba(148,163,184,0.18)_1px,transparent_1px)] [background-size:16px_16px] shadow-[0_6px_20px_-6px_rgba(68,54,39,0.15)]"
                  );
                }
                if (cardStyleId === "sticky_pastel") {
                  return cn(
                    paper.cardSurface,
                    isDone
                      ? currentTheme.cardDoneBorder
                      : currentTheme.cardHighlight,
                    isDarkCard
                      ? "shadow-[0_10px_26px_-8px_rgba(0,0,0,0.55)]"
                      : "shadow-[0_8px_24px_-6px_rgba(68,54,39,0.16)] hover:shadow-[0_12px_28px_-8px_rgba(68,54,39,0.22)] dark:shadow-[0_8px_24px_-8px_rgba(0,0,0,0.45)]"
                  );
                }
                if (isDone && isAutoNeutral) {
                  return `bg-[#DCF4E6] dark:bg-[#102A20] ${currentTheme.cardDoneBorder} shadow-[0_6px_22px_-8px_rgba(16,185,129,0.22)]`;
                }
                return cn(
                  paper.cardSurface,
                  isDone
                    ? currentTheme.cardDoneBorder
                    : currentTheme.cardHighlight,
                  isDarkCard
                    ? "shadow-[0_10px_28px_-8px_rgba(0,0,0,0.52)]"
                    : "shadow-[0_6px_20px_-6px_rgba(68,54,39,0.15)] hover:shadow-[0_10px_28px_-8px_rgba(68,54,39,0.21)] dark:shadow-[0_6px_22px_-8px_rgba(0,0,0,0.45)]"
                );
              })();
              return (
                <SortableWirdCard
                  key={item.id}
                  id={item.id}
                  disabled={!canDrag}
                >
                  {(drag) =>
                    cardStyleId === "minimal_checklist" ? (
                      <article
                        className={cn(
                          "flex-1 rounded-2xl border overflow-hidden flex flex-col justify-between transition-all duration-200 relative group",
                          outerStyleClass,
                          drag.isDragging &&
                            "ring-2 ring-amber-400/90 dark:ring-amber-400/80 shadow-2xl scale-[1.015] opacity-95"
                        )}
                      >
                        <div className="p-4 flex items-start gap-2.5 sm:gap-3">
                          {canDrag && (
                            <button
                              type="button"
                              {...drag.attributes}
                              {...drag.listeners}
                              className={cn(
                                "min-w-[36px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl cursor-grab active:cursor-grabbing touch-none shrink-0 transition-colors",
                                isDarkCard
                                  ? "text-slate-400 hover:text-white hover:bg-white/10"
                                  : "text-stone-400 hover:text-stone-700 dark:text-slate-500 dark:hover:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10"
                              )}
                              title={pa("اسحب لإعادة الترتيب حسب الأولوية")}
                              aria-label={pa("إعادة ترتيب {{v0}}", {
                                v0: item.title,
                              })}
                            >
                              <GripVertical size={17} strokeWidth={2.3} />
                            </button>
                          )}

                          {/* Interactive Check / Quick +1 Circle */}
                          <button
                            type="button"
                            onClick={() => handleCountIncrement(item, 1)}
                            className={cn(
                              "w-11 h-11 rounded-2xl border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer active:scale-90",
                              isDone
                                ? "bg-emerald-600 border-emerald-600 text-white shadow-sm"
                                : isDarkCard
                                ? "bg-white/10 border-white/25 text-white hover:border-emerald-400"
                                : "bg-white/80 dark:bg-slate-800/80 border-stone-300 dark:border-slate-600 text-stone-700 dark:text-slate-200 hover:border-emerald-500"
                            )}
                            title={
                              isDone
                                ? pa("مكتمل اليوم — انقر لزيادة التسبيح")
                                : pa("انقر للتسبيح (+1)")
                            }
                            aria-label={pa("تسبيح {{v0}}", { v0: item.title })}
                          >
                            {isDone ? (
                              <Check size={20} strokeWidth={3} />
                            ) : (
                              <span className="text-xs font-black tabular-nums">
                                {item.currentCount}/{item.targetCount}
                              </span>
                            )}
                          </button>

                          {/* Main Checklist Content */}
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {item.isPinned && !isQuarantined && (
                                    <Bookmark
                                      size={13}
                                      className="fill-amber-400 text-amber-400 shrink-0"
                                    />
                                  )}
                                  <h3
                                    className={cn(
                                      "text-sm sm:text-base font-black leading-snug",
                                      isQuarantined
                                        ? "text-rose-500 dark:text-rose-400"
                                        : isDone
                                        ? isDarkCard
                                          ? "text-emerald-300 line-through decoration-emerald-400/50"
                                          : "text-emerald-900 dark:text-emerald-200 line-through decoration-emerald-500/50"
                                        : isDarkCard
                                        ? "text-white"
                                        : "text-stone-900 dark:text-white"
                                    )}
                                  >
                                    {isQuarantined
                                      ? pa("بطاقة محجوبة لمخالفة الضوابط")
                                      : item.title}
                                  </h3>
                                </div>
                                <div
                                  className={cn(
                                    "text-[11px] font-bold tabular-nums mt-0.5 flex items-center gap-1.5 flex-wrap",
                                    isDarkCard
                                      ? "text-slate-300"
                                      : "text-stone-500 dark:text-slate-400"
                                  )}
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setQuickMoveCatItemId(
                                        isQuickMoveOpen ? null : item.id
                                      )
                                    }
                                    className={cn(
                                      "inline-flex items-center gap-1 font-black hover:underline cursor-pointer",
                                      isDarkCard
                                        ? customCatColor.darkSurfaceTextClass
                                        : customCatColor.textClass
                                    )}
                                    title={pa("انقر لنقل البطاقة لتصنيف آخر")}
                                  >
                                    {renderCustomCategoryIcon(
                                      customCat.iconId,
                                      11
                                    )}
                                    <span>{pa(customCat.name)}</span>
                                  </button>
                                  <span aria-hidden="true">·</span>
                                  <span
                                    className={
                                      isDarkCard
                                        ? cat.darkSurfaceText
                                        : cat.accentText
                                    }
                                  >
                                    {pa(cat.shortLabel)}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span
                                    className={
                                      isDone
                                        ? isDarkCard
                                          ? "text-emerald-400 font-black"
                                          : "text-emerald-600 dark:text-emerald-400 font-black"
                                        : ""
                                    }
                                  >
                                    {isDone ? pa("مكتمل ✓") : `${pct}%`}
                                  </span>
                                </div>
                              </div>

                              {/* Compact Quick +10 / +33 */}
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={isQuarantined}
                                  onClick={() => handleCountIncrement(item, 10)}
                                  className={cn(
                                    "min-h-[44px] min-w-[44px] px-2 rounded-xl text-xs font-black tabular-nums cursor-pointer transition-colors disabled:opacity-35 disabled:cursor-not-allowed",
                                    isDarkCard
                                      ? "bg-white/10 hover:bg-white/20 text-white border border-white/15"
                                      : "bg-stone-100/90 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-stone-800 dark:text-slate-200"
                                  )}
                                  title={pa("إضافة ١٠")}
                                >
                                  {pa("+١٠")}
                                </button>
                                <button
                                  type="button"
                                  disabled={isQuarantined}
                                  onClick={() => handleCountIncrement(item, 33)}
                                  className={cn(
                                    "min-h-[44px] min-w-[44px] px-2 rounded-xl text-xs font-black tabular-nums cursor-pointer transition-colors disabled:opacity-35 disabled:cursor-not-allowed",
                                    isDarkCard
                                      ? "bg-white/10 hover:bg-white/20 text-white border border-white/15"
                                      : "bg-stone-100/90 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700 text-stone-800 dark:text-slate-200"
                                  )}
                                  title={pa("إضافة ٣٣")}
                                >
                                  {pa("+٣٣")}
                                </button>
                              </div>
                            </div>

                            {isQuarantined ? (
                              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200 space-y-1">
                                <div className="flex items-center gap-1.5 text-xs font-black">
                                  <ShieldAlert size={15} className="shrink-0" />
                                  <span>
                                    {pa(
                                      "تم حجب هذا المحتوى لمخالفته ضوابط تطبيق أذكار المؤمن"
                                    )}
                                  </span>
                                </div>
                                <p className="text-[11px] font-bold leading-relaxed">
                                  {pa(itemSafety.reasonAr)}
                                </p>
                              </div>
                            ) : (
                              <>
                                <p
                                  className={cn(
                                    "font-bold whitespace-pre-line select-text",
                                    isDarkCard
                                      ? "text-slate-50"
                                      : "text-stone-800 dark:text-slate-100"
                                  )}
                                  style={{
                                    fontFamily,
                                    fontSize: `${Math.max(
                                      14,
                                      fontSizePx - 2
                                    )}px`,
                                    lineHeight: Math.max(
                                      1.6,
                                      lineHeightScale - 0.15
                                    ),
                                  }}
                                >
                                  {item.text}
                                </p>

                                {item.sourceOrNote && (
                                  <p
                                    className={cn(
                                      "text-[11px] font-semibold flex items-center gap-1",
                                      isDarkCard
                                        ? "text-slate-300"
                                        : "text-stone-500 dark:text-slate-400"
                                    )}
                                  >
                                    <Feather
                                      size={12}
                                      className="text-amber-400 shrink-0"
                                    />
                                    <span>{item.sourceOrNote}</span>
                                  </p>
                                )}
                              </>
                            )}
                          </div>
                        </div>

                        {/* Inline 1-Tap Category Move Picker (minimal_checklist) */}
                        {isQuickMoveOpen && (
                          <div className="mx-3 mb-2 p-2 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-stone-200 dark:border-slate-700 space-y-1.5 shadow-sm">
                            <div className="flex items-center justify-between text-[11px] font-black text-stone-600 dark:text-slate-300">
                              <span>{pa("نقل إلى تصنيف:")}</span>
                              <button
                                type="button"
                                onClick={() => openCategoryManagerModal()}
                                className="text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                              >
                                {pa("+ تخصيص")}
                              </button>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {customCategories.map((c) => {
                                const cm =
                                  CUSTOM_CATEGORY_COLORS[c.colorId] ||
                                  CUSTOM_CATEGORY_COLORS.emerald;
                                const isCurrent = c.id === resolvedCustomCatId;
                                return (
                                  <button
                                    key={c.id}
                                    type="button"
                                    onClick={() =>
                                      handleQuickAssignCustomCategory(
                                        item,
                                        c.id
                                      )
                                    }
                                    className={cn(
                                      "min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold border flex items-center gap-1 cursor-pointer transition-colors",
                                      isCurrent
                                        ? `${cm.bgClass} ${cm.textClass} ${cm.borderClass} font-black`
                                        : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                                    )}
                                  >
                                    {renderCustomCategoryIcon(c.iconId, 11)}
                                    <span>{pa(c.name)}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Thin Progress Track */}
                        <div
                          className={cn(
                            "h-1 w-full",
                            isDarkCard
                              ? "bg-white/10"
                              : "bg-stone-200/70 dark:bg-slate-800"
                          )}
                        >
                          <div
                            className={cn(
                              "h-full transition-all duration-300",
                              isDone ? "bg-emerald-500" : cat.barColor
                            )}
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        {/* Inline Delete Confirmation OR Quiet Footer */}
                        {isConfirmingDelete ? (
                          <div className="mx-3 my-2 flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60">
                            <span className="text-xs font-bold text-rose-700 dark:text-rose-300">
                              {pa("حذف هذا الورد؟")}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  deletePersonalWird(item.id);
                                  setConfirmDeleteId(null);
                                  showToastMessage(
                                    pa("تم حذف الذكر من أورادك الخاصة"),
                                    "info"
                                  );
                                }}
                                className="min-h-[44px] px-3 rounded-lg bg-rose-600 text-white text-xs font-black cursor-pointer"
                              >
                                {pa("حذف")}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-[44px] px-2.5 rounded-lg text-xs font-bold text-stone-600 dark:text-slate-300 cursor-pointer"
                              >
                                {pa("تراجع")}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div
                            className={cn(
                              "px-3 py-2 border-t border-dashed flex items-center justify-between gap-1.5",
                              isDarkCard
                                ? "bg-black/25 border-white/15"
                                : "bg-black/[0.03] dark:bg-white/[0.03] border-stone-300/60 dark:border-slate-800"
                            )}
                          >
                            <div className="flex items-center gap-1.5">
                              {item.currentCount > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    resetPersonalWirdCount(item.id);
                                    if (settings.hapticTasbihEnabled !== false)
                                      triggerHaptic("light");
                                  }}
                                  className={cn(
                                    "w-11 h-11 rounded-full border shadow-xs flex items-center justify-center transition-all active:scale-90 cursor-pointer",
                                    isDarkCard
                                      ? "border-white/20 bg-white/10 text-slate-100 hover:bg-white/20"
                                      : "border-stone-300/80 dark:border-slate-700 bg-white/85 dark:bg-slate-800/90 text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-slate-700"
                                  )}
                                  title={pa("تصفير العداد")}
                                  aria-label={pa("تصفير العداد")}
                                >
                                  <RotateCcw size={17} strokeWidth={2.4} />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  togglePinPersonalWird(item.id);
                                  showToastMessage(
                                    item.isPinned
                                      ? pa("تم إلغاء التثبيت")
                                      : pa("تم التثبيت في الأعلى"),
                                    "info"
                                  );
                                }}
                                className={cn(
                                  "w-11 h-11 rounded-full border shadow-xs flex items-center justify-center transition-all active:scale-90 cursor-pointer",
                                  item.isPinned
                                    ? isDarkCard
                                      ? "bg-amber-500/25 border-amber-400/50 text-amber-200"
                                      : "bg-amber-100 dark:bg-amber-950/60 border-amber-400/70 dark:border-amber-600/60 text-amber-700 dark:text-amber-300"
                                    : isDarkCard
                                    ? "bg-white/10 border-white/20 text-slate-100 hover:bg-amber-500/20 hover:text-amber-200 hover:border-amber-400/40"
                                    : "bg-white/85 dark:bg-slate-800/90 border-stone-300/80 dark:border-slate-700 text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:text-amber-700 hover:border-amber-300"
                                )}
                                title={
                                  item.isPinned
                                    ? pa("إلغاء التثبيت")
                                    : pa("تثبيت في الأعلى")
                                }
                                aria-label={
                                  item.isPinned
                                    ? pa("إلغاء التثبيت")
                                    : pa("تثبيت في الأعلى")
                                }
                              >
                                {item.isPinned ? (
                                  <PinOff size={17} strokeWidth={2.4} />
                                ) : (
                                  <Pin size={17} strokeWidth={2.4} />
                                )}
                              </button>
                              <button
                                type="button"
                                disabled={isQuarantined}
                                onClick={() => handleOpenShareCard(item)}
                                className={cn(
                                  "w-11 h-11 rounded-full border shadow-xs flex items-center justify-center transition-all active:scale-90 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed",
                                  isDarkCard
                                    ? "border-sky-400/35 bg-sky-500/20 text-sky-200 hover:bg-sky-500/30"
                                    : "border-sky-200/90 dark:border-sky-800/70 bg-sky-50/90 dark:bg-sky-950/45 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/60 hover:border-sky-300"
                                )}
                                title={pa("مشاركة")}
                                aria-label={pa("مشاركة")}
                              >
                                <Share2 size={17} strokeWidth={2.4} />
                              </button>
                              <button
                                type="button"
                                disabled={isQuarantined}
                                onClick={() => handleSafeCopyItem(item)}
                                className={cn(
                                  "w-11 h-11 rounded-full border shadow-xs flex items-center justify-center transition-all active:scale-90 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed",
                                  isDarkCard
                                    ? "border-indigo-400/35 bg-indigo-500/20 text-indigo-200 hover:bg-indigo-500/30"
                                    : "border-indigo-200/90 dark:border-indigo-800/70 bg-indigo-50/90 dark:bg-indigo-950/45 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 hover:border-indigo-300"
                                )}
                                title={pa("نسخ")}
                                aria-label={pa("نسخ النص")}
                              >
                                <Copy size={17} strokeWidth={2.4} />
                              </button>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                className={cn(
                                  "w-11 h-11 rounded-full border shadow-xs flex items-center justify-center transition-all active:scale-90 cursor-pointer",
                                  isDarkCard
                                    ? "border-emerald-400/35 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30"
                                    : "border-emerald-200/90 dark:border-emerald-800/70 bg-emerald-50/90 dark:bg-emerald-950/45 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 hover:border-emerald-300"
                                )}
                                title={pa("تعديل")}
                                aria-label={pa("تعديل الذكر")}
                              >
                                <Edit3 size={17} strokeWidth={2.4} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                className={cn(
                                  "w-11 h-11 rounded-full border shadow-xs flex items-center justify-center transition-all active:scale-90 cursor-pointer",
                                  isDarkCard
                                    ? "border-rose-400/35 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30"
                                    : "border-rose-200/90 dark:border-rose-800/70 bg-rose-50/90 dark:bg-rose-950/45 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60 hover:border-rose-300"
                                )}
                                title={pa("حذف")}
                                aria-label={pa("حذف الذكر")}
                              >
                                <Trash2 size={17} strokeWidth={2.4} />
                              </button>
                            </div>
                          </div>
                        )}
                      </article>
                    ) : (
                      /* Rich Notebook Shapes (lined_journal, sticky_pastel, bullet_grid, botanical_parchment, glass_modern) */
                      <article
                        className={cn(
                          "flex-1 rounded-2xl border flex flex-col justify-between transition-all duration-200 relative group",
                          cardStyleId === "sticky_pastel"
                            ? "mt-1.5 overflow-visible"
                            : "overflow-hidden",
                          outerStyleClass,
                          drag.isDragging &&
                            "ring-2 ring-amber-400/90 dark:ring-amber-400/80 shadow-2xl scale-[1.015] opacity-95"
                        )}
                      >
                        {/* Sticky Note Adhesive Tape Tab (sticky_pastel style) */}
                        {cardStyleId === "sticky_pastel" && (
                          <div
                            className="w-16 h-3 -top-1.5 left-1/2 -translate-x-1/2 absolute bg-white/75 dark:bg-slate-200/20 border border-black/10 dark:border-white/15 rounded-[3px] shadow-2xs pointer-events-none z-20 -rotate-1"
                            aria-hidden="true"
                          />
                        )}

                        {/* Glass Modern Top Ambient Hairline Glow */}
                        {cardStyleId === "glass_modern" && (
                          <div
                            className={cn(
                              "h-1 w-full bg-gradient-to-r opacity-85 shrink-0",
                              currentTheme.swatchGradient
                            )}
                            aria-hidden="true"
                          />
                        )}

                        {/* Botanical Floral Watermark Accent (botanical_parchment style) */}
                        {cardStyleId === "botanical_parchment" && (
                          <div
                            className={cn(
                              "absolute bottom-14 left-3 pointer-events-none z-0",
                              isDarkCard
                                ? "opacity-[0.14] text-emerald-300"
                                : "opacity-[0.13] dark:opacity-[0.11] text-emerald-700 dark:text-emerald-300"
                            )}
                            aria-hidden="true"
                          >
                            <Flower2 size={96} strokeWidth={1.2} />
                          </div>
                        )}

                        {/* 1. Top Notebook Binding Spine & Page Index Strip */}
                        <div
                          className={cn(
                            "px-3.5 sm:px-4 py-2.5 border-b flex items-center justify-between gap-2 relative z-10",
                            cardStyleId === "sticky_pastel" && "rounded-t-2xl",
                            cardStyleId === "glass_modern" && isAutoNeutral
                              ? "bg-slate-200/60 dark:bg-slate-950/50 border-slate-300/70 dark:border-slate-700/60"
                              : isDone && isAutoNeutral
                              ? "bg-emerald-200/55 dark:bg-emerald-950/50 border-emerald-300/70 dark:border-emerald-900/60"
                              : paper.headerSurface
                          )}
                        >
                          {/* Right: Drag Handle · Page index · Custom Category (clickable 1-tap move) · Type */}
                          <div
                            className={cn(
                              "flex items-center gap-1.5 text-[11px] font-bold min-w-0 truncate tabular-nums",
                              isDarkCard
                                ? "text-slate-300"
                                : "text-stone-500 dark:text-slate-400"
                            )}
                          >
                            {canDrag && (
                              <button
                                type="button"
                                {...drag.attributes}
                                {...drag.listeners}
                                className={cn(
                                  "min-w-[34px] min-h-[38px] -my-2 -mr-1.5 flex items-center justify-center rounded-lg cursor-grab active:cursor-grabbing touch-none shrink-0 transition-colors",
                                  isDarkCard
                                    ? "text-slate-400 hover:text-white hover:bg-white/10"
                                    : "text-stone-400 hover:text-stone-700 dark:text-slate-500 dark:hover:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10"
                                )}
                                title={pa("اسحب لإعادة الترتيب حسب الأولوية")}
                                aria-label={pa("إعادة ترتيب {{v0}}", {
                                  v0: item.title,
                                })}
                              >
                                <GripVertical size={16} strokeWidth={2.3} />
                              </button>
                            )}
                            <span
                              className={cn(
                                "font-black",
                                isDarkCard
                                  ? "text-slate-400"
                                  : "text-stone-400 dark:text-slate-500"
                              )}
                            >
                              #{String(idx + 1).padStart(2, "0")}
                            </span>
                            <span aria-hidden="true">·</span>
                            <button
                              type="button"
                              onClick={() =>
                                setQuickMoveCatItemId(
                                  isQuickMoveOpen ? null : item.id
                                )
                              }
                              className={cn(
                                "inline-flex items-center gap-1 font-black hover:underline cursor-pointer truncate",
                                isDarkCard
                                  ? customCatColor.darkSurfaceTextClass
                                  : customCatColor.textClass
                              )}
                              title={pa("انقر لنقل البطاقة لتصنيف آخر")}
                            >
                              {renderCustomCategoryIcon(customCat.iconId, 12)}
                              <span className="truncate">
                                {pa(customCat.name)}
                              </span>
                            </button>
                            <span aria-hidden="true">·</span>
                            <span
                              className={cn(
                                "hidden sm:inline truncate",
                                isDarkCard
                                  ? cat.darkSurfaceText
                                  : cat.accentText
                              )}
                            >
                              {pa(cat.shortLabel)}
                            </span>
                          </div>

                          {/* Center Accent by Notebook Shape */}
                          {cardStyleId === "lined_journal" && (
                            <div
                              className="hidden sm:flex items-center gap-2 shrink-0"
                              aria-hidden="true"
                            >
                              {[0, 1, 2, 3].map((dot) => (
                                <span
                                  key={dot}
                                  className={cn(
                                    "w-2 h-2 rounded-full ring-1 ring-inset",
                                    isDarkCard
                                      ? "bg-white/15 ring-white/25"
                                      : "bg-stone-200 dark:bg-slate-800 ring-stone-300/80 dark:ring-slate-700/80"
                                  )}
                                />
                              ))}
                            </div>
                          )}

                          {cardStyleId === "botanical_parchment" && (
                            <div
                              className={cn(
                                "hidden sm:flex items-center gap-1.5 shrink-0",
                                isDarkCard
                                  ? "text-emerald-300/50"
                                  : "text-emerald-700/45 dark:text-emerald-300/40"
                              )}
                              aria-hidden="true"
                            >
                              <Flower2 size={14} />
                            </div>
                          )}

                          {/* Left: Bookmark status & completion percentage */}
                          <div className="flex items-center gap-2 shrink-0 tabular-nums text-[11px] font-black">
                            {item.isPinned && (
                              <span
                                className="flex items-center gap-0.5 text-amber-400"
                                title={pa("مثبت في أعلى المفكرة")}
                              >
                                <Bookmark
                                  size={13}
                                  className="fill-amber-400 text-amber-400"
                                />
                              </span>
                            )}
                            <span
                              className={cn(
                                isDone
                                  ? isDarkCard
                                    ? "text-emerald-400"
                                    : "text-emerald-600 dark:text-emerald-400"
                                  : isDarkCard
                                  ? "text-amber-300"
                                  : currentTheme.accentText
                              )}
                            >
                              {isDone ? pa("مكتمل ✓") : `${pct}%`}
                            </span>
                          </div>
                        </div>

                        {/* Inline 1-Tap Category Move Picker (Notebook Cards) */}
                        {isQuickMoveOpen && (
                          <div className="mx-3.5 sm:mx-4 mt-2.5 p-2.5 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-stone-200 dark:border-slate-700 space-y-2 shadow-sm relative z-20">
                            <div className="flex items-center justify-between text-[11px] font-black text-stone-600 dark:text-slate-300">
                              <span>{pa("نقل هذا الورد إلى تصنيف:")}</span>
                              <button
                                type="button"
                                onClick={() => openCategoryManagerModal()}
                                className="text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                              >
                                {pa("+ تخصيص التصنيفات")}
                              </button>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {customCategories.map((c) => {
                                const cm =
                                  CUSTOM_CATEGORY_COLORS[c.colorId] ||
                                  CUSTOM_CATEGORY_COLORS.emerald;
                                const isCurrent = c.id === resolvedCustomCatId;
                                return (
                                  <button
                                    key={c.id}
                                    type="button"
                                    onClick={() =>
                                      handleQuickAssignCustomCategory(
                                        item,
                                        c.id
                                      )
                                    }
                                    className={cn(
                                      "min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold border flex items-center gap-1 cursor-pointer transition-colors",
                                      isCurrent
                                        ? `${cm.bgClass} ${cm.textClass} ${cm.borderClass} font-black`
                                        : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                                    )}
                                  >
                                    {renderCustomCategoryIcon(c.iconId, 11)}
                                    <span>{pa(c.name)}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* 2. Page Title & Circular Progress Gauge */}
                        <div className="px-4 sm:px-5 pt-3.5 pb-2.5 flex items-start justify-between gap-3 relative z-10">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              {cardStyleId === "bullet_grid" && (
                                <span
                                  className={cn(
                                    "w-2 h-2 rounded-full shrink-0",
                                    isDone ? "bg-emerald-500" : cat.barColor
                                  )}
                                  aria-hidden="true"
                                />
                              )}
                              <h3
                                className={cn(
                                  "text-base sm:text-[17px] font-black leading-snug",
                                  isQuarantined
                                    ? "text-rose-500 dark:text-rose-400"
                                    : isDarkCard
                                    ? "text-white"
                                    : "text-stone-900 dark:text-white"
                                )}
                              >
                                {isQuarantined
                                  ? pa("بطاقة محجوبة لمخالفة الضوابط")
                                  : item.title}
                              </h3>
                            </div>
                            <p
                              className={cn(
                                "text-[11px] font-bold mt-1 tabular-nums flex items-center gap-1.5 flex-wrap",
                                isDarkCard
                                  ? "text-slate-300"
                                  : "text-stone-500 dark:text-slate-400"
                              )}
                            >
                              <span>
                                {pa("الورد اليومي:")}
                                {item.targetCount}
                              </span>
                              {item.totalRecitations > 0 && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    {item.totalRecitations}
                                    {pa("قراءة مسجلة")}
                                  </span>
                                </>
                              )}
                            </p>
                          </div>

                          {/* Circular SVG Progress Ring */}
                          <div
                            className="relative w-12 h-12 shrink-0 flex items-center justify-center"
                            title={pa("{{v0}} من {{v1}}", {
                              v0: item.currentCount,
                              v1: item.targetCount,
                            })}
                          >
                            <svg
                              className="w-12 h-12 -rotate-90"
                              viewBox="0 0 44 44"
                            >
                              <circle
                                cx="22"
                                cy="22"
                                r={ringRadius}
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="3.5"
                                className={
                                  isDarkCard
                                    ? "text-white/15"
                                    : "text-stone-200/80 dark:text-slate-800"
                                }
                              />
                              <circle
                                cx="22"
                                cy="22"
                                r={ringRadius}
                                fill="none"
                                stroke={
                                  isQuarantined
                                    ? "#e11d48"
                                    : isDone
                                    ? "#10b981"
                                    : isDarkCard
                                    ? "#fbbf24"
                                    : currentTheme.activeRingColor
                                }
                                strokeWidth="3.5"
                                strokeLinecap="round"
                                strokeDasharray={ringCircumference}
                                strokeDashoffset={ringStrokeDashoffset}
                                className="transition-all duration-300"
                              />
                            </svg>
                            <span
                              className={cn(
                                "absolute text-[10px] font-black tabular-nums",
                                isQuarantined
                                  ? "text-rose-500"
                                  : isDone
                                  ? isDarkCard
                                    ? "text-emerald-300"
                                    : "text-emerald-600 dark:text-emerald-400"
                                  : isDarkCard
                                  ? "text-white"
                                  : "text-stone-800 dark:text-slate-200"
                              )}
                            >
                              {isQuarantined ? (
                                <Lock size={14} />
                              ) : isDone ? (
                                <Check size={15} strokeWidth={3} />
                              ) : (
                                `${item.currentCount}/${item.targetCount}`
                              )}
                            </span>
                          </div>
                        </div>

                        {/* 3. Notebook Writing Sheet (Dhikr Body + Margin Note) */}
                        <div className="px-4 sm:px-5 flex-1 flex flex-col relative z-10">
                          <div
                            className={cn(
                              "flex-1 rounded-xl px-3.5 sm:px-4 py-3 border transition-colors",
                              isQuarantined
                                ? "bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700"
                                : cardStyleId === "glass_modern" &&
                                  isAutoNeutral
                                ? "bg-white/65 dark:bg-slate-950/45 border-slate-200/80 dark:border-slate-700/70"
                                : cardStyleId === "bullet_grid" && isAutoNeutral
                                ? "bg-white/65 dark:bg-slate-950/45 border-dashed border-stone-300/90 dark:border-slate-700/80"
                                : cardStyleId === "botanical_parchment" &&
                                  isAutoNeutral
                                ? "bg-[#FCF7EE]/90 dark:bg-slate-950/40 border-emerald-300/70 dark:border-emerald-900/50"
                                : isDone && isAutoNeutral
                                ? "bg-[#EFFBF4] dark:bg-slate-900/65 border-emerald-300/70 dark:border-emerald-900/50"
                                : paper.sheetSurface
                            )}
                          >
                            {isQuarantined ? (
                              <div className="text-rose-700 dark:text-rose-200 space-y-1.5 py-1">
                                <div className="flex items-center gap-1.5 text-xs font-black">
                                  <ShieldAlert
                                    size={16}
                                    className="shrink-0 text-rose-600 dark:text-rose-400"
                                  />
                                  <span>
                                    {pa(
                                      "تم حجب محتوى هذه البطاقة لمخالفته ضوابط تطبيق أذكار المؤمن"
                                    )}
                                  </span>
                                </div>
                                <p className="text-[11px] sm:text-xs font-bold leading-relaxed">
                                  {pa(itemSafety.reasonAr)}
                                </p>
                                <p className="text-[11px] font-semibold opacity-90">
                                  {pa(
                                    "يرجى الضغط على زر التعديل أدناه لتصحيح النص أو حذفه."
                                  )}
                                </p>
                              </div>
                            ) : (
                              <>
                                <p
                                  className={cn(
                                    "font-bold whitespace-pre-line select-text",
                                    isDarkCard
                                      ? "text-slate-50"
                                      : "text-stone-900 dark:text-slate-100",
                                    cardStyleId === "lined_journal" &&
                                      (isDarkCard
                                        ? "bg-[linear-gradient(to_bottom,transparent_calc(100%-1px),rgba(255,255,255,0.13)_calc(100%-1px))]"
                                        : "bg-[linear-gradient(to_bottom,transparent_calc(100%-1px),rgba(148,130,104,0.28)_calc(100%-1px))] dark:bg-[linear-gradient(to_bottom,transparent_calc(100%-1px),rgba(148,163,184,0.16)_calc(100%-1px))]")
                                  )}
                                  style={{
                                    fontFamily,
                                    fontSize,
                                    lineHeight: lineHeightScale,
                                    ...(cardStyleId === "lined_journal"
                                      ? {
                                          backgroundSize: `100% ${lineHeightScale}em`,
                                        }
                                      : {}),
                                  }}
                                >
                                  {item.text}
                                </p>

                                {item.sourceOrNote && (
                                  <div
                                    className={cn(
                                      "mt-2.5 pt-2 border-t border-dotted flex items-start gap-1.5 text-xs font-semibold leading-relaxed",
                                      isDarkCard
                                        ? "border-white/15 text-slate-300"
                                        : "border-stone-300/80 dark:border-slate-700/80 text-stone-600 dark:text-slate-400"
                                    )}
                                  >
                                    <Feather
                                      size={13}
                                      className="shrink-0 mt-1 text-amber-400"
                                    />
                                    <span>{item.sourceOrNote}</span>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        </div>

                        {/* 4. Interactive Counter Controls & Notebook Footer Toolbar */}
                        <div className="pt-3 mt-1 space-y-2 relative z-10">
                          {/* Tactile Tasbih Row */}
                          <div className="px-4 sm:px-5 flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isQuarantined}
                              onClick={() => handleCountIncrement(item, 1)}
                              className={cn(
                                "flex-1 min-h-[46px] px-3.5 rounded-xl font-black text-sm flex items-center justify-between transition-all active:scale-[0.98] cursor-pointer tabular-nums shadow-xs disabled:opacity-40 disabled:cursor-not-allowed",
                                isQuarantined
                                  ? "bg-rose-700 text-white"
                                  : isDone
                                  ? "bg-emerald-600 text-white hover:bg-emerald-700"
                                  : currentTheme.primaryButton
                              )}
                            >
                              <span className="flex items-center gap-1.5">
                                {isQuarantined ? (
                                  <Lock size={16} />
                                ) : isDone ? (
                                  <Check size={17} strokeWidth={3} />
                                ) : (
                                  <Plus size={17} strokeWidth={2.5} />
                                )}
                                <span>
                                  {isQuarantined
                                    ? pa("محجوب للمراجعة")
                                    : isDone
                                    ? pa("مكتمل اليوم")
                                    : pa("تسبيح")}
                                </span>
                              </span>
                              <span className="px-2 py-0.5 rounded-lg text-xs font-black bg-white/20 text-white">
                                {item.currentCount} / {item.targetCount}
                              </span>
                            </button>

                            {/* Quick +10 button */}
                            <button
                              type="button"
                              disabled={isQuarantined}
                              onClick={() => handleCountIncrement(item, 10)}
                              className={cn(
                                "min-h-[46px] min-w-[44px] px-2.5 rounded-xl font-black text-xs tabular-nums cursor-pointer transition-colors border disabled:opacity-35 disabled:cursor-not-allowed",
                                isDarkCard
                                  ? "bg-white/10 hover:bg-white/20 text-white border-white/15"
                                  : "bg-stone-100/90 dark:bg-slate-800 hover:bg-stone-200/80 dark:hover:bg-slate-700 text-stone-800 dark:text-slate-200 border-stone-200/70 dark:border-slate-700/60"
                              )}
                              title={pa("إضافة ١٠ تسبيحات")}
                            >
                              {pa("+١٠")}
                            </button>

                            {/* Quick +33 button */}
                            <button
                              type="button"
                              disabled={isQuarantined}
                              onClick={() => handleCountIncrement(item, 33)}
                              className={cn(
                                "min-h-[46px] min-w-[44px] px-2.5 rounded-xl font-black text-xs tabular-nums cursor-pointer transition-colors border disabled:opacity-35 disabled:cursor-not-allowed",
                                isDarkCard
                                  ? "bg-white/10 hover:bg-white/20 text-white border-white/15"
                                  : "bg-stone-100/90 dark:bg-slate-800 hover:bg-stone-200/80 dark:hover:bg-slate-700 text-stone-800 dark:text-slate-200 border-stone-200/70 dark:border-slate-700/60"
                              )}
                              title={pa("إضافة دورة مسبحة كاملة (٣٣)")}
                            >
                              {pa("+٣٣")}
                            </button>

                            {item.currentCount > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  resetPersonalWirdCount(item.id);
                                  if (settings.hapticTasbihEnabled !== false)
                                    triggerHaptic("light");
                                }}
                                className={cn(
                                  "min-h-[46px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors cursor-pointer border",
                                  isDarkCard
                                    ? "bg-white/10 hover:bg-white/20 text-slate-200 border-white/15"
                                    : "bg-stone-100/90 dark:bg-slate-800 hover:bg-stone-200/80 dark:hover:bg-slate-700 text-stone-600 dark:text-slate-300 border-stone-200/70 dark:border-slate-700/60"
                                )}
                                title={pa("إعادة العداد للصفر")}
                              >
                                <RotateCcw size={16} />
                              </button>
                            )}
                          </div>

                          {/* Inline Delete Confirmation OR Quiet Journal Utility Strip */}
                          {isConfirmingDelete ? (
                            <div className="mx-4 sm:mx-5 mb-3 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60">
                              <span className="text-xs font-bold text-rose-700 dark:text-rose-300">
                                {pa("حذف هذه الصفحة من المفكرة؟")}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    deletePersonalWird(item.id);
                                    setConfirmDeleteId(null);
                                    showToastMessage(
                                      pa("تم حذف الذكر من أورادك الخاصة"),
                                      "info"
                                    );
                                  }}
                                  className="min-h-[44px] px-3 rounded-lg bg-rose-600 text-white text-xs font-black cursor-pointer"
                                >
                                  {pa("حذف")}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="min-h-[44px] px-2.5 rounded-lg text-xs font-bold text-stone-600 dark:text-slate-300 cursor-pointer"
                                >
                                  {pa("تراجع")}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div
                              className={cn(
                                "px-3.5 sm:px-4 py-2 border-t border-dashed flex items-center justify-between gap-2",
                                cardStyleId === "sticky_pastel" &&
                                  "rounded-b-2xl",
                                isDarkCard
                                  ? "bg-black/25 border-white/15"
                                  : cardStyleId === "glass_modern"
                                  ? "bg-white/40 dark:bg-slate-950/30 border-slate-300/60 dark:border-slate-700/50"
                                  : "bg-black/[0.03] dark:bg-slate-950/40 border-stone-300/70 dark:border-slate-800/90"
                              )}
                            >
                              <div className="flex items-center gap-1.5 sm:gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    togglePinPersonalWird(item.id);
                                    showToastMessage(
                                      item.isPinned
                                        ? pa("تم إلغاء التثبيت")
                                        : pa("تم التثبيت في الأعلى"),
                                      "info"
                                    );
                                  }}
                                  className={cn(
                                    "w-11 h-11 rounded-full border shadow-xs flex items-center justify-center transition-all active:scale-90 cursor-pointer",
                                    item.isPinned
                                      ? isDarkCard
                                        ? "bg-amber-500/25 border-amber-400/50 text-amber-200"
                                        : "bg-amber-100 dark:bg-amber-950/60 border-amber-400/70 dark:border-amber-600/60 text-amber-700 dark:text-amber-300"
                                      : isDarkCard
                                      ? "bg-white/10 border-white/20 text-slate-100 hover:bg-amber-500/20 hover:text-amber-200 hover:border-amber-400/40"
                                      : "bg-white/85 dark:bg-slate-800/90 border-stone-300/80 dark:border-slate-700 text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:text-amber-700 hover:border-amber-300"
                                  )}
                                  title={
                                    item.isPinned
                                      ? pa("إلغاء التثبيت")
                                      : pa("تثبيت في الأعلى")
                                  }
                                  aria-label={
                                    item.isPinned
                                      ? pa("إلغاء التثبيت")
                                      : pa("تثبيت في الأعلى")
                                  }
                                >
                                  {item.isPinned ? (
                                    <PinOff size={17} strokeWidth={2.4} />
                                  ) : (
                                    <Pin size={17} strokeWidth={2.4} />
                                  )}
                                </button>

                                <button
                                  type="button"
                                  disabled={isQuarantined}
                                  onClick={() => handleOpenShareCard(item)}
                                  className={cn(
                                    "w-11 h-11 rounded-full border shadow-xs flex items-center justify-center transition-all active:scale-90 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed",
                                    isDarkCard
                                      ? "border-sky-400/35 bg-sky-500/20 text-sky-200 hover:bg-sky-500/30"
                                      : "border-sky-200/90 dark:border-sky-800/70 bg-sky-50/90 dark:bg-sky-950/45 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/60 hover:border-sky-300"
                                  )}
                                  title={pa("مشاركة كبطاقة روحية مصورة")}
                                  aria-label={pa("مشاركة")}
                                >
                                  <Share2 size={17} strokeWidth={2.4} />
                                </button>

                                <button
                                  type="button"
                                  disabled={isQuarantined}
                                  onClick={() => handleSafeCopyItem(item)}
                                  className={cn(
                                    "w-11 h-11 rounded-full border shadow-xs flex items-center justify-center transition-all active:scale-90 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed",
                                    isDarkCard
                                      ? "border-indigo-400/35 bg-indigo-500/20 text-indigo-200 hover:bg-indigo-500/30"
                                      : "border-indigo-200/90 dark:border-indigo-800/70 bg-indigo-50/90 dark:bg-indigo-950/45 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 hover:border-indigo-300"
                                  )}
                                  title={pa("نسخ النص")}
                                  aria-label={pa("نسخ النص")}
                                >
                                  <Copy size={17} strokeWidth={2.4} />
                                </button>
                              </div>

                              <div className="flex items-center gap-1.5 sm:gap-2">
                                <button
                                  type="button"
                                  onClick={() => openEditModal(item)}
                                  className={cn(
                                    "w-11 h-11 rounded-full border shadow-xs flex items-center justify-center transition-all active:scale-90 cursor-pointer",
                                    isDarkCard
                                      ? "border-emerald-400/35 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30"
                                      : "border-emerald-200/90 dark:border-emerald-800/70 bg-emerald-50/90 dark:bg-emerald-950/45 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 hover:border-emerald-300"
                                  )}
                                  title={pa("تعديل")}
                                  aria-label={pa("تعديل الذكر")}
                                >
                                  <Edit3 size={17} strokeWidth={2.4} />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(item.id)}
                                  className={cn(
                                    "w-11 h-11 rounded-full border shadow-xs flex items-center justify-center transition-all active:scale-90 cursor-pointer",
                                    isDarkCard
                                      ? "border-rose-400/35 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30"
                                      : "border-rose-200/90 dark:border-rose-800/70 bg-rose-50/90 dark:bg-rose-950/45 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/60 hover:border-rose-300"
                                  )}
                                  title={pa("حذف")}
                                  aria-label={pa("حذف الذكر")}
                                >
                                  <Trash2 size={17} strokeWidth={2.4} />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </article>
                    )
                  }
                </SortableWirdCard>
              );
            };
            const shouldShowGrouped =
              groupByCustomCategory &&
              selectedCustomCategoryId === "all" &&
              selectedTimeSlot !== "pinned";
            if (shouldShowGrouped) {
              return (
                <div className="space-y-4">
                  {groupedAwradSections.map(({ category: catItem, items }) => {
                    const cMeta =
                      CUSTOM_CATEGORY_COLORS[catItem.colorId] ||
                      CUSTOM_CATEGORY_COLORS.emerald;
                    const doneCount = items.filter(
                      (i) => i.currentCount >= i.targetCount
                    ).length;
                    const secPct =
                      items.length > 0
                        ? Math.round((doneCount / items.length) * 100)
                        : 0;
                    const isSecCollapsed = Boolean(
                      collapsedCategoryIds[catItem.id]
                    );
                    return (
                      <section key={catItem.id} className="space-y-2.5">
                        {/* Collapsible Daily Category Folder Header */}
                        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-2xs">
                          <button
                            type="button"
                            onClick={() =>
                              toggleCategorySectionCollapsed(catItem.id)
                            }
                            className="flex items-center gap-2.5 min-w-0 flex-1 text-right cursor-pointer min-h-[40px]"
                          >
                            <div
                              className={cn(
                                "w-9 h-9 rounded-xl border flex items-center justify-center shrink-0",
                                cMeta.bgClass,
                                cMeta.textClass,
                                cMeta.borderClass
                              )}
                            >
                              {renderCustomCategoryIcon(catItem.iconId, 17)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                                  {pa(catItem.name)}
                                </h3>
                                <span className="text-[11px] font-black text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                                  {items.length > 0
                                    ? `${doneCount}/${items.length}`
                                    : pa("فارغ")}
                                </span>
                              </div>
                              {items.length > 0 && (
                                <div className="mt-1 h-1 w-28 max-w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                  <div
                                    className={cn(
                                      "h-full rounded-full transition-all duration-300",
                                      secPct === 100
                                        ? "bg-emerald-500"
                                        : cMeta.barClass
                                    )}
                                    style={{ width: `${secPct}%` }}
                                  />
                                </div>
                              )}
                            </div>
                          </button>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                openAddModal({ customCategoryId: catItem.id })
                              }
                              className={cn(
                                "min-h-[38px] px-2.5 rounded-xl border text-[11px] font-black flex items-center gap-1 cursor-pointer transition-colors",
                                cMeta.bgClass,
                                cMeta.textClass,
                                cMeta.borderClass
                              )}
                              title={pa("إضافة ورد داخل {{v0}}", {
                                v0: pa(catItem.name),
                              })}
                            >
                              <Plus size={13} />
                              <span className="hidden sm:inline">
                                {pa("إضافة هنا")}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openCategoryManagerModal(catItem)}
                              className="min-h-[38px] min-w-[38px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer transition-colors"
                              title={pa("تعديل تصنيف {{v0}}", {
                                v0: pa(catItem.name),
                              })}
                              aria-label={pa("تعديل تصنيف {{v0}}", {
                                v0: pa(catItem.name),
                              })}
                            >
                              <Edit3 size={14} />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                toggleCategorySectionCollapsed(catItem.id)
                              }
                              className="min-h-[38px] min-w-[38px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer transition-colors"
                              aria-label={
                                isSecCollapsed
                                  ? pa("توسيع {{v0}}", { v0: pa(catItem.name) })
                                  : pa("طي {{v0}}", {
                                      v0: pa(catItem.name),
                                    })
                              }
                            >
                              {isSecCollapsed ? (
                                <ChevronDown size={16} />
                              ) : (
                                <ChevronUp size={16} />
                              )}
                            </button>
                          </div>
                        </div>

                        {!isSecCollapsed &&
                          (items.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-slate-300/80 dark:border-slate-700/80 p-4 text-center flex flex-col sm:flex-row items-center justify-between gap-2 bg-white/60 dark:bg-slate-900/40">
                              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                                {pa("لا توجد أوراد مضافة في «")}
                                {pa(catItem.name)}
                                {pa("» بعد")}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  openAddModal({ customCategoryId: catItem.id })
                                }
                                className={cn(
                                  "min-h-[38px] px-3.5 rounded-xl text-xs font-black text-white flex items-center gap-1 cursor-pointer",
                                  currentTheme.primaryButton
                                )}
                              >
                                <Plus size={14} />
                                <span>{pa("إضافة أول ورد هنا")}</span>
                              </button>
                            </div>
                          ) : (
                            <DndContext
                              sensors={dndSensors}
                              collisionDetection={closestCenter}
                              onDragStart={handleDragStartAwrad}
                              onDragEnd={(e) => handleDragEndScoped(e, items)}
                            >
                              <SortableContext
                                items={items.map((i) => i.id)}
                                strategy={rectSortingStrategy}
                              >
                                <div
                                  className={cn(
                                    "grid gap-4 sm:gap-5",
                                    gridLayoutMode === "single"
                                      ? "grid-cols-1 max-w-3xl mx-auto w-full"
                                      : "grid-cols-1 lg:grid-cols-2"
                                  )}
                                >
                                  {items.map((item, idx) =>
                                    renderWirdCardItem(
                                      item,
                                      idx,
                                      items.length > 1
                                    )
                                  )}
                                </div>
                              </SortableContext>
                            </DndContext>
                          ))}
                      </section>
                    );
                  })}
                </div>
              );
            }
            return (
              <div className="space-y-2.5">
                {filteredAwrad.length > 1 && (
                  <div className="flex items-center justify-between gap-2 px-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1 min-w-0 truncate">
                      <GripVertical
                        size={13}
                        className="shrink-0 text-slate-400"
                      />
                      <span className="truncate">
                        {pa("اسحب من المقبض لترتيب أورادك حسب الأولوية")}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "shrink-0 font-black",
                        sortMode === "custom" && currentTheme.accentText
                      )}
                    >
                      {sortMode === "custom"
                        ? pa("ترتيب مخصص")
                        : sortMode === "pending_first"
                        ? pa("المتبقية أولاً")
                        : sortMode === "most_recited"
                        ? pa("الأكثر قراءة")
                        : pa("المثبت والأحدث")}
                    </span>
                  </div>
                )}

                <DndContext
                  sensors={dndSensors}
                  collisionDetection={closestCenter}
                  onDragStart={handleDragStartAwrad}
                  onDragEnd={handleDragEndAwrad}
                >
                  <SortableContext
                    items={filteredAwrad.map((item) => item.id)}
                    strategy={rectSortingStrategy}
                  >
                    <section
                      className={cn(
                        "grid gap-4 sm:gap-5",
                        gridLayoutMode === "single"
                          ? "grid-cols-1 max-w-3xl mx-auto w-full"
                          : "grid-cols-1 lg:grid-cols-2"
                      )}
                    >
                      {filteredAwrad.map((item, idx) =>
                        renderWirdCardItem(item, idx, filteredAwrad.length > 1)
                      )}
                    </section>
                  </SortableContext>
                </DndContext>
              </div>
            );
          })()
        )}
      </div>

      {/* Add / Edit Modal */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isEditorOpen && (
              <div
                className="fixed inset-0 z-[9998] flex items-end sm:items-center justify-center p-0 sm:p-4"
                dir={isRtl ? "rtl" : "ltr"}
              >
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsEditorOpen(false)}
                  className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
                />

                <motion.form
                  onSubmit={handleSaveForm}
                  initial={{ opacity: 0, y: 36 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 36 }}
                  className="relative z-10 w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 sm:p-6 space-y-5"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-black text-slate-900 dark:text-white">
                      {editingItem
                        ? pa("تعديل الذكر أو الورد")
                        : pa("إضافة ذكر أو دعاء خاص")}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setIsEditorOpen(false)}
                      className="w-11 h-11 rounded-full bg-rose-600 hover:bg-rose-700 text-white shadow-sm ring-2 ring-rose-200/80 dark:ring-rose-900/60 flex items-center justify-center transition-all cursor-pointer active:scale-90 shrink-0"
                      aria-label={pa("إغلاق النافذة")}
                      title={pa("إغلاق")}
                    >
                      <X size={21} strokeWidth={3} />
                    </button>
                  </div>

                  {/* Customizable Daily Category Selection */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-black text-slate-700 dark:text-slate-300">
                        {pa("التصنيف اليومي المخصص")}
                      </label>
                      <button
                        type="button"
                        onClick={() => openCategoryManagerModal()}
                        className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <FolderPlus size={13} />
                        <span>{pa("إدارة وتخصيص التصنيفات")}</span>
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {customCategories.map((c) => {
                        const active = formCustomCategoryId === c.id;
                        const cMeta =
                          CUSTOM_CATEGORY_COLORS[c.colorId] ||
                          CUSTOM_CATEGORY_COLORS.emerald;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setFormCustomCategoryId(c.id);
                              const inferredSlot =
                                inferTimeSlotFromCustomCategoryId(c.id);
                              if (inferredSlot) setFormTimeSlot(inferredSlot);
                            }}
                            className={cn(
                              "min-h-[40px] px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer",
                              active
                                ? `${cMeta.bgClass} ${cMeta.textClass} ${cMeta.borderClass} font-black shadow-2xs ring-1 ring-current/25`
                                : "bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                            )}
                          >
                            <span className={cMeta.textClass}>
                              {renderCustomCategoryIcon(c.iconId, 14)}
                            </span>
                            <span>{pa(c.name)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Category Selection */}
                  <div className="space-y-2">
                    <label className="block text-xs font-black text-slate-700 dark:text-slate-300">
                      {pa("نوع الذكر")}
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {CATEGORY_LIST.map((cat) => {
                        const active = formCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setFormCategory(cat.id)}
                            className={cn(
                              "min-h-[44px] p-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer",
                              active
                                ? `${currentTheme.primaryButton} shadow-xs border-transparent`
                                : "bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                            )}
                          >
                            {cat.icon}
                            <span className="truncate">{pa(cat.label)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Title */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-black text-slate-700 dark:text-slate-300">
                      {pa("عنوان أو اسم الذكر")}
                      <span className="font-semibold text-slate-400">
                        {pa("(اختياري)")}
                      </span>
                    </label>
                    <input
                      type="text"
                      value={formTitle}
                      onChange={(e) => {
                        setFormTitle(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      placeholder={pa(
                        "مثال: سيد الاستغفار، أو دعاء تفريج الكرب"
                      )}
                      maxLength={80}
                      className={cn(
                        "w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2",
                        !titleFieldSafety.isSafe
                          ? "border-rose-500 dark:border-rose-600 focus:ring-rose-500/40"
                          : "border-slate-200 dark:border-slate-700 focus:ring-emerald-500/40"
                      )}
                    />
                    {!titleFieldSafety.isSafe && (
                      <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                        <ShieldAlert size={13} className="shrink-0" />
                        <span>{pa(titleFieldSafety.reasonAr)}</span>
                      </p>
                    )}
                  </div>

                  {/* Text */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-black text-slate-700 dark:text-slate-300">
                        {pa("نص الذكر أو الدعاء *")}
                      </label>
                      <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                        {formText.length} / 1000
                      </span>
                    </div>
                    <textarea
                      value={formText}
                      onChange={(e) => {
                        setFormText(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      rows={4}
                      maxLength={1000}
                      placeholder={pa(
                        "اكتب هنا الذكر أو الدعاء القرآني أو النبوي أو ما تناجي به ربك..."
                      )}
                      className={cn(
                        "w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border text-base font-bold text-slate-900 dark:text-white leading-relaxed focus:outline-none focus:ring-2",
                        !textFieldSafety.isSafe
                          ? "border-rose-500 dark:border-rose-600 focus:ring-rose-500/40"
                          : "border-slate-200 dark:border-slate-700 focus:ring-emerald-500/40"
                      )}
                      style={{ fontFamily }}
                    />
                    {!textFieldSafety.isSafe && (
                      <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                        <ShieldAlert size={13} className="shrink-0" />
                        <span>{pa(textFieldSafety.reasonAr)}</span>
                      </p>
                    )}
                  </div>

                  {/* Target Count */}
                  <div className="space-y-2">
                    <label className="block text-xs font-black text-slate-700 dark:text-slate-300">
                      {pa("عدد مرات التكرار اليومي المطلوب")}
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      {COUNT_PRESETS.map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setFormTargetCount(num)}
                          className={cn(
                            "min-h-[42px] min-w-[46px] px-3 rounded-xl text-xs font-black border transition-all cursor-pointer tabular-nums",
                            formTargetCount === num
                              ? `${currentTheme.primaryButton} border-transparent shadow-xs`
                              : "bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                          )}
                        >
                          {num}
                        </button>
                      ))}
                      <input
                        type="number"
                        min={1}
                        max={10000}
                        value={formTargetCount}
                        onChange={(e) =>
                          setFormTargetCount(
                            Math.max(
                              1,
                              Math.min(10000, Number(e.target.value) || 1)
                            )
                          )
                        }
                        className="w-24 min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm font-black text-center text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                        aria-label={pa("عدد مخصص")}
                      />
                    </div>
                  </div>

                  {/* Time Slot */}
                  <div className="space-y-2">
                    <label className="block text-xs font-black text-slate-700 dark:text-slate-300">
                      {pa("الوقت المفضّل للورد")}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {TIME_SLOTS.map((slot) => {
                        const active = formTimeSlot === slot.id;
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            onClick={() => setFormTimeSlot(slot.id)}
                            className={cn(
                              "min-h-[40px] px-3 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer",
                              active
                                ? `${currentTheme.accentBg} ${currentTheme.accentText} border ${currentTheme.accentBorder} font-black`
                                : "bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                            )}
                          >
                            {slot.icon}
                            <span>{pa(slot.label)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Source or Note */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-black text-slate-700 dark:text-slate-300">
                      {pa("المصدر أو الفضل أو النية")}
                      <span className="font-semibold text-slate-400">
                        {pa("(اختياري)")}
                      </span>
                    </label>
                    <input
                      type="text"
                      value={formSourceOrNote}
                      onChange={(e) => {
                        setFormSourceOrNote(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      placeholder={pa(
                        "مثال: سورة البقرة - آية ٢٨٦، أو بنية الشفاء والتوفيق"
                      )}
                      maxLength={200}
                      className={cn(
                        "w-full min-h-[44px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2",
                        !sourceFieldSafety.isSafe
                          ? "border-rose-500 dark:border-rose-600 focus:ring-rose-500/40"
                          : "border-slate-200 dark:border-slate-700 focus:ring-emerald-500/40"
                      )}
                    />
                    {!sourceFieldSafety.isSafe && (
                      <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                        <ShieldAlert size={13} className="shrink-0" />
                        <span>{pa(sourceFieldSafety.reasonAr)}</span>
                      </p>
                    )}
                  </div>

                  {/* Pinned / Random toggles */}
                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setFormPinned((p) => !p)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Pin size={16} className="text-amber-500" />
                        <span>{pa("تثبيت هذا الورد في أعلى القائمة")}</span>
                      </span>
                      <span
                        className={cn(
                          "w-10 h-6 rounded-full p-1 transition-colors flex items-center",
                          formPinned
                            ? "bg-emerald-600 justify-end"
                            : "bg-slate-300 dark:bg-slate-600 justify-start"
                        )}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                      </span>
                    </button>

                    {!editingItem && (
                      <button
                        type="button"
                        onClick={() => setFormAddToRandom((p) => !p)}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Sparkles
                            size={16}
                            className="text-emerald-600 dark:text-emerald-400"
                          />
                          <span>
                            {pa("إضافة نسخة أيضاً إلى بطاقات الذكر العشوائي")}
                          </span>
                        </span>
                        <span
                          className={cn(
                            "w-10 h-6 rounded-full p-1 transition-colors flex items-center",
                            formAddToRandom
                              ? "bg-emerald-600 justify-end"
                              : "bg-slate-300 dark:bg-slate-600 justify-start"
                          )}
                        >
                          <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Per-Card Paper Color Picker (Light & Dark Curated Swatches) */}
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-black text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <StickyNote
                          size={14}
                          className={currentTheme.accentText}
                        />
                        <span>{pa("لون ورقة هذه البطاقة")}</span>
                      </label>
                      <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        {pa(getPaperColorMeta(formPaperColor).name)}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {/* Light Swatches */}
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
                        <span className="text-[10px] font-bold text-slate-400 shrink-0 pl-1">
                          {pa("فاتح:")}
                        </span>
                        {NOTEBOOK_PAPER_COLORS.filter((pc) => !pc.isDark).map(
                          (pc) => {
                            const isSelected = formPaperColor === pc.id;
                            return (
                              <button
                                key={pc.id}
                                type="button"
                                onClick={() => setFormPaperColor(pc.id)}
                                className="min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer active:scale-90 transition-transform shrink-0"
                                title={pa(pc.name)}
                                aria-label={pa(pc.name)}
                              >
                                <span
                                  className={cn(
                                    "w-8 h-8 rounded-xl border-2 flex items-center justify-center transition-all shadow-2xs",
                                    pc.swatchClass,
                                    isSelected
                                      ? "ring-2 ring-emerald-500 ring-offset-2 dark:ring-offset-slate-900 scale-110"
                                      : "opacity-85 hover:opacity-100"
                                  )}
                                >
                                  {isSelected && (
                                    <Check
                                      size={14}
                                      strokeWidth={3}
                                      className="text-slate-800"
                                    />
                                  )}
                                </span>
                              </button>
                            );
                          }
                        )}
                      </div>

                      {/* Dark Swatches */}
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
                        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-300 shrink-0 pl-1 flex items-center gap-0.5">
                          <Moon size={10} />
                          <span>{pa("غامق:")}</span>
                        </span>
                        {NOTEBOOK_PAPER_COLORS.filter((pc) => pc.isDark).map(
                          (pc) => {
                            const isSelected = formPaperColor === pc.id;
                            return (
                              <button
                                key={pc.id}
                                type="button"
                                onClick={() => setFormPaperColor(pc.id)}
                                className="min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer active:scale-90 transition-transform shrink-0"
                                title={pa(pc.name)}
                                aria-label={pa(pc.name)}
                              >
                                <span
                                  className={cn(
                                    "w-8 h-8 rounded-xl border-2 flex items-center justify-center transition-all shadow-2xs",
                                    pc.swatchClass,
                                    isSelected
                                      ? "ring-2 ring-amber-400 ring-offset-2 dark:ring-offset-slate-900 scale-110"
                                      : "opacity-90 hover:opacity-100"
                                  )}
                                >
                                  {isSelected && (
                                    <Check
                                      size={14}
                                      strokeWidth={3}
                                      className="text-white"
                                    />
                                  )}
                                </span>
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Live Strict Safety Warning Banner */}
                  {(!liveFormSafety.isSafe || formError) && (
                    <div
                      role="alert"
                      className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border-2 border-rose-400 dark:border-rose-700 text-rose-800 dark:text-rose-200 flex items-start gap-2.5 shadow-sm animate-pulse-once"
                    >
                      <ShieldAlert
                        size={20}
                        className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5"
                      />
                      <div className="space-y-0.5 text-xs leading-relaxed">
                        <div className="font-black text-rose-700 dark:text-rose-300">
                          {pa("⚠️ تحذير هام — نص غير مسموح به")}
                        </div>
                        <p className="font-bold">
                          {(!liveFormSafety.isSafe
                            ? pa(liveFormSafety.reasonAr)
                            : formError) ||
                            pa("يرجى تعديل الكلمات أو الرموز غير المناسبة.")}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2.5 pt-2">
                    <button
                      type="submit"
                      disabled={!liveFormSafety.isSafe}
                      className={cn(
                        "flex-1 min-h-[48px] rounded-xl text-white font-black text-sm shadow-sm transition-all cursor-pointer",
                        !liveFormSafety.isSafe
                          ? "bg-slate-400 dark:bg-slate-700 opacity-60 cursor-not-allowed"
                          : currentTheme.primaryButton
                      )}
                    >
                      {editingItem
                        ? pa("حفظ التعديلات")
                        : pa("حفظ في أورادي الخاصة")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditorOpen(false)}
                      className="min-h-[48px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-sm cursor-pointer"
                    >
                      {pa("إلغاء")}
                    </button>
                  </div>
                </motion.form>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Starter Templates Modal */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isTemplatesOpen && (
              <div
                className="fixed inset-0 z-[9998] flex items-end sm:items-center justify-center p-0 sm:p-4"
                dir={isRtl ? "rtl" : "ltr"}
              >
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsTemplatesOpen(false)}
                  className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
                />

                <motion.div
                  initial={{ opacity: 0, y: 36 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 36 }}
                  className="relative z-10 w-full sm:max-w-2xl max-h-[88dvh] flex flex-col bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
                >
                  <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
                    <div>
                      <h2 className="text-lg font-black text-slate-900 dark:text-white">
                        {pa("قوالب أذكار وأدعية جاهزة")}
                      </h2>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {pa("أضف مباشرة بضغطة واحدة أو اختر التخصيص قبل الحفظ")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsTemplatesOpen(false)}
                      className="w-11 h-11 rounded-full bg-rose-600 hover:bg-rose-700 text-white shadow-sm ring-2 ring-rose-200/80 dark:ring-rose-900/60 flex items-center justify-center transition-all cursor-pointer active:scale-90 shrink-0"
                      aria-label={pa("إغلاق القوالب")}
                      title={pa("إغلاق")}
                    >
                      <X size={21} strokeWidth={3} />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-5 space-y-3">
                    {STARTER_TEMPLATES.map((tpl, idx) => {
                      const cat = getCategoryMeta(tpl.category);
                      const isAdded = personalAwrad.some(
                        (item) => item.text.trim() === tpl.text.trim()
                      );
                      return (
                        <div
                          key={idx}
                          className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 p-4 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                                {pa(tpl.title)}
                              </h3>
                              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                                <span className={cat.accentText}>
                                  {pa(cat.label)}
                                </span>
                                {" · "}
                                <span>{getTimeSlotLabel(tpl.timeSlot)}</span>
                                {" · "}
                                <span>
                                  {tpl.targetCount}{" "}
                                  {tpl.targetCount === 1
                                    ? pa("مرة")
                                    : pa("مرات")}
                                </span>
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setIsTemplatesOpen(false);
                                  openAddModal(tpl);
                                }}
                                className="min-h-[38px] px-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                              >
                                {pa("تخصيص")}
                              </button>
                              <button
                                type="button"
                                disabled={isAdded}
                                onClick={() => handleQuickAddTemplate(tpl)}
                                className={cn(
                                  "min-h-[38px] px-3.5 rounded-xl text-xs font-black flex items-center gap-1 transition-colors cursor-pointer",
                                  isAdded
                                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 cursor-default"
                                    : currentTheme.primaryButton
                                )}
                              >
                                {isAdded ? (
                                  <Check size={14} />
                                ) : (
                                  <Plus size={14} />
                                )}
                                <span>
                                  {isAdded ? pa("مضاف") : pa("إضافة")}
                                </span>
                              </button>
                            </div>
                          </div>

                          <p
                            className="text-base font-bold text-slate-900 dark:text-slate-100 leading-loose"
                            style={{ fontFamily }}
                          >
                            {tpl.text}
                          </p>
                          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            {tpl.sourceOrNote}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Upgraded Settings & Themes Modal */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isDisplayModalOpen && (
              <div
                className="fixed inset-0 z-[9998] flex items-end sm:items-center justify-center p-0 sm:p-4"
                dir={isRtl ? "rtl" : "ltr"}
              >
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsDisplayModalOpen(false)}
                  className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
                />

                <motion.div
                  initial={{ opacity: 0, y: 36 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 36 }}
                  className="relative z-10 w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 sm:p-6 space-y-4 max-h-[90dvh] overflow-y-auto"
                >
                  {/* Mobile Drag Indicator */}
                  <div className="w-12 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto -mt-1 mb-1 sm:hidden shrink-0" />

                  {/* Modal Header with Prominent Close Button */}
                  <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="min-w-0">
                      <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                        {pa("إعدادات وثيمات أذكاري الخاصة")}
                      </h2>
                      <p className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
                        {pa("تخصيص أشكال المفكرة، الثيمات الملكية، والخطوط")}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsDisplayModalOpen(false)}
                      className="w-11 h-11 rounded-full bg-rose-600 hover:bg-rose-700 text-white shadow-sm ring-2 ring-rose-200/80 dark:ring-rose-900/60 flex items-center justify-center transition-all cursor-pointer active:scale-90 shrink-0"
                      aria-label={pa("إغلاق الإعدادات")}
                      title={pa("إغلاق")}
                    >
                      <X size={21} strokeWidth={3} />
                    </button>
                  </div>

                  {/* Balanced 5-Column Navigation Bar */}
                  <div className="grid grid-cols-5 gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl">
                    {[
                      {
                        id: "cards" as const,
                        label: pa("المفكرة"),
                        icon: <NotebookPen size={14} />,
                      },
                      {
                        id: "theme" as const,
                        label: pa("الثيمات"),
                        icon: <Palette size={14} />,
                      },
                      {
                        id: "font" as const,
                        label: pa("الخطوط"),
                        icon: <BookOpen size={14} />,
                      },
                      {
                        id: "goal" as const,
                        label: pa("الهدف"),
                        icon: <Target size={14} />,
                      },
                      {
                        id: "backup" as const,
                        label: pa("النسخ"),
                        icon: <Download size={14} />,
                      },
                    ].map((tab) => {
                      const isActive = settingsTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setSettingsTab(tab.id)}
                          className={cn(
                            "min-h-[46px] px-1 py-1.5 rounded-xl text-[10px] sm:text-xs font-bold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 transition-all cursor-pointer",
                            isActive
                              ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs font-black"
                              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                          )}
                        >
                          {tab.icon}
                          <span className="truncate">{pa(tab.label)}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* TAB 0: NOTEBOOK CARD SHAPES & SMART LAYOUT */}
                  {settingsTab === "cards" && (
                    <div className="space-y-4 pt-1">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-black text-slate-700 dark:text-slate-300">
                            {pa("أشكال وأنماط بطاقات المفكرة")}
                          </label>
                          <span className="text-[11px] font-semibold text-slate-400">
                            {pa("مستوحاة من المفكرة الاحترافية")}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          {NOTEBOOK_CARD_STYLES.map((styleMeta) => {
                            const isSelected = cardStyleId === styleMeta.id;
                            return (
                              <button
                                key={styleMeta.id}
                                type="button"
                                onClick={() =>
                                  handleSelectCardStyle(styleMeta.id)
                                }
                                className={cn(
                                  "text-right p-2.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2 group",
                                  isSelected
                                    ? "border-emerald-500 ring-2 ring-emerald-500/30 bg-emerald-50/20 dark:bg-emerald-950/20 shadow-xs"
                                    : "border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700"
                                )}
                              >
                                {/* Miniature Visual Notebook Shape Preview */}
                                <div className="w-full h-16 rounded-xl border border-stone-200/90 dark:border-slate-700/80 overflow-hidden relative flex flex-col justify-between p-1.5 bg-[#FFFDF7] dark:bg-slate-900">
                                  {styleMeta.id === "lined_journal" && (
                                    <>
                                      <div className="flex items-center justify-center gap-1 pb-1 border-b border-stone-200/80 dark:border-slate-700">
                                        {[0, 1, 2, 3].map((d) => (
                                          <span
                                            key={d}
                                            className="w-1.5 h-1.5 rounded-full bg-stone-300 dark:bg-slate-600"
                                          />
                                        ))}
                                      </div>
                                      <div className="space-y-1.5 px-1 pt-0.5">
                                        <div className="h-1 w-3/4 rounded-full bg-stone-300 dark:bg-slate-600" />
                                        <div className="h-[1px] w-full bg-amber-900/15 dark:bg-slate-700" />
                                        <div className="h-1 w-full rounded-full bg-stone-200 dark:bg-slate-700" />
                                        <div className="h-[1px] w-full bg-amber-900/15 dark:bg-slate-700" />
                                      </div>
                                    </>
                                  )}

                                  {styleMeta.id === "sticky_pastel" && (
                                    <div className="w-full h-full rounded-lg bg-amber-100/90 dark:bg-amber-950/50 p-1.5 flex flex-col justify-between relative">
                                      <span className="w-6 h-1.5 mx-auto bg-white/80 dark:bg-white/20 rounded-xs -mt-2 border border-black/10" />
                                      <div className="space-y-1 pt-1">
                                        <div className="h-1.5 w-2/3 rounded-full bg-amber-800/35 dark:bg-amber-300/40" />
                                        <div className="h-1 w-full rounded-full bg-amber-800/20 dark:bg-amber-300/25" />
                                      </div>
                                      <div className="h-2.5 w-8 rounded bg-amber-500/40 self-end" />
                                    </div>
                                  )}

                                  {styleMeta.id === "bullet_grid" && (
                                    <div className="w-full h-full rounded-lg bg-[radial-gradient(rgba(100,116,139,0.35)_1px,transparent_1px)] [background-size:6px_6px] p-1.5 flex flex-col justify-between">
                                      <div className="flex items-center gap-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                        <div className="h-1.5 w-1/2 rounded-full bg-slate-400/60" />
                                      </div>
                                      <div className="h-1 w-5/6 rounded-full bg-slate-300/70 dark:bg-slate-700" />
                                      <div className="h-1 w-2/3 rounded-full bg-slate-300/70 dark:bg-slate-700" />
                                    </div>
                                  )}

                                  {styleMeta.id === "botanical_parchment" && (
                                    <div className="w-full h-full rounded-lg bg-[#FDF8EF] dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50 p-1.5 flex flex-col justify-between relative overflow-hidden">
                                      <Flower2
                                        size={28}
                                        className="absolute -bottom-1 -left-1 text-emerald-600/25 dark:text-emerald-400/25"
                                      />
                                      <div className="h-1.5 w-1/2 rounded-full bg-emerald-800/35 dark:bg-emerald-300/40" />
                                      <div className="h-1 w-3/4 rounded-full bg-stone-400/35" />
                                      <div className="h-1 w-2/3 rounded-full bg-stone-400/25" />
                                    </div>
                                  )}

                                  {styleMeta.id === "minimal_checklist" && (
                                    <div className="w-full h-full flex flex-col justify-center gap-1.5 px-1">
                                      <div className="flex items-center gap-1.5">
                                        <span className="w-3 h-3 rounded bg-emerald-600 text-white flex items-center justify-center shrink-0">
                                          <Check size={8} strokeWidth={3} />
                                        </span>
                                        <div className="h-1.5 flex-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                                      </div>
                                      <div className="flex items-center gap-1.5">
                                        <span className="w-3 h-3 rounded border border-slate-400 shrink-0" />
                                        <div className="h-1.5 flex-1 rounded-full bg-slate-200 dark:bg-slate-700" />
                                      </div>
                                    </div>
                                  )}

                                  {styleMeta.id === "glass_modern" && (
                                    <div className="w-full h-full rounded-lg bg-gradient-to-br from-sky-100/70 via-white/80 to-purple-100/70 dark:from-slate-800/80 dark:to-slate-900/80 border border-white/80 dark:border-slate-700 overflow-hidden flex flex-col justify-between">
                                      <div
                                        className={cn(
                                          "h-1 w-full bg-gradient-to-r",
                                          currentTheme.swatchGradient
                                        )}
                                      />
                                      <div className="p-1.5 space-y-1">
                                        <div className="h-1.5 w-2/3 rounded-full bg-slate-400/45" />
                                        <div className="h-1 w-full rounded-full bg-slate-400/25" />
                                      </div>
                                    </div>
                                  )}

                                  {isSelected && (
                                    <span className="absolute top-1 left-1 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                                      <Check size={10} strokeWidth={3} />
                                    </span>
                                  )}
                                </div>

                                <div>
                                  <div className="flex items-center justify-between gap-1">
                                    <h4 className="text-xs font-black text-slate-900 dark:text-white truncate">
                                      {pa(styleMeta.name)}
                                    </h4>
                                  </div>
                                  <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                                    {pa(styleMeta.subtitle)}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Global Default Paper Tint Picker (Smart Light & Luxury Dark Palette) */}
                      <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-xs font-black text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                            <StickyNote
                              size={14}
                              className={currentTheme.accentText}
                            />
                            <span>{pa("لون خلفية البطاقات الافتراضي")}</span>
                          </label>
                          <div className="flex items-center gap-2">
                            {Object.keys(cardPaperColors).length > 0 && (
                              <button
                                type="button"
                                onClick={clearAllCardPaperOverrides}
                                className="text-[10px] font-black text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                                title={pa(
                                  "تطبيق اللون الافتراضي على كل البطاقات المخصصة"
                                )}
                              >
                                {pa("توحيد الكل")}
                              </button>
                            )}
                            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                              {pa(getPaperColorMeta(defaultPaperColorId).name)}
                            </span>
                          </div>
                        </div>

                        {/* Tone Filter Segmented Control */}
                        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
                          {[
                            {
                              id: "all" as const,
                              label: pa("الكل (١٤)"),
                            },
                            {
                              id: "light" as const,
                              label: pa("فاتحة ومشرقة"),
                            },
                            {
                              id: "dark" as const,
                              label: pa("غامقة فاخرة"),
                            },
                          ].map((tone) => (
                            <button
                              key={tone.id}
                              type="button"
                              onClick={() => setPaperToneFilter(tone.id)}
                              className={cn(
                                "min-h-[36px] px-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1",
                                paperToneFilter === tone.id
                                  ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-black"
                                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                              )}
                            >
                              {tone.id === "dark" && <Moon size={11} />}
                              <span>{pa(tone.label)}</span>
                            </button>
                          ))}
                        </div>

                        {/* Curated Swatches Grid */}
                        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 pt-0.5">
                          {NOTEBOOK_PAPER_COLORS.filter((pc) => {
                            if (paperToneFilter === "light") return !pc.isDark;
                            if (paperToneFilter === "dark")
                              return Boolean(pc.isDark);
                            return true;
                          }).map((pc) => {
                            const isSelected = defaultPaperColorId === pc.id;
                            return (
                              <button
                                key={pc.id}
                                type="button"
                                onClick={() =>
                                  handleSelectDefaultPaperColor(pc.id)
                                }
                                className={cn(
                                  "min-h-[58px] p-1.5 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-95 transition-all",
                                  isSelected
                                    ? "border-emerald-500 ring-2 ring-emerald-500/25 bg-emerald-50/40 dark:bg-emerald-950/30"
                                    : "border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700"
                                )}
                                title={pa(pc.name)}
                                aria-label={pa(pc.name)}
                              >
                                <span
                                  className={cn(
                                    "w-7 h-7 rounded-lg border-2 flex items-center justify-center shadow-2xs",
                                    pc.swatchClass
                                  )}
                                >
                                  {isSelected && (
                                    <Check
                                      size={13}
                                      strokeWidth={3}
                                      className={
                                        pc.isDark
                                          ? "text-white"
                                          : "text-slate-800"
                                      }
                                    />
                                  )}
                                </span>
                                <span className="text-[9.5px] font-bold text-slate-600 dark:text-slate-300 truncate max-w-full leading-none">
                                  {pa(pc.name)}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {/* Live Contrast-Safe Mini Card Preview */}
                        {(() => {
                          const previewPaper =
                            getPaperColorMeta(defaultPaperColorId);
                          const previewIsDark = Boolean(previewPaper.isDark);
                          return (
                            <div
                              className={cn(
                                "rounded-xl border p-2.5 transition-colors flex items-center justify-between gap-2",
                                previewPaper.cardSurface
                              )}
                            >
                              <div className="min-w-0">
                                <p
                                  className={cn(
                                    "text-[11px] font-black truncate",
                                    previewIsDark
                                      ? "text-white"
                                      : "text-stone-900 dark:text-white"
                                  )}
                                >
                                  {pa("معاينة:")}
                                  {pa(previewPaper.name)}
                                </p>
                                <p
                                  className={cn(
                                    "text-[10px] font-semibold truncate",
                                    previewIsDark
                                      ? "text-slate-300"
                                      : "text-stone-500 dark:text-slate-400"
                                  )}
                                >
                                  سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ
                                  اللَّهِ الْعَظِيمِ
                                </p>
                              </div>
                              <span
                                className={cn(
                                  "px-2.5 py-1 rounded-lg text-[10px] font-black shrink-0 border",
                                  previewPaper.sheetSurface,
                                  previewIsDark
                                    ? "text-amber-300"
                                    : "text-stone-800 dark:text-slate-100"
                                )}
                              >
                                {previewIsDark
                                  ? pa("وضع ليلي فاخر")
                                  : pa("ورق دافئ")}
                              </span>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Grid Layout Mode */}
                      <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                        <label className="block text-xs font-black text-slate-700 dark:text-slate-300">
                          {pa("تخطيط عرض البطاقات (للشاشات الكبيرة)")}
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => handleSelectGridLayout("auto")}
                            className={cn(
                              "min-h-[44px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                              gridLayoutMode === "auto"
                                ? `${currentTheme.primaryButton} border-transparent shadow-xs`
                                : "bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                            )}
                          >
                            <Columns2 size={15} />
                            <span>{pa("شبكة عمودين")}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelectGridLayout("single")}
                            className={cn(
                              "min-h-[44px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                              gridLayoutMode === "single"
                                ? `${currentTheme.primaryButton} border-transparent shadow-xs`
                                : "bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                            )}
                          >
                            <Rows3 size={15} />
                            <span>{pa("عمود واحد مريح")}</span>
                          </button>
                        </div>
                      </div>

                      {/* Smart Sorting Preference */}
                      <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                        <label className="block text-xs font-black text-slate-700 dark:text-slate-300">
                          {pa("ترتيب الأوراد والأولوية")}
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                          {[
                            {
                              id: "custom" as const,
                              label: pa("يدوي (سحب)"),
                            },
                            {
                              id: "pinned_newest" as const,
                              label: pa("المثبت والأحدث"),
                            },
                            {
                              id: "pending_first" as const,
                              label: pa("المتبقية أولاً"),
                            },
                            {
                              id: "most_recited" as const,
                              label: pa("الأكثر قراءة"),
                            },
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleSelectSortMode(opt.id)}
                              className={cn(
                                "min-h-[44px] px-2 rounded-xl border text-[11px] font-bold transition-all cursor-pointer",
                                sortMode === opt.id
                                  ? `${currentTheme.primaryButton} border-transparent shadow-xs font-black`
                                  : "bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                              )}
                            >
                              {pa(opt.label)}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 1: COMPACT THEMES GRID (CLASSIC + LUXURY DARK) */}
                  {settingsTab === "theme" && (
                    <div className="space-y-4 pt-1">
                      <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        {pa(
                          "اختر الطابع اللوني المناسب لوردك اليومي (يتغير الشريط والأزرار تلقائياً):"
                        )}
                      </p>

                      {/* Classic Jewel Themes */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-black text-slate-600 dark:text-slate-300">
                          <span>{pa("ثيمات مضيئة وملكية")}</span>
                          <span className="text-slate-400 font-bold tabular-nums">
                            {pa("٥ ثيمات")}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          {PERSONAL_AWRAD_THEMES.filter(
                            (t) => !t.isDarkTheme
                          ).map((theme) => {
                            const isSelected = activeThemeId === theme.id;
                            return (
                              <button
                                key={theme.id}
                                type="button"
                                onClick={() => handleSelectTheme(theme.id)}
                                className={cn(
                                  "text-right p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 relative overflow-hidden group",
                                  isSelected
                                    ? "border-emerald-500 ring-2 ring-emerald-500/30 bg-emerald-50/20 dark:bg-emerald-950/20 shadow-xs"
                                    : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700"
                                )}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div
                                    className={cn(
                                      "w-8 h-8 rounded-xl shadow-xs shrink-0 bg-gradient-to-br ring-1 ring-black/10",
                                      theme.swatchGradient
                                    )}
                                  />
                                  {isSelected ? (
                                    <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                                      <Check size={12} strokeWidth={3} />
                                    </span>
                                  ) : (
                                    <span className="w-4 h-4 rounded-full border border-slate-300 dark:border-slate-700 shrink-0" />
                                  )}
                                </div>

                                <div>
                                  <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                                    {pa(theme.name)}
                                  </h4>
                                  <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                    {pa(theme.subtitle)}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Deep Dark Luxury Themes */}
                      <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center justify-between text-[11px] font-black text-slate-700 dark:text-slate-200">
                          <span className="flex items-center gap-1.5">
                            <Moon size={13} className="text-amber-500" />
                            <span>
                              {pa("ثيمات غامقة فاخرة (ليلي مريح للعين)")}
                            </span>
                          </span>
                          <span className="text-slate-400 font-bold tabular-nums">
                            {pa("٥ ثيمات")}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          {PERSONAL_AWRAD_THEMES.filter(
                            (t) => t.isDarkTheme
                          ).map((theme) => {
                            const isSelected = activeThemeId === theme.id;
                            return (
                              <button
                                key={theme.id}
                                type="button"
                                onClick={() => handleSelectTheme(theme.id)}
                                className={cn(
                                  "text-right p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2.5 relative overflow-hidden group",
                                  isSelected
                                    ? "border-amber-500 ring-2 ring-amber-500/30 bg-slate-900 text-white shadow-md"
                                    : "border-slate-800/80 bg-slate-950/90 text-white hover:border-slate-600"
                                )}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div
                                    className={cn(
                                      "w-8 h-8 rounded-xl shadow-xs shrink-0 bg-gradient-to-br ring-1 ring-white/20",
                                      theme.swatchGradient
                                    )}
                                  />
                                  {isSelected ? (
                                    <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
                                      <Check size={12} strokeWidth={3} />
                                    </span>
                                  ) : (
                                    <span className="w-4 h-4 rounded-full border border-white/25 shrink-0" />
                                  )}
                                </div>

                                <div>
                                  <h4 className="text-xs sm:text-sm font-black text-white truncate">
                                    {pa(theme.name)}
                                  </h4>
                                  <p className="text-[10px] sm:text-[11px] font-semibold text-slate-300 truncate mt-0.5">
                                    {pa(theme.subtitle)}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: SMART FONTS, SIZE SCALER & DISPLAY */}
                  {settingsTab === "font" && (
                    <div className="space-y-4 pt-1">
                      {/* Precision Font Size Scaler Card */}
                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <ALargeSmall
                              size={17}
                              className={currentTheme.accentText}
                            />
                            <span className="text-xs font-black text-slate-800 dark:text-white">
                              {pa("حجم خط الأذكار والأوراد")}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                "text-[11px] font-black tabular-nums",
                                currentTheme.accentText
                              )}
                            >
                              {fontSizePx}px ·{" "}
                              {getFontSizeTierLabel(fontSizePx)}
                            </span>
                            {(fontSizePx !== 21 ||
                              lineHeightScale !== 2.05) && (
                              <button
                                type="button"
                                onClick={() => {
                                  updateFontSizePx(21);
                                  updateLineHeightScale(2.05);
                                  showToastMessage(
                                    pa("تمت استعادة حجم الخط الافتراضي (21px)"),
                                    "info"
                                  );
                                }}
                                className="min-h-[32px] px-2 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-[10px] font-bold text-slate-600 dark:text-slate-200 flex items-center gap-1 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-600"
                                title={pa("استعادة الافتراضي")}
                              >
                                <RotateCcw size={11} />
                                <span>{pa("افتراضي")}</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Interactive Stepper + Smooth Slider */}
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            disabled={fontSizePx <= 14}
                            onClick={() => {
                              updateFontSizePx(fontSizePx - 1);
                              if (settings.hapticTasbihEnabled !== false)
                                triggerHaptic("light");
                            }}
                            className="min-w-[44px] min-h-[44px] px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 flex items-center justify-center gap-0.5 text-xs font-black cursor-pointer active:scale-90 transition-all shadow-2xs shrink-0"
                            title={pa("تصغير الخط")}
                            aria-label={pa("تصغير حجم الخط")}
                          >
                            <Minus size={14} strokeWidth={2.5} />
                            <span>{pa("أ")}</span>
                          </button>

                          <div className="flex-1 flex flex-col gap-1">
                            <input
                              type="range"
                              min={14}
                              max={38}
                              step={1}
                              value={fontSizePx}
                              onChange={(e) =>
                                updateFontSizePx(Number(e.target.value))
                              }
                              aria-label={pa("شريط التحكم في حجم الخط")}
                              className="w-full h-2 rounded-full appearance-none cursor-pointer accent-emerald-600"
                              style={{
                                background: `linear-gradient(to left, ${
                                  currentTheme.activeRingColor
                                } 0%, ${
                                  currentTheme.activeRingColor
                                } ${Math.round(
                                  ((fontSizePx - 14) / (38 - 14)) * 100
                                )}%, rgba(148,163,184,0.3) ${Math.round(
                                  ((fontSizePx - 14) / (38 - 14)) * 100
                                )}%, rgba(148,163,184,0.3) 100%)`,
                              }}
                            />
                            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 tabular-nums px-0.5">
                              <span>{pa("١٤")}</span>
                              <span>{pa("٢٦")}</span>
                              <span>{pa("٣٨")}</span>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={fontSizePx >= 38}
                            onClick={() => {
                              updateFontSizePx(fontSizePx + 1);
                              if (settings.hapticTasbihEnabled !== false)
                                triggerHaptic("light");
                            }}
                            className="min-w-[44px] min-h-[44px] px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 flex items-center justify-center gap-0.5 text-sm font-black cursor-pointer active:scale-90 transition-all shadow-2xs shrink-0"
                            title={pa("تكبير الخط")}
                            aria-label={pa("تكبير حجم الخط")}
                          >
                            <Plus size={14} strokeWidth={2.5} />
                            <span>{pa("أ")}</span>
                          </button>
                        </div>

                        {/* Smart Quick Size Presets */}
                        <div className="grid grid-cols-5 gap-1.5 pt-0.5">
                          {FONT_SIZE_PRESETS.map((p) => {
                            const isCurrent = fontSizePx === p.px;
                            return (
                              <button
                                key={p.px}
                                type="button"
                                onClick={() => {
                                  updateFontSizePx(p.px);
                                  if (settings.hapticTasbihEnabled !== false)
                                    triggerHaptic("light");
                                }}
                                className={cn(
                                  "min-h-[40px] px-1 rounded-xl border text-[11px] font-bold transition-all cursor-pointer flex flex-col items-center justify-center tabular-nums",
                                  isCurrent
                                    ? `${currentTheme.primaryButton} shadow-xs border-transparent font-black`
                                    : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                                )}
                              >
                                <span>{pa(p.label)}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Smart Line Spacing Control */}
                      <div className="space-y-2">
                        <label className="text-xs font-black text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                          <AlignJustify
                            size={14}
                            className={currentTheme.accentText}
                          />
                          <span>{pa("تباعد السطور والتشكيل")}</span>
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {LINE_HEIGHT_OPTIONS.map((lh) => (
                            <button
                              key={lh.val}
                              type="button"
                              onClick={() => updateLineHeightScale(lh.val)}
                              className={cn(
                                "min-h-[42px] px-2 rounded-xl border text-xs font-bold transition-all cursor-pointer",
                                lineHeightScale === lh.val
                                  ? `${currentTheme.primaryButton} shadow-xs border-transparent font-black`
                                  : "bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                              )}
                            >
                              {pa(lh.label)}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Font Family */}
                      <div className="space-y-2">
                        <label className="text-xs font-black text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                          <Type size={14} className={currentTheme.accentText} />
                          <span>{pa("نوع خط الأذكار والأدعية")}</span>
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {FONT_OPTIONS.map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setFontFamily(f.id)}
                              className={cn(
                                "min-h-[44px] px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer",
                                fontFamily === f.id
                                  ? `${currentTheme.primaryButton} shadow-xs border-transparent`
                                  : "bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                              )}
                              style={{ fontFamily: f.id }}
                            >
                              {pa(f.label)}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Live Interactive Notebook Preview Card */}
                      {(() => {
                        const previewMeta =
                          getPaperColorMeta(defaultPaperColorId);
                        const previewIsDark = Boolean(previewMeta.isDark);
                        return (
                          <div
                            className={cn(
                              "p-3.5 rounded-2xl border text-center transition-colors",
                              previewMeta.cardSurface
                            )}
                          >
                            <p
                              className={cn(
                                "text-[11px] font-bold mb-1.5",
                                previewIsDark
                                  ? "text-slate-300"
                                  : "text-stone-500 dark:text-slate-400"
                              )}
                            >
                              {pa("معاينة فورية على البطاقة (")}
                              {fontSizePx}
                              {pa("بكسل):")}
                            </p>
                            <div
                              className={cn(
                                "p-3 rounded-xl border",
                                previewMeta.sheetSurface
                              )}
                            >
                              <p
                                className={cn(
                                  "font-bold",
                                  previewIsDark
                                    ? "text-slate-50"
                                    : "text-stone-900 dark:text-slate-100"
                                )}
                                style={{
                                  fontFamily,
                                  fontSize,
                                  lineHeight: lineHeightScale,
                                }}
                              >
                                رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي
                                الْآخِرَةِ حَسَنَةً
                              </p>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Hide Completed */}
                      <button
                        type="button"
                        onClick={() => setHideCompleted((prev) => !prev)}
                        className="w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        <span>
                          {pa("إخفاء الأوراد المكتملة لليوم تلقائياً")}
                        </span>
                        <span
                          className={cn(
                            "w-10 h-6 rounded-full p-1 transition-colors flex items-center",
                            hideCompleted
                              ? "bg-emerald-600 justify-end"
                              : "bg-slate-300 dark:bg-slate-600 justify-start"
                          )}
                        >
                          <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                        </span>
                      </button>
                    </div>
                  )}

                  {/* TAB 3: DAILY GRAND GOAL */}
                  {settingsTab === "goal" && (
                    <div className="space-y-4 pt-1">
                      <div className="space-y-2">
                        <label className="block text-xs font-black text-slate-700 dark:text-slate-300">
                          {pa("حدد هدف التسبيح اليومي الإجمالي")}
                        </label>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {pa(
                            "يُحسب مجموع قراءاتك وتكراراتك عبر جميع أورادك الخاصة لليوم لتشجيعك على إتمام هدفك المنشود:"
                          )}
                        </p>
                        <div className="grid grid-cols-5 gap-1.5 pt-1">
                          {GRAND_GOAL_PRESETS.map((g) => {
                            const isCurrent = dailyGrandGoal === g;
                            return (
                              <button
                                key={g}
                                type="button"
                                onClick={() => handleSelectGrandGoal(g)}
                                className={cn(
                                  "min-h-[44px] rounded-xl border text-xs font-black tabular-nums transition-all cursor-pointer",
                                  isCurrent
                                    ? `${currentTheme.primaryButton} shadow-xs border-transparent`
                                    : "bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700"
                                )}
                              >
                                {g}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-300 space-y-1">
                        <div className="flex items-center gap-1.5 font-black">
                          <Award size={16} />
                          <span>{pa("نصيحة إيمانية للمواظبة:")}</span>
                        </div>
                        <p className="leading-relaxed">
                          {pa(
                            "«أَحَبُّ الْأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ». ابدأ بهدف معتدل (مثلاً ٣٠٠ أو ٥٠٠) وثبّت عليه لتبني عادة إيمانية راسخة لا تنقطع."
                          )}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* TAB 4: BACKUP & TRANSFER */}
                  {settingsTab === "backup" && (
                    <div className="space-y-3 pt-1">
                      <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        {pa(
                          "احفظ أذكارك وأورادك الخاصة في ملف آمن لنقلها إلى أي جهاز آخر أو استعادتها مستقبلاً:"
                        )}
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={handleExportAwrad}
                          className="min-h-[48px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-black flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                        >
                          <Download size={17} />
                          <span>{pa("تصدير ملف أورادي")}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="min-h-[48px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-black flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                        >
                          <Upload size={17} />
                          <span>{pa("استيراد ملف")}</span>
                        </button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".json,application/json"
                          onChange={handleImportFile}
                          className="hidden"
                        />
                      </div>
                    </div>
                  )}

                  {/* Bottom Confirmation Bar */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setIsDisplayModalOpen(false)}
                      className="w-full min-h-[46px] rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-black text-xs sm:text-sm shadow-xs transition-all active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Check size={17} strokeWidth={2.5} />
                      <span>{pa("تم الاعتماد والإغلاق")}</span>
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Spiritual Dhikr Card Generator Modal */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {shareCardItem && (
              <div
                className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
                dir={isRtl ? "rtl" : "ltr"}
              >
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setShareCardItem(null)}
                  className="fixed inset-0 bg-slate-950/70 backdrop-blur-md"
                />

                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="relative z-10 w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4 overflow-hidden"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                    <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Sparkles size={16} className="text-amber-500" />
                      <span>{pa("بطاقة الورد الروحية")}</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShareCardItem(null)}
                      className="w-11 h-11 rounded-full bg-rose-600 hover:bg-rose-700 text-white shadow-sm ring-2 ring-rose-200/80 dark:ring-rose-900/60 flex items-center justify-center transition-all cursor-pointer active:scale-90 shrink-0"
                      aria-label={pa("إغلاق البطاقة")}
                      title={pa("إغلاق")}
                    >
                      <X size={21} strokeWidth={3} />
                    </button>
                  </div>

                  {/* Ornate Spiritual Poster Preview */}
                  <div
                    ref={sharePosterRef}
                    className={cn(
                      "p-6 rounded-2xl text-white text-center space-y-4 shadow-lg border relative overflow-hidden",
                      `bg-gradient-to-br ${currentTheme.bannerGradient}`,
                      currentTheme.bannerBorder
                    )}
                  >
                    {/* Bismillah Header */}
                    <div className="text-amber-300/90 text-xs font-black tracking-widest font-serif">
                      بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                    </div>

                    <div className="space-y-1">
                      <span className="text-[11px] font-bold text-white/80 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/20">
                        {pa(getCategoryMeta(shareCardItem.category).label)}
                      </span>
                      <h4 className="text-sm font-black text-white pt-1">
                        {shareCardItem.title}
                      </h4>
                    </div>

                    <p
                      className="text-white text-base sm:text-lg leading-loose font-bold whitespace-pre-line px-2"
                      style={{ fontFamily, lineHeight: 2.1 }}
                    >
                      {shareCardItem.text}
                    </p>

                    {shareCardItem.sourceOrNote && (
                      <p className="text-xs text-white/80 font-medium">
                        📌 {shareCardItem.sourceOrNote}
                      </p>
                    )}

                    <div className="pt-2 border-t border-white/20 text-[10px] text-white/70 font-bold flex items-center justify-between">
                      <span>{pa("أورادي الخاصة")}</span>
                      <span>{pa("تطبيق أذكار المؤمن")}</span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isSharingPoster}
                      onClick={handleExportPoster}
                      className="min-h-[46px] px-4 rounded-xl bg-rose-700 text-white text-xs font-bold disabled:opacity-50"
                    >
                      {pa("مشاركة أو حفظ الصورة")}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await handleShareItem(shareCardItem);
                        setShareCardItem(null);
                      }}
                      className={cn(
                        "flex-1 min-h-[46px] rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 text-white shadow-sm transition-all cursor-pointer",
                        currentTheme.primaryButton
                      )}
                    >
                      <Share2 size={16} />
                      <span>{pa("مشاركة الورد")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSafeCopyItem(shareCardItem)}
                      className="min-h-[46px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Copy size={16} />
                      <span>{pa("نسخ")}</span>
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Customizable Categories Manager Modal */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isCategoriesModalOpen && (
              <div
                className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4"
                dir={isRtl ? "rtl" : "ltr"}
              >
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsCategoriesModalOpen(false)}
                  className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
                />

                <motion.div
                  initial={{ opacity: 0, y: 36 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 36 }}
                  className="relative z-10 w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 sm:p-6 space-y-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <Tags size={18} />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                          {pa("إدارة التصنيفات اليومية")}
                        </h2>
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                          {pa(
                            "أنشئ وخصّص تصنيفات أورادك مثل الصباح، المساء، والصلاة"
                          )}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsCategoriesModalOpen(false)}
                      className="w-11 h-11 rounded-full bg-rose-600 hover:bg-rose-700 text-white shadow-sm ring-2 ring-rose-200/80 dark:ring-rose-900/60 flex items-center justify-center transition-all cursor-pointer active:scale-90 shrink-0"
                      aria-label={pa("إغلاق النافذة")}
                      title={pa("إغلاق")}
                    >
                      <X size={21} strokeWidth={3} />
                    </button>
                  </div>

                  {/* Create / Edit Category Form */}
                  <form
                    onSubmit={handleSaveCustomCategory}
                    className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-800 dark:text-slate-200">
                        {editingCustomCatId
                          ? pa("تعديل التصنيف المحدد")
                          : pa("إضافة تصنيف مخصص جديد")}
                      </span>
                      {editingCustomCatId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCustomCatId(null);
                            setCatFormName("");
                            setCatFormError(null);
                          }}
                          className="text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                        >
                          {pa("إلغاء التعديل")}
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      value={catFormName}
                      onChange={(e) => {
                        setCatFormName(e.target.value);
                        if (catFormError) setCatFormError(null);
                      }}
                      maxLength={32}
                      placeholder={pa(
                        "مثال: أذكار الصباح، أوراد الرزق، بعد الفجر..."
                      )}
                      className={cn(
                        "w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border text-xs sm:text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40",
                        !liveCatSafety.isSafe || catFormError
                          ? "border-rose-500 ring-2 ring-rose-500/25"
                          : "border-slate-200 dark:border-slate-700"
                      )}
                    />

                    {/* Quick Suggestions (only when adding new) */}
                    {!editingCustomCatId && (
                      <div className="flex flex-wrap gap-1.5">
                        {SUGGESTED_CUSTOM_CATEGORY_PRESETS.filter(
                          (p) =>
                            !customCategories.some(
                              (c) => pa(c.name).trim() === pa(p.name)
                            )
                        )
                          .slice(0, 4)
                          .map((preset) => (
                            <button
                              key={pa(preset.name)}
                              type="button"
                              onClick={() => {
                                setCatFormName(pa(preset.name));
                                setCatFormIconId(preset.iconId);
                                setCatFormColorId(preset.colorId);
                                setCatFormError(null);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:border-emerald-400 cursor-pointer transition-colors"
                            >
                              + {pa(preset.name)}
                            </button>
                          ))}
                      </div>
                    )}

                    {/* Color + Icon Picker */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                          {pa("اللون:")}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {(
                            Object.keys(
                              CUSTOM_CATEGORY_COLORS
                            ) as CustomCategoryColorId[]
                          ).map((cid) => {
                            const cm = CUSTOM_CATEGORY_COLORS[cid];
                            const selected = catFormColorId === cid;
                            return (
                              <button
                                key={cid}
                                type="button"
                                onClick={() => setCatFormColorId(cid)}
                                className={cn(
                                  "w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-transform",
                                  cm.swatchClass,
                                  selected
                                    ? "ring-2 ring-slate-900 dark:ring-white ring-offset-2 scale-110"
                                    : "opacity-80 hover:opacity-100"
                                )}
                                aria-label={pa(cm.name)}
                                title={pa(cm.name)}
                              >
                                {selected && (
                                  <Check
                                    size={12}
                                    className="text-white"
                                    strokeWidth={3}
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {CUSTOM_CATEGORY_ICON_OPTIONS.map((ic) => {
                          const selected = catFormIconId === ic.id;
                          return (
                            <button
                              key={ic.id}
                              type="button"
                              onClick={() => setCatFormIconId(ic.id)}
                              className={cn(
                                "min-h-[36px] px-2 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors",
                                selected
                                  ? `${currentTheme.primaryButton} border-transparent shadow-2xs`
                                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                              )}
                              title={pa(ic.label)}
                            >
                              {renderCustomCategoryIcon(ic.id, 13)}
                              <span>{pa(ic.label)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {(!liveCatSafety.isSafe || catFormError) && (
                      <div
                        role="alert"
                        className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200 flex items-start gap-2 text-xs"
                      >
                        <AlertTriangle
                          size={16}
                          className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5"
                        />
                        <span className="font-bold">
                          {(!liveCatSafety.isSafe
                            ? pa(liveCatSafety.reasonAr)
                            : catFormError) || pa("يرجى تعديل اسم التصنيف.")}
                        </span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={!liveCatSafety.isSafe}
                      className={cn(
                        "w-full min-h-[44px] rounded-xl text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-all",
                        !liveCatSafety.isSafe
                          ? "bg-slate-400 dark:bg-slate-700 opacity-60 cursor-not-allowed"
                          : currentTheme.primaryButton
                      )}
                    >
                      {editingCustomCatId ? (
                        <Check size={16} strokeWidth={2.5} />
                      ) : (
                        <Plus size={16} strokeWidth={2.5} />
                      )}
                      <span>
                        {editingCustomCatId
                          ? pa("حفظ التغييرات")
                          : pa("إضافة التصنيف")}
                      </span>
                    </button>
                  </form>

                  {/* Existing Categories List */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-black text-slate-700 dark:text-slate-300">
                      <span>
                        {pa("التصنيفات الحالية (")}
                        {customCategories.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          persistCustomCategories(DEFAULT_CUSTOM_CATEGORIES);
                          showToastMessage(
                            pa("تمت استعادة التصنيفات الافتراضية"),
                            "info"
                          );
                        }}
                        className="text-[11px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw size={12} />
                        <span>{pa("استعادة الافتراضي")}</span>
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      {customCategories.map((catItem, idx) => {
                        const cm =
                          CUSTOM_CATEGORY_COLORS[catItem.colorId] ||
                          CUSTOM_CATEGORY_COLORS.emerald;
                        const count = personalAwrad.filter(
                          (i) =>
                            resolveItemCustomCategoryId(i, customCategories) ===
                            catItem.id
                        ).length;
                        return (
                          <div
                            key={catItem.id}
                            className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/80 px-3 py-2 flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={cn(
                                  "w-8 h-8 rounded-lg border flex items-center justify-center shrink-0",
                                  cm.bgClass,
                                  cm.textClass,
                                  cm.borderClass
                                )}
                              >
                                {renderCustomCategoryIcon(catItem.iconId, 15)}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                                  {pa(catItem.name)}
                                </p>
                                <p className="text-[10px] font-bold text-slate-400 tabular-nums">
                                  {count}{" "}
                                  {count === 1 ? pa("ورد") : pa("أوراد")}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() =>
                                  handleMoveCustomCategory(catItem.id, "up")
                                }
                                className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-35 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                                title={pa("تحريك للأعلى")}
                                aria-label={pa("تحريك للأعلى")}
                              >
                                <ArrowUp size={14} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === customCategories.length - 1}
                                onClick={() =>
                                  handleMoveCustomCategory(catItem.id, "down")
                                }
                                className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-35 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                                title={pa("تحريك للأسفل")}
                                aria-label={pa("تحريك للأسفل")}
                              >
                                <ArrowDown size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  openCategoryManagerModal(catItem)
                                }
                                className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 flex items-center justify-center cursor-pointer"
                                title={pa("تعديل")}
                                aria-label={pa("تعديل {{v0}}", {
                                  v0: pa(catItem.name),
                                })}
                              >
                                <Edit3 size={14} />
                              </button>
                              <button
                                type="button"
                                disabled={customCategories.length <= 1}
                                onClick={() =>
                                  handleDeleteCustomCategory(catItem.id)
                                }
                                className="w-9 h-9 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 disabled:opacity-35 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                                title={pa("حذف التصنيف")}
                                aria-label={pa("حذف {{v0}}", {
                                  v0: pa(catItem.name),
                                })}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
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
export default PersonalAwrad;
