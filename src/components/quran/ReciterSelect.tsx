import React from 'react';
import { Headphones } from 'lucide-react';
import { RECITERS } from '../../reciters';

type Translate = (key: string, fallback?: string) => string;

/**
 * Reciter picker used inside the Quran section (client phase 6).
 * Reciter names stay in Arabic: the data has no Latin names.
 */
export const ReciterSelect: React.FC<{
  reciter: number;
  setReciter: (id: number) => void;
  t: Translate;
  label?: string;
}> = ({ reciter, setReciter, t, label }) => (
  <div className="space-y-2">
    <label className="text-xs font-black text-teal-600 dark:text-teal-400 uppercase tracking-widest flex items-center gap-2">
      <Headphones size={14} /> {label || t('p6q_reciter_label', 'القارئ المختار للتلاوة')}
    </label>
    <select
      value={reciter}
      onChange={(e) => setReciter(Number(e.target.value))}
      dir="rtl"
      className="w-full bg-black/5 dark:bg-white/5 text-slate-800 dark:text-white font-black text-sm p-3 rounded-2xl border border-black/10 dark:border-white/10 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
    >
      {RECITERS.map((r) => (
        <option key={r.id} value={r.id} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-white">
          {r.name} ({r.style})
        </option>
      ))}
    </select>
  </div>
);
