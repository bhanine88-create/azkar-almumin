import {
  StoryThemeId,
  StoryFontId,
  StoryLineSpacingId,
  StoriesPreferences,
} from './storiesStorage';

export interface StoryThemeDefinition {
  id: StoryThemeId;
  name: string;
  subtitle: string;
  isDark: boolean;
  swatchBg: string;
  swatchBorder: string;
  swatchAccent: string;
  pageClass: string;
  headerClass: string;
  cardClass: string;
  cardHoverClass: string;
  softControlBg: string;
  activeControlClass: string;
  mutedTextClass: string;
  hairlineClass: string;
  accentTextClass: string;
  accentBgClass: string;
  secondaryAccentTextClass: string;
  ayahBoxClass: string;
}

export const STORY_THEMES: Record<StoryThemeId, StoryThemeDefinition> = {
  parchment: {
    id: 'parchment',
    name: 'المخطوطة الدافئة',
    subtitle: 'ورق تراثي مريح للعين',
    isDark: false,
    swatchBg: '#F8F3E8',
    swatchBorder: '#DDD0B8',
    swatchAccent: '#115E59',
    pageClass: 'bg-[#F8F3E8] text-[#1F1C18]',
    headerClass: 'bg-[#F8F3E8]/92 border-[#E4DAC4]',
    cardClass: 'bg-[#FCF9F2] border-[#E6DCC6] text-[#1F1C18]',
    cardHoverClass: 'hover:border-emerald-800/45',
    softControlBg: 'bg-[#EFE7D6]/85 border-[#E2D6BE]',
    activeControlClass: 'bg-[#FCF9F2] text-[#1F1C18] shadow-xs',
    mutedTextClass: 'text-[#6A6052]',
    hairlineClass: 'border-[#E6DCC6]',
    accentTextClass: 'text-emerald-800',
    accentBgClass: 'bg-emerald-800 text-white hover:bg-emerald-700',
    secondaryAccentTextClass: 'text-amber-900',
    ayahBoxClass: 'bg-[#F3EBD8]/70 border-[#DFD2B5]',
  },
  light: {
    id: 'light',
    name: 'البياض النقي',
    subtitle: 'سطوع نهاري وتباين عالٍ',
    isDark: false,
    swatchBg: '#FFFFFF',
    swatchBorder: '#E2E8F0',
    swatchAccent: '#0F172A',
    pageClass: 'bg-[#FAFBFD] text-slate-900',
    headerClass: 'bg-white/92 border-slate-200',
    cardClass: 'bg-white border-slate-200 text-slate-900',
    cardHoverClass: 'hover:border-emerald-700/50',
    softControlBg: 'bg-slate-100 border-slate-200',
    activeControlClass: 'bg-white text-slate-900 shadow-xs',
    mutedTextClass: 'text-slate-500',
    hairlineClass: 'border-slate-200',
    accentTextClass: 'text-emerald-800',
    accentBgClass: 'bg-emerald-800 text-white hover:bg-emerald-700',
    secondaryAccentTextClass: 'text-amber-800',
    ayahBoxClass: 'bg-slate-50 border-slate-200',
  },
  emerald: {
    id: 'emerald',
    name: 'الروضة الهادئة',
    subtitle: 'نعومة عشبية بلمسة زمردية',
    isDark: false,
    swatchBg: '#EFF6F2',
    swatchBorder: '#C7DFD3',
    swatchAccent: '#065F46',
    pageClass: 'bg-[#EFF6F2] text-[#10241D]',
    headerClass: 'bg-[#EFF6F2]/92 border-[#CFE3D9]',
    cardClass: 'bg-[#F8FCFA] border-[#D0E3D9] text-[#10241D]',
    cardHoverClass: 'hover:border-emerald-700/60',
    softControlBg: 'bg-[#E2EFE8] border-[#C9DED3]',
    activeControlClass: 'bg-[#F8FCFA] text-[#064E3B] shadow-xs',
    mutedTextClass: 'text-[#4B6B5E]',
    hairlineClass: 'border-[#CFE3D9]',
    accentTextClass: 'text-emerald-800',
    accentBgClass: 'bg-emerald-800 text-white hover:bg-emerald-700',
    secondaryAccentTextClass: 'text-amber-900',
    ayahBoxClass: 'bg-[#E5F1EA]/80 border-[#C6DDD0]',
  },
  sepia: {
    id: 'sepia',
    name: 'الورق العتيق',
    subtitle: 'دفء الكتب والمطالعة الطويلة',
    isDark: false,
    swatchBg: '#F1E5CF',
    swatchBorder: '#D8C4A0',
    swatchAccent: '#7C2D12',
    pageClass: 'bg-[#F1E5CF] text-[#2B1F14]',
    headerClass: 'bg-[#F1E5CF]/92 border-[#DECBA9]',
    cardClass: 'bg-[#F8EFE0] border-[#DFCCA9] text-[#2B1F14]',
    cardHoverClass: 'hover:border-amber-900/50',
    softControlBg: 'bg-[#E6D6B9] border-[#D6C09B]',
    activeControlClass: 'bg-[#FAF3E6] text-[#2B1F14] shadow-xs',
    mutedTextClass: 'text-[#6E563E]',
    hairlineClass: 'border-[#DFCCA9]',
    accentTextClass: 'text-amber-900',
    accentBgClass: 'bg-amber-900 text-[#FAF3E6] hover:bg-amber-800',
    secondaryAccentTextClass: 'text-emerald-900',
    ayahBoxClass: 'bg-[#EADAC0]/75 border-[#D5BF9B]',
  },
  dark: {
    id: 'dark',
    name: 'السكون الليلي',
    subtitle: 'داكن هادئ للقراءة المسائية',
    isDark: true,
    swatchBg: '#020617',
    swatchBorder: '#1E293B',
    swatchAccent: '#34D399',
    pageClass: 'bg-slate-950 text-slate-100',
    headerClass: 'bg-slate-950/92 border-slate-800',
    cardClass: 'bg-slate-900 border-slate-800 text-slate-100',
    cardHoverClass: 'hover:border-emerald-500/50',
    softControlBg: 'bg-slate-900 border-slate-800',
    activeControlClass: 'bg-slate-800 text-white shadow-xs',
    mutedTextClass: 'text-slate-400',
    hairlineClass: 'border-slate-800',
    accentTextClass: 'text-emerald-400',
    accentBgClass: 'bg-emerald-600 text-white hover:bg-emerald-500',
    secondaryAccentTextClass: 'text-amber-300',
    ayahBoxClass: 'bg-slate-900/80 border-slate-800',
  },
};

export interface StoryFontDefinition {
  id: StoryFontId;
  name: string;
  tag: string;
  cssFamily: string;
}

export const STORY_FONTS: Record<StoryFontId, StoryFontDefinition> = {
  amiri: {
    id: 'amiri',
    name: 'الأميري الأصيل',
    tag: 'كلاسيكي للكتب',
    cssFamily: "'Amiri', Georgia, serif",
  },
  scheherazade: {
    id: 'scheherazade',
    name: 'شهرزاد النسخي',
    tag: 'تراثي مشكول',
    cssFamily: "'Scheherazade New', 'Amiri', serif",
  },
  tajawal: {
    id: 'tajawal',
    name: 'تجول العصري',
    tag: 'بسيط وواضح',
    cssFamily: "'Tajawal', system-ui, sans-serif",
  },
  cairo: {
    id: 'cairo',
    name: 'القاهرة الهندسي',
    tag: 'متوازن وحديث',
    cssFamily: "'Cairo', system-ui, sans-serif",
  },
  qadasi: {
    id: 'qadasi',
    name: 'ريم كوفي',
    tag: 'طابع المخطوطات',
    cssFamily: "'Reem Kufi', 'Amiri', serif",
  },
};

export const LINE_SPACING_MAP: Record<
  StoryLineSpacingId,
  { id: StoryLineSpacingId; label: string; value: number }
> = {
  compact: { id: 'compact', label: 'متقارب', value: 1.55 },
  balanced: { id: 'balanced', label: 'متوازن', value: 1.75 },
  relaxed: { id: 'relaxed', label: 'مريح جداً', value: 1.95 },
};

export interface SmartStoryPreset {
  id: string;
  title: string;
  subtitle: string;
  patch: Partial<StoriesPreferences>;
}

export const SMART_STORY_PRESETS: SmartStoryPreset[] = [
  {
    id: 'heritage',
    title: 'المخطوطة التراثية',
    subtitle: 'أميري · ورق دافئ · إبراز الآيات',
    patch: {
      theme: 'parchment',
      fontFamily: 'amiri',
      fontSize: 21,
      lineSpacing: 'balanced',
      highlightVerses: true,
      warmEyeCare: false,
      focusMode: false,
    },
  },
  {
    id: 'modern',
    title: 'القراءة العصرية',
    subtitle: 'تجول · بياض صافي · سرعة التصفح',
    patch: {
      theme: 'light',
      fontFamily: 'tajawal',
      fontSize: 19,
      lineSpacing: 'balanced',
      highlightVerses: true,
      warmEyeCare: false,
      focusMode: false,
    },
  },
  {
    id: 'rawdah',
    title: 'خلوة الروضة',
    subtitle: 'خلفية زمردية · شهرزاد · تباعد مريح',
    patch: {
      theme: 'emerald',
      fontFamily: 'scheherazade',
      fontSize: 22,
      lineSpacing: 'relaxed',
      highlightVerses: true,
      warmEyeCare: false,
      focusMode: true,
    },
  },
  {
    id: 'night',
    title: 'السكون الليلي',
    subtitle: 'داكن · حماية العين · هدوء بصري',
    patch: {
      theme: 'dark',
      fontFamily: 'cairo',
      fontSize: 20,
      lineSpacing: 'relaxed',
      highlightVerses: true,
      warmEyeCare: true,
      focusMode: true,
    },
  },
];
