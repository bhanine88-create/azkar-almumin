import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Mail } from 'lucide-react';
import { useAppContext } from '../AppContext';
import { useTranslation } from '../i18n';
import { cn, copyTextToClipboard } from '../lib/utils';
import { SUPPORT_EMAIL, supportMailtoUrl } from '../config/contact';

interface SupportEmailCardProps {
  title?: string;
  description?: string;
  /** 'surface' follows the light/dark page; 'dark' sits on a dark card. */
  tone?: 'surface' | 'dark';
  className?: string;
}

/**
 * The official support address in full, with "email us" and "copy" buttons.
 * Clicks stay inside the card, so it can sit in cards that toggle on click.
 */
export const SupportEmailCard: React.FC<SupportEmailCardProps> = ({ title, description, tone = 'surface', className }) => {
  const { settings } = useAppContext();
  const { t, isRtl } = useTranslation(settings.appLanguage);
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  const handleCopy = async () => {
    if (!(await copyTextToClipboard(SUPPORT_EMAIL))) return;
    setCopied(true);
    window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => setCopied(false), 2200);
  };

  const dark = tone === 'dark';

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "rounded-2xl border p-4",
        isRtl ? "text-right" : "text-left",
        dark
          ? "bg-white/10 border-white/20"
          : "bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-slate-900 border-emerald-500/30 shadow-sm",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <div className={cn(
          "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
          dark ? "bg-amber-500 text-white" : "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
        )}>
          <Mail size={19} />
        </div>
        <div className="min-w-0 flex-1">
          <p className={cn("text-xs sm:text-sm font-black", dark ? "text-white" : "text-slate-900 dark:text-white")}>
            {title ?? t('p5r_support_email_title', 'البريد الرسمي للدعم الفني')}
          </p>
          {description && (
            <p className={cn("text-[11px] leading-relaxed mt-0.5", dark ? "text-white/70" : "text-slate-600 dark:text-slate-400")}>
              {description}
            </p>
          )}
          <a
            href={supportMailtoUrl()}
            dir="ltr"
            className={cn(
              "mt-1.5 inline-block max-w-full break-all text-sm sm:text-base font-black underline-offset-4 hover:underline select-all",
              dark ? "text-amber-200" : "text-emerald-700 dark:text-emerald-300"
            )}
          >
            {SUPPORT_EMAIL}
          </a>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <a
          href={supportMailtoUrl()}
          className={cn(
            "flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-black transition-all active:scale-95",
            dark ? "bg-white/15 hover:bg-white/25 text-white border border-white/20" : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
          )}
        >
          <Mail size={15} />
          <span>{t('p5r_email_us', 'راسلنا الآن')}</span>
        </a>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={t('p5r_copy_support_email', 'نسخ عنوان البريد الإلكتروني')}
          className={cn(
            "flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-black border transition-all active:scale-95",
            copied
              ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
              : dark
                ? "bg-black/20 hover:bg-black/30 border-white/20 text-white"
                : "bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100",
            copied && dark && "text-emerald-200"
          )}
        >
          {copied ? <Check size={15} /> : <Copy size={15} />}
          <span aria-live="polite">{copied ? t('copied', 'تم النسخ') : t('copy', 'نسخ')}</span>
        </button>
      </div>
    </div>
  );
};

export default SupportEmailCard;
