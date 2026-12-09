import React from 'react';
import { ChevronLeft, ChevronRight, Languages } from 'lucide-react';
import { useSmartNavigation } from '../lib/navigation';

/** Entry on the Quran page to the translated Quran (QuranEnc.com). */
export function QuranTranslationCard({ t, isRtl }: {
  t: (key: string, fallback: string) => string;
  isRtl: boolean;
}) {
  const { navigate } = useSmartNavigation();
  const Arrow = isRtl ? ChevronLeft : ChevronRight;
  return (
    <div className="max-w-2xl mx-auto w-full px-4 mb-3">
      <button
        type="button"
        onClick={() => navigate('/quran-translation')}
        data-testid="quran-translation-card"
        className="w-full flex items-center gap-3.5 p-4 rounded-3xl text-start text-white bg-gradient-to-br from-[#0b5d8a] to-[#06283f] border border-sky-200/40 shadow-[0_10px_30px_-10px_rgba(11,93,138,0.55)] active:scale-[0.98] transition-transform"
      >
        <span className="w-12 h-12 shrink-0 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
          <Languages size={24} className="text-sky-200" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-base font-black">{t('p8q_card_title', 'ترجمة معاني القرآن الكريم')}</span>
          <span className="block text-xs font-bold text-sky-100/85 mt-0.5">{t('p8q_card_desc', 'ترجمات معتمدة من QuranEnc.com بلغات عديدة، تعمل دون إنترنت')}</span>
        </span>
        <Arrow size={20} className="text-sky-200 shrink-0" />
      </button>
    </div>
  );
}
