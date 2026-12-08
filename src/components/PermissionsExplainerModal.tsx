import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { MapPin, Bell, AlarmClock, Volume2, HardDrive, ShieldCheck, X, Check, Lock } from 'lucide-react';
import { useAppContext } from '../AppContext';
import { useTranslation } from '../i18n';
import { cn } from '../lib/utils';
import { useAndroidBackClose } from '../hooks/useAndroidBackClose';

interface PermissionsExplainerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/** One easing for the whole sheet: a fast start that settles softly, no overshoot. */
const SHEET_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Permissions primer shown once after install, right before Android's own
 * dialog (closing it is what asks the system; see PrayerNotificationManager).
 *
 * Phase 6 redesign (client request): a light sheet in the app's emerald
 * palette instead of the dark card, sliding up from the bottom on phones and
 * fading in centred on wide screens. The backdrop fades with it rather than
 * snapping in, there is no backdrop blur (it stuttered in the Android WebView),
 * and the sheet stays mounted until its exit animation ends, so it neither
 * jumps in nor vanishes abruptly.
 */
export const PermissionsExplainerModal: React.FC<PermissionsExplainerModalProps> = ({ isOpen, onClose }) => {
  const { settings } = useAppContext();
  const { t, isRtl } = useTranslation(settings.appLanguage);
  useAndroidBackClose(isOpen, onClose);

  const permissionsList = [
    {
      id: 'location',
      Icon: MapPin,
      tone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
      title: t('md_perm_loc_title', 'إذن الموقع الجغرافي (Location)'),
      badge: t('md_perm_loc_badge', 'مواقيت الصلاة والقبلة'),
      purpose: t('md_perm_loc_purpose', 'يُستخدم حصرياً لحساب مواقيت الصلاة بدقة فلكية حسب إحداثيات مدينتك وتحديد زاوية اتجاه القبلة عبر البوصلة.'),
      privacyNote: t('md_perm_loc_privacy', 'لا نقوم بتتبع موقعك، ولا يتم تخزينه أو إرساله إلى أي خادم خارجي.')
    },
    {
      id: 'notifications',
      Icon: Bell,
      tone: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
      title: t('md_perm_notif_title', 'إذن الإشعارات والتنبيهات (Notifications)'),
      badge: t('md_perm_notif_badge', 'الأذان والأذكار'),
      purpose: t('md_perm_notif_purpose', 'لإرسال تنبيهات الأذان عند دخول أوقات الصلاة، والتذكير بأذكار الصباح والمساء والورد اليومي.'),
      privacyNote: t('md_perm_notif_privacy', 'التنبيهات تعمل برمجياً على جهازك وخالية تماماً من الإعلانات الترويجية أو التتبع.')
    },
    {
      // Requested right after notifications when the explainer closes. On newer
      // Android this opens a system screen, so the user is told before it does.
      id: 'exact-alarms',
      Icon: AlarmClock,
      tone: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
      title: t('md_perm_alarm_title', 'المنبّهات الدقيقة (Alarms & reminders)'),
      badge: t('md_perm_alarm_badge', 'في الوقت بالدقيقة'),
      purpose: t('md_perm_alarm_purpose', 'ليصل الأذان وأذكار الصباح والمساء والذكر في وقتها بالدقيقة حتى والتطبيق مغلق. إن لم يكن مفعّلاً سيفتح أندرويد شاشة «المنبّهات والتذكيرات»: فعّل الخيار ثم ارجع إلى التطبيق.'),
      privacyNote: t('md_perm_alarm_privacy', 'يُستخدم لضبط مواعيد التنبيهات على جهازك فقط.')
    },
    {
      id: 'audio',
      Icon: Volume2,
      tone: 'bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300',
      title: t('md_perm_audio_title', 'الصوت والتغذية اللمسية (Audio & Haptics)'),
      badge: t('md_perm_audio_badge', 'التلاوة والتسبيح'),
      purpose: t('md_perm_audio_purpose', 'لتشغيل تلاوة القرآن الكريم والأدعية وصوت نقرات المسبحة والاهتزاز اللمسي لتسبيح سهل دون النظر للشاشة.'),
      privacyNote: t('md_perm_audio_privacy', 'تعمل التغذية اللمسية مباشرة عبر حساسات جهازك.')
    },
    {
      id: 'storage',
      Icon: HardDrive,
      tone: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
      title: t('md_perm_store_title', 'التخزين المحلي الآمن (Local Storage)'),
      badge: t('md_perm_store_badge', 'العمل دون إنترنت'),
      purpose: t('md_perm_store_purpose', 'لحفظ إحصائيات التسبيح، وآخر آية وقفت عندها في المصحف، وصفحات التفسير لتعمل بكفاءة دون اتصال بالإنترنت.'),
      privacyNote: t('md_perm_store_privacy', 'تظل بياناتك ملكك وحدك ومحفوظة بأمان في ذاكرة جهازك.')
    }
  ];

  const sheet = (
    <AnimatePresence>
      {isOpen && (
        <div
          key="permissions-explainer"
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-[10050] flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="permissions-explainer-title"
          data-testid="permissions-explainer"
        >
          <motion.div
            className="absolute inset-0 bg-slate-900/45"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            onClick={onClose}
          />

          <motion.div
            initial={{ y: 48, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.42, ease: SHEET_EASE }}
            style={{ willChange: 'transform, opacity' }}
            className={cn(
              'relative w-full sm:max-w-lg flex flex-col max-h-[88vh] overflow-hidden',
              'rounded-t-[28px] sm:rounded-[28px]',
              'bg-gradient-to-b from-white via-white to-emerald-50/70 dark:from-slate-800 dark:via-slate-800 dark:to-slate-900',
              'border border-emerald-900/10 dark:border-white/10',
              'shadow-[0_-12px_40px_-12px_rgba(8,57,39,0.35)] text-slate-800 dark:text-slate-100'
            )}
          >
            {/* Grab handle (phones) */}
            <div className="sm:hidden mx-auto mt-2.5 mb-0.5 h-1.5 w-11 rounded-full bg-slate-300/80 dark:bg-white/20 shrink-0" />

            {/* Header */}
            <div className="px-5 pt-3 sm:pt-5 pb-3.5 flex items-start gap-3 shrink-0">
              <div className="w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-600/25">
                <ShieldCheck size={24} />
              </div>
              <div className="min-w-0 flex-1">
                <h3 id="permissions-explainer-title" className="text-[17px] sm:text-lg font-black leading-snug text-slate-900 dark:text-white">
                  {t('md_perm_heading', 'الشفافية وسياسة الأذونات')}
                </h3>
                <p className="mt-0.5 text-[11.5px] font-bold text-emerald-700 dark:text-emerald-300">
                  {t('md_perm_subheading', 'معايير الخصوصية والأمان لمتجر التطبيقات')}
                </p>
              </div>
              <button
                onClick={onClose}
                aria-label={t('close', 'إغلاق')}
                className="w-9 h-9 shrink-0 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 dark:bg-white/10 dark:hover:bg-white/15 dark:text-slate-300 flex items-center justify-center transition-colors active:scale-95"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-5 pb-3">
              <p className="mb-3 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-600/10 dark:border-emerald-400/15 px-3.5 py-2.5 text-[12px] leading-relaxed font-bold text-emerald-900 dark:text-emerald-100">
                {t('md_perm_intro', 'تطبيق "أذكار المؤمن" صُمم ليكون تطبيقاً آمناً ومجانياً بالكامل لوجه الله تعالى، ولا نطلب إلا الأذونات التقنية الضرورية لخدمتك بدقة:')}
              </p>

              <ul className="space-y-2.5">
                {permissionsList.map(({ id, Icon, tone, title, badge, purpose, privacyNote }, index) => (
                  <motion.li
                    key={id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.32, ease: SHEET_EASE, delay: 0.12 + index * 0.05 }}
                    className="rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-white/10 p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                  >
                    <div className="flex items-start gap-3">
                      <div className={cn('w-10 h-10 shrink-0 rounded-xl flex items-center justify-center', tone)}>
                        <Icon size={20} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-[13px] font-black text-slate-900 dark:text-white leading-snug">{title}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                            {badge}
                          </span>
                        </div>
                        <p className="mt-1 text-[11.5px] leading-relaxed font-semibold text-slate-600 dark:text-slate-300">
                          {purpose}
                        </p>
                        <p className="mt-1.5 flex items-start gap-1.5 text-[10.5px] leading-relaxed font-bold text-emerald-700 dark:text-emerald-300">
                          <Check size={13} strokeWidth={3} className="shrink-0 mt-[1px]" />
                          <span>{privacyNote}</span>
                        </p>
                      </div>
                    </div>
                  </motion.li>
                ))}
              </ul>
            </div>

            {/* Footer */}
            <div className="shrink-0 px-4 sm:px-5 pt-3 pb-[max(env(safe-area-inset-bottom,0px),16px)] border-t border-slate-200/70 dark:border-white/10 bg-white/90 dark:bg-slate-900/80">
              <button
                onClick={onClose}
                data-testid="permissions-explainer-continue"
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black text-sm shadow-lg shadow-emerald-700/25 hover:brightness-105 active:scale-[0.98] transition-all"
              >
                {t('md_perm_continue', 'فهمت ذلك، واستمر')}
              </button>
              <p className="mt-2 flex items-center justify-center gap-1.5 text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
                <Lock size={11} className="shrink-0" />
                {t('p6p_perm_footer_note', 'يمكنك تغيير أي إذن لاحقاً من إعدادات الجهاز')}
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  return typeof document !== 'undefined' ? createPortal(sheet, document.body) : sheet;
};
