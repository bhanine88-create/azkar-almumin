import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../AppContext';
import { Reminder } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, X, Clock, ArrowRight, Sparkles, Sun, Moon, Sunrise, Sunset } from 'lucide-react';
import { cn, triggerSafeNotification, triggerHaptic, normalizeCompleteDhikrText } from '../lib/utils';
import { playNotificationChimeSound } from '../lib/sounds';
import { NOTIFICATION_SOUNDS } from '../constants';
import { INITIAL_HABITS } from '../data/habitsData';
import { useAdhkarCounts } from '../context/AdhkarCountsContext';
import { PermissionsExplainerModal } from './PermissionsExplainerModal';
import { safeLocalStorageGetItem, safeLocalStorageSetItem, safeLocalStorageRemoveItem } from "../utils/storage";
import { 
  syncAllLocalNotifications, 
  registerNotificationActionListener, 
  initializeNotificationChannels,
  checkLocalNotificationPermissions,
  requestLocalNotificationPermissions,
  hasExactAlarmPermission,
  requestExactAlarmPermission,
  isInQuietHours,
  dhikrForSlot
} from '../services/localNotificationService';
import { adhkarNotificationController } from '../services/adhkarNotificationController';
import { useGlobalAudio } from '../context/GlobalAudioContext';
import { PRAYER_LOCATION_EVENT, resolvePrayerLocationIfNeeded } from '../services/prayerLocation';
import { onReminderCardRoute } from '../services/reminderCardNative';
import { crossesScheduledMinute } from '../services/notificationClock';
import { RandomDhikr, isRandomDhikrNativeAvailable, onNativeRandomDhikr, randomDhikrStyle } from '../services/randomDhikrNative';

/**
 * Marks that the permissions explainer has been shown once on this install.
 * Versioned, so a future change to what the app asks for can show it again.
 */
const PERMISSIONS_INTRO_KEY = 'believer_permissions_intro_v1';

/**
 * Marks that the explainer has been shown for exact alarms. Separate, so users
 * who saw the explainer before it covered exact alarms are shown it once more.
 */
const EXACT_ALARMS_INTRO_KEY = 'believer_exact_alarms_intro_v1';

const PRAYER_NAMES: Record<string, string> = {
  Fajr: 'الفجر',
  Sunrise: 'الشروق',
  Dhuhr: 'الظهر',
  Asr: 'العصر',
  Maghrib: 'المغرب',
  Isha: 'العشاء'
};

export const PrayerNotificationManager: React.FC = () => {
  const navigate = useNavigate();
  const { settings, updateSettings, adhkarData, isCategoryCompleted } = useAppContext();
  const { isCategoryFinished } = useAdhkarCounts();
  const { playAdhan, stopAdhan } = useGlobalAudio();
  const [activeNotification, setActiveNotification] = useState<{ 
    name: string; 
    time: string; 
    type?: string; 
    route?: string;
    details?: string;
  } | null>(null);
  const [prayerTimes, setPrayerTimes] = useState<any>(null);
  const [showPermissionsIntro, setShowPermissionsIntro] = useState(false);
  const lastNotifiedRef = useRef<Record<string, string>>({});
  const lastRandomSlotRef = useRef<string>('');
  const reminderClockRef = useRef<number>(Date.now());
  const prevMorningTimeRef = useRef<string>(settings.morningAdhkarTime);
  const prevEveningTimeRef = useRef<string>(settings.eveningAdhkarTime);

  // Clear suppression when user updates adhkar times so newly chosen times take effect immediately
  useEffect(() => {
    if (prevMorningTimeRef.current !== settings.morningAdhkarTime) {
      prevMorningTimeRef.current = settings.morningAdhkarTime;
      delete lastNotifiedRef.current['morning-adhkar'];
      delete lastNotifiedRef.current['morning-adhkar-followup'];
      delete lastNotifiedRef.current['morning-session-alert'];
      syncAllLocalNotifications(settingsRef.current).catch(() => {});
    }
  }, [settings.morningAdhkarTime]);

  useEffect(() => {
    if (prevEveningTimeRef.current !== settings.eveningAdhkarTime) {
      prevEveningTimeRef.current = settings.eveningAdhkarTime;
      delete lastNotifiedRef.current['evening-adhkar'];
      delete lastNotifiedRef.current['evening-adhkar-followup'];
      delete lastNotifiedRef.current['evening-session-alert'];
      syncAllLocalNotifications(settingsRef.current).catch(() => {});
    }
  }, [settings.eveningAdhkarTime]);

  // Lets the permission effect below run once and still schedule with current
  // settings, instead of re-running — and re-requesting — on every settings write.
  const settingsRef = useRef(settings);
  const [locationVersion, setLocationVersion] = useState(0);
  settingsRef.current = settings;
  const firstRunPromptDoneRef = useRef(false);

  // 1. Initialize Capacitor notification channels and deep link navigation on mount
  useEffect(() => {
    initializeNotificationChannels();
    registerNotificationActionListener((route) => {
      if (route) {
        navigate(route);
      }
    });
  }, [navigate]);

  // 2. Central Adhkar Notification Controller: Guarantee active defaults & silent startup verification
  useEffect(() => {
    let cancelled = false;

    const runCentralStartupVerification = async () => {
      try {
        await adhkarNotificationController.verifyAndResetAtStartup(settingsRef.current, {
          isCategoryCompleted: (cat) => isCategoryCompleted(cat),
          updateSettings: (newSet) => updateSettings(newSet)
        });

        if (cancelled) return;
      } catch (err) {
        console.debug('[PrayerNotificationManager] Central controller verification error:', err);
      }
    };

    runCentralStartupVerification();

    return () => {
      cancelled = true;
    };
  }, [updateSettings, isCategoryCompleted]);

  /*
    3. Silent permission verification on every app entry + explicit prompt on first install.
    - Checks required notification permissions silently on every mount, focus, pageshow, and visibilitychange.
    - If granted, silently keeps background notification alarms synchronized without popping any dialogs.
    - Uses adhkarNotificationController to evaluate missed triggers on resume/pageshow.
    - On very first run, introduces the permissions explainer so the user can grant notifications seamlessly.
  */
  useEffect(() => {
    let cancelled = false;

    // Silent check logic: checks permissions and synchronizes alarms if already granted without bothering the user
    const performSilentPermissionCheck = async () => {
      try {
        await initializeNotificationChannels();
        const perm = await checkLocalNotificationPermissions();
        if (cancelled) return;

        const isGranted = perm.display === 'granted' || 
          (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted');

        if (isGranted) {
          await syncAllLocalNotifications(settingsRef.current);
        }

        // Silent verification & active background schedule sync on app resume
        await adhkarNotificationController.verifyAndResetAtStartup(settingsRef.current, {
          isCategoryCompleted: (cat) => isCategoryCompleted(cat)
        });
      } catch (err) {
        // Silent fail-safe to ensure smooth experience without throwing
        console.debug('[PrayerNotificationManager] Silent permission check:', err);
      }
    };

    // Run silent check immediately on mount
    performSilentPermissionCheck();

    // First install / explainer flow with safe delay
    const firstRunTimer = setTimeout(async () => {
      // This effect re-runs whenever an adhkar category is completed; asking
      // again each time would spend the user's last chance at the dialog.
      if (cancelled || firstRunPromptDoneRef.current) return;
      firstRunPromptDoneRef.current = true;
      try {
        const perm = await checkLocalNotificationPermissions();
        const canStillAsk = perm.display === 'prompt' || perm.display === 'prompt-with-rationale';

        if (canStillAsk) {
          // Explain once per install, then let modal trigger system prompt
          if (!safeLocalStorageGetItem(PERMISSIONS_INTRO_KEY)) {
            setShowPermissionsIntro(true);
            return;
          }
          const res = await requestLocalNotificationPermissions();
          if (cancelled) return;
          if (res.display === 'granted') {
            await syncAllLocalNotifications(settingsRef.current);
          }
        } else if (
          perm.display === 'granted' &&
          settingsRef.current.notificationsEnabled &&
          !safeLocalStorageGetItem(EXACT_ALARMS_INTRO_KEY) &&
          !(await hasExactAlarmPermission())
        ) {
          // Notifications are on but Android may hold them back by minutes:
          // explain once, then the explainer's button opens the alarms screen.
          if (!cancelled) setShowPermissionsIntro(true);
        }
      } catch (err) {
        console.warn('[PrayerNotificationManager] First-run permission prompt check error:', err);
      }
    }, 1600);

    // Silent check on every app open / resume / return to foreground
    const handleAppEntryResume = () => {
      reminderClockRef.current = Date.now();
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        performSilentPermissionCheck();
      }
    };

    document.addEventListener('visibilitychange', handleAppEntryResume);
    window.addEventListener('focus', handleAppEntryResume);
    window.addEventListener('pageshow', handleAppEntryResume);

    return () => {
      cancelled = true;
      clearTimeout(firstRunTimer);
      document.removeEventListener('visibilitychange', handleAppEntryResume);
      window.removeEventListener('focus', handleAppEntryResume);
      window.removeEventListener('pageshow', handleAppEntryResume);
    };
  }, [isCategoryCompleted]);

  /** Dismissing the explainer is what actually asks Android for the permission. */
  const handlePermissionsIntroClose = React.useCallback(async () => {
    safeLocalStorageSetItem(PERMISSIONS_INTRO_KEY, 'true');
    safeLocalStorageSetItem(EXACT_ALARMS_INTRO_KEY, 'true');
    setShowPermissionsIntro(false);
    try {
      const perm = await requestLocalNotificationPermissions();
      if (perm.display === 'granted') {
        // Without exact alarms Android may deliver the adhan minutes late. The
        // explainer the user just closed says this screen comes next.
        if (!(await hasExactAlarmPermission())) {
          await requestExactAlarmPermission();
        }
        await syncAllLocalNotifications(settingsRef.current);
      }
    } catch (err) {
      console.warn('[PrayerNotificationManager] Permission request after explainer failed:', err);
    }
  }, []);

  // 4. Automatically sync OS background local notifications for the days ahead
  useEffect(() => {
    const timer = setTimeout(() => {
      syncAllLocalNotifications(settings).catch(err => {
        console.warn('[PrayerNotificationManager] Background local notification sync error:', err);
      });
    }, 1200);

    return () => clearTimeout(timer);
  }, [
    settings.notificationsEnabled,
    settings.prayerNotificationsEnabled,
    settings.prayerNotificationSettings,
    settings.prayerCalcMethod,
    settings.prayerAsrMethod,
    settings.prayerOffsets,
    settings.prayerDaylightSaving,
    settings.morningNotificationsEnabled,
    settings.morningAdhkarTime,
    settings.morningAdhkarEndTime,
    settings.morningAdhkarFollowupEnabled,
    settings.eveningNotificationsEnabled,
    settings.eveningAdhkarTime,
    settings.eveningAdhkarEndTime,
    settings.eveningAdhkarFollowupEnabled,
    settings.sunnahReminderEnabled,
    settings.sunnahReminderTime,
    settings.reminders,
    settings.randomAdhkarEnabled,
    settings.randomAdhkarInterval,
    settings.randomAdhkarQuietHoursEnabled,
    settings.randomAdhkarQuietStart,
    settings.randomAdhkarQuietEnd,
    settings.randomAdhkarNotificationType,
    settings.randomAdhkarTheme,
    settings.randomAdhkarPosition,
    settings.customRandomAdhkar
  ]);

  const getAudioUrl = (type: string, soundId?: string) => {
    const finalSoundId = soundId || (
      type === 'prayer' ? settings.prayerRingtone :
      type === 'morning' ? settings.morningAdhkarRingtone :
      type === 'evening' ? settings.eveningAdhkarRingtone :
      settings.customReminderRingtone
    );
    
    // The default sound is now the Makkah adhan. An adhan means prayer time, so
    // reminders left on "default" get the soft chime instead.
    const isDefault = !finalSoundId || finalSoundId === 'default';
    const effectiveId = isDefault && type !== 'prayer' ? 'soft-chime' : finalSoundId;
    const sound = NOTIFICATION_SOUNDS.find(s => s.id === effectiveId) || NOTIFICATION_SOUNDS[0];
    return sound.url;
  };


  useEffect(() => {
    const fetchTimes = async () => {
      if (settings.prayerManualMode && settings.prayerManualTimes) {
        setPrayerTimes(settings.prayerManualTimes);
        return;
      }
      const savedCity = safeLocalStorageGetItem('prayer_city');
      const savedCountry = safeLocalStorageGetItem('prayer_country') || '';
      const savedLat = safeLocalStorageGetItem('prayer_lat');
      const savedLng = safeLocalStorageGetItem('prayer_lng');
      const calcMethod = settings.prayerCalcMethod || safeLocalStorageGetItem('prayer_method') || '4';
      const asrMethod = settings.prayerAsrMethod || safeLocalStorageGetItem('prayer_asr_method') || '0';

      const now = new Date();
      const dateStr = `${now.getDate()}-${now.getMonth() + 1}-${now.getFullYear()}`;

      let url = '';
      let isAddress = false;
      if (savedLat && savedLng) {
        url = `https://api.aladhan.com/v1/timings/${dateStr}?latitude=${savedLat}&longitude=${savedLng}&method=${calcMethod}&school=${asrMethod}`;
      } else if (savedCity) {
        url = `https://api.aladhan.com/v1/timingsByAddress/${dateStr}?address=${encodeURIComponent(savedCity + ', ' + savedCountry)}&method=${calcMethod}&school=${asrMethod}`;
        isAddress = true;
      } else {
        url = `https://api.aladhan.com/v1/timings/${dateStr}?method=${calcMethod}&school=${asrMethod}`;
      }

      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);
        
        let res = await fetch(url, { 
          signal: controller.signal,
          mode: 'cors',
          credentials: 'omit',
          referrerPolicy: 'no-referrer'
        });
        
        if (!res.ok && isAddress && savedCity) {
          const fallbackUrl = `https://api.aladhan.com/v1/timingsByCity/${dateStr}?city=${encodeURIComponent(savedCity)}&country=${encodeURIComponent(savedCountry)}&method=${calcMethod}&school=${asrMethod}`;
          res = await fetch(fallbackUrl, {
            signal: controller.signal,
            mode: 'cors',
            credentials: 'omit',
            referrerPolicy: 'no-referrer'
          });
        }
        clearTimeout(timeoutId);
        
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        
        const json = await res.json();
        if (json.code === 200 && json.data?.timings) {
          const timings = { ...json.data.timings };
          const offsets = settings.prayerOffsets || {};
          
          Object.keys(PRAYER_NAMES).forEach(prayerKey => {
            if (timings[prayerKey]) {
              const timePart = timings[prayerKey].split(' ')[0];
              let [h, m] = timePart.split(':').map(Number);
              
              const isPM = timings[prayerKey].toLowerCase().includes('pm');
              const isAM = timings[prayerKey].toLowerCase().includes('am');
              if (isPM && h < 12) h += 12;
              if (isAM && h === 12) h = 0;

              const date = new Date();
              date.setHours(h, m, 0, 0);
              
              if (offsets[prayerKey]) {
                date.setMinutes(date.getMinutes() + offsets[prayerKey]);
              }
              
              if (settings.prayerDaylightSaving) {
                date.setHours(date.getHours() + 1);
              }
              
              timings[prayerKey] = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
            }
          });
          
          setPrayerTimes(timings);
        }
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          console.warn('Silent failure fetching prayer times:', err.message);
        }
      }
    };

    fetchTimes();
    const interval = setInterval(fetchTimes, 6 * 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, [settings.prayerCalcMethod, settings.prayerAsrMethod, settings.prayerOffsets, settings.prayerManualMode, settings.prayerManualTimes, settings.prayerDaylightSaving, locationVersion]);

  // "Read now" on a floating adhkar reminder card opened the app: show that page.
  useEffect(() => onReminderCardRoute(route => navigate(route)), []);

  useEffect(() => onNativeRandomDhikr(({ text, at }) => {
    const current = settingsRef.current;
    if (!current.notificationsEnabled || !current.randomAdhkarEnabled ||
        current.randomAdhkarNotificationType === 'system' || !text ||
        Math.abs(Date.now() - at) > 60000) return;
    const slotKey = String(Math.floor(at / 60000));
    if (lastRandomSlotRef.current === slotKey) return;
    lastRandomSlotRef.current = slotKey;
    updateSettings({ _triggerRandomText: text });
  }), [updateSettings]);

  // Find the user's location if it has never been found (it would otherwise
  // stay on the Makkah fallback): at start-up and whenever the network returns.
  // A new location, from here or from the prayer screen, re-plans the adhan
  // and adhkar notifications, which are computed from the stored coordinates.
  useEffect(() => {
    const onLocation = () => {
      setLocationVersion(v => v + 1);
      syncAllLocalNotifications(settingsRef.current).catch(() => {});
    };
    const tryResolve = () => { resolvePrayerLocationIfNeeded().catch(() => {}); };
    window.addEventListener(PRAYER_LOCATION_EVENT, onLocation);
    window.addEventListener('online', tryResolve);
    tryResolve();
    return () => {
      window.removeEventListener(PRAYER_LOCATION_EVENT, onLocation);
      window.removeEventListener('online', tryResolve);
    };
  }, []);

  useEffect(() => {
    const checkAllReminders = () => {
      const localNow = new Date();
      const previousCheckMs = reminderClockRef.current;
      reminderClockRef.current = localNow.getTime();
      // The master switch silences everything, as it does for the native schedule.
      if (!settings.notificationsEnabled || document.visibilityState !== 'visible') return;

      // Always use the real local device time so alarms match user's phone clock precisely
      const currentH = localNow.getHours();
      const currentM = localNow.getMinutes();
      const pY = localNow.getFullYear();
      const pM = localNow.getMonth() + 1;
      const pD = localNow.getDate();
      
      const currentTimeStr = `${currentH.toString().padStart(2, '0')}:${currentM.toString().padStart(2, '0')}`;
      const todayDateStr = `${pY}-${pM.toString().padStart(2, '0')}-${pD.toString().padStart(2, '0')}`;
      const nowDateStr = `${todayDateStr} ${currentTimeStr}`;
      const nowTimeMinutes = currentH * 60 + currentM;

      const normalizeTime = (t?: string): string => {
        if (!t) return '';
        const parts = t.trim().split(':');
        if (parts.length < 2) return t.trim();
        const h = parts[0].padStart(2, '0');
        const m = parts[1].padStart(2, '0');
        return `${h}:${m}`;
      };

      const shouldTriggerNow = (key: string, targetTime: string): boolean => {
        if (!targetTime) return false;
        // Opening the app or finishing a data load during this minute is not
        // a new alarm. Only a live check crossing the exact target may fire.
        if (!crossesScheduledMinute(previousCheckMs, localNow, targetTime)) return false;

        // 2. Strict exact minute match
        const normTarget = normalizeTime(targetTime);
        if (normTarget !== currentTimeStr) return false;

        // 3. Prevent duplicate firing on same day/minute
        const isDailyOneOff = [
          'Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha',
          'morning-adhkar', 'morning-adhkar-followup',
          'evening-adhkar', 'evening-adhkar-followup',
          'sunnah-reminder'
        ].includes(key);

        const lockValue = isDailyOneOff ? todayDateStr : nowDateStr;
        const storageLockKey = `believer_fired_${key}`;

        if (lastNotifiedRef.current[key] === lockValue) return false;
        if (safeLocalStorageGetItem(storageLockKey) === lockValue) {
          lastNotifiedRef.current[key] = lockValue;
          return false;
        }

        lastNotifiedRef.current[key] = lockValue;
        safeLocalStorageSetItem(storageLockKey, lockValue);
        return true;
      };

      // 1. Prayer Notifications
      if (prayerTimes && settings.prayerNotificationsEnabled) {
        Object.entries(prayerTimes).forEach(([key, time]) => {
          if (PRAYER_NAMES[key] && settings.prayerNotificationSettings?.[key]) {
            if (shouldTriggerNow(key, time as string)) {
              triggerNotification(key, time as string);
            }
          }
        });
      }

      // Check Adhkar Completion Status
      const morningItems = adhkarData.find(c => c.category === 'morning')?.items || [];
      const eveningItems = adhkarData.find(c => c.category === 'evening')?.items || [];
      const isMorningFinished = isCategoryFinished('morning', morningItems);
      const isEveningFinished = isCategoryFinished('evening', eveningItems);

      // 2. Morning Adhkar Primary Notification & Followup (Exact Time Only)
      if (settings.morningNotificationsEnabled) {
        const morningTarget = settings.morningAdhkarTime || '06:00';

        if (shouldTriggerNow('morning-adhkar', morningTarget)) {
          triggerMorningNotification();
        } else if (
          settings.morningAdhkarFollowupEnabled && 
          !isCategoryCompleted('morning') && 
          !isMorningFinished && 
          shouldTriggerNow('morning-adhkar-followup', settings.morningAdhkarEndTime || '10:00')
        ) {
          triggerMorningFollowupNotification();
        }
      }

      // 3. Evening Adhkar Primary Notification & Followup (Exact Time Only)
      if (settings.eveningNotificationsEnabled) {
        const eveningTarget = settings.eveningAdhkarTime || '17:30';

        if (shouldTriggerNow('evening-adhkar', eveningTarget)) {
          triggerEveningNotification();
        } else if (
          settings.eveningAdhkarFollowupEnabled && 
          !isCategoryCompleted('evening') && 
          !isEveningFinished && 
          shouldTriggerNow('evening-adhkar-followup', settings.eveningAdhkarEndTime || '22:00')
        ) {
          triggerEveningFollowupNotification();
        }
      }

      // 4. Sunnah Reminder Notification (Exact Time Only)
      if (settings.sunnahReminderEnabled) {
        if (shouldTriggerNow('sunnah-reminder', settings.sunnahReminderTime || '21:30')) {
          triggerSunnahReminderNotification();
        }
      }

      // 7. Custom Reminders Check
      const customReminders = settings.reminders || [];
      const currentDay = localNow.getDay();

      customReminders.forEach(reminder => {
        if (reminder.enabled && reminder.days.includes(currentDay)) {
          const [startH, startM] = reminder.time.split(':').map(Number);
          const startTimeMinutes = startH * 60 + startM;

          if (reminder.interval && reminder.interval > 0) {
            const diff = nowTimeMinutes - startTimeMinutes;
            if (diff >= 0 && diff % reminder.interval === 0) {
              const notificationKey = `custom-${reminder.id}`;
              if (shouldTriggerNow(notificationKey, currentTimeStr)) {
                triggerCustomNotification(reminder);
              }
            }
          } else {
            const notificationKey = `custom-${reminder.id}`;
            if (shouldTriggerNow(notificationKey, reminder.time)) {
              triggerCustomNotification(reminder);
            }
          }
        }
      });

      // 8. Random Athkar System Loop Check
      // On the same clock slots as the native schedule (every N minutes from
      // midnight), not N minutes after the app happened to open, so the banner
      // and the system notification arrive on the same minute.
      if (document.visibilityState === 'visible' && settings.randomAdhkarEnabled && settings.customRandomAdhkar?.length) {
        const intervalMinutes = Math.max(5, settings.randomAdhkarInterval || 30);
        const slotKey = String(Math.floor(localNow.getTime() / 60000));

        if (nowTimeMinutes % intervalMinutes === 0 && lastRandomSlotRef.current !== slotKey &&
            crossesScheduledMinute(previousCheckMs, localNow, currentTimeStr)) {
          // Check Quiet Hours
          if (settings.randomAdhkarQuietHoursEnabled) {
            const inQuiet = isInQuietHours(currentH, currentM, settings.randomAdhkarQuietStart || '23:00', settings.randomAdhkarQuietEnd || '06:30');
            if (inQuiet) {
              lastRandomSlotRef.current = slotKey;
              return; // Silently skip during quiet hours
            }
          }

          const list = settings.customRandomAdhkar;
          const showSlot = () => {
            const current = settingsRef.current;
            if (document.visibilityState !== 'visible' || !current.notificationsEnabled ||
                !current.randomAdhkarEnabled || current.customRandomAdhkar !== list ||
                current.randomAdhkarInterval !== settings.randomAdhkarInterval ||
                current.randomAdhkarNotificationType !== settings.randomAdhkarNotificationType ||
                lastRandomSlotRef.current === slotKey || String(Math.floor(Date.now() / 60000)) !== slotKey) return;
            lastRandomSlotRef.current = slotKey;
            triggerRandomDhikrNotification(dhikrForSlot(list, localNow));
          };
          if (isRandomDhikrNativeAvailable()) {
            // Returning from another app during the slot's minute must not
            // repeat a card Android already showed there. Do not claim the JS
            // slot until this check finishes: a native event can arrive first.
            RandomDhikr.getStatus().then(status => {
              if (String(Math.floor((status.lastShownAt || 0) / 60000)) === slotKey) {
                lastRandomSlotRef.current = slotKey;
                return;
              }
              showSlot();
            }).catch(() => showSlot());
          } else {
            showSlot();
          }
        }
      }
    };

    // Run immediately on change/mount
    checkAllReminders();

    // Check frequently every 2 seconds so no minute is ever missed
    const interval = setInterval(checkAllReminders, 2000);
    return () => clearInterval(interval);
  }, [prayerTimes, settings, isCategoryCompleted, isCategoryFinished, adhkarData]);

  // Handle Manual Trigger Tests from Settings
  useEffect(() => {
    if (settings._triggerPrayer) {
      triggerNotification('Dhuhr', '12:00');
      updateSettings({ _triggerPrayer: undefined });
    }
  }, [settings._triggerPrayer, updateSettings]);

  useEffect(() => {
    if (settings._triggerMorning) {
      triggerMorningNotification();
      updateSettings({ _triggerMorning: undefined });
    }
  }, [settings._triggerMorning, updateSettings]);

  useEffect(() => {
    if (settings._triggerEvening) {
      triggerEveningNotification();
      updateSettings({ _triggerEvening: undefined });
    }
  }, [settings._triggerEvening, updateSettings]);

  useEffect(() => {
    if (settings._triggerSunnahReminder) {
      triggerSunnahReminderNotification();
      updateSettings({ _triggerSunnahReminder: undefined });
    }
  }, [settings._triggerSunnahReminder, updateSettings]);

  useEffect(() => {
    if (settings._triggerReminderTest) {
      triggerCustomNotification(settings._triggerReminderTest);
      updateSettings({ _triggerReminderTest: undefined });
    }
  }, [settings._triggerReminderTest, updateSettings]);

  useEffect(() => {
    if (settings._triggerRandom) {
      triggerRandomDhikrNotification();
      updateSettings({ _triggerRandom: undefined });
    }
  }, [settings._triggerRandom, updateSettings]);

  // Global on-screen notification trigger event listener (for Adhkar page and components)
  useEffect(() => {
    const handleTriggerScreenNotif = (e: any) => {
      const type = e.detail?.type;
      if (type === 'morning') {
        triggerMorningNotification();
      } else if (type === 'evening') {
        triggerEveningNotification();
      } else if (type === 'prayer') {
        triggerNotification(e.detail?.key || 'Dhuhr', e.detail?.time || '12:00');
      }
    };
    window.addEventListener('trigger-screen-notification', handleTriggerScreenNotif);
    return () => window.removeEventListener('trigger-screen-notification', handleTriggerScreenNotif);
  }, []);

  useEffect(() => {
    return () => {
      stopAdhan();
    };
  }, [stopAdhan]);

  const playAudioWithGestureFallback = (id: string, url: string) => {
    try {
      playAdhan(id, url);
    } catch (e) {
      console.error('Failed to initialize audio playback:', e);
    }
  };

  const triggerNotification = (key: string, time: string) => {
    setActiveNotification({ 
      name: `صلاة ${PRAYER_NAMES[key]}`, 
      time, 
      type: 'prayer',
      route: '/quran',
      details: 'اقرأ القرآن وتهيّأ للصلاة'
    });
    
    playAudioWithGestureFallback(`prayer-${key}`, getAudioUrl('prayer'));

    // Web only. On Android the scheduled native notification already covers
    // this moment, and an immediate one opens the exact-alarm settings screen.
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        triggerSafeNotification(`حان الآن موعد صلاة ${PRAYER_NAMES[key]}`, {
          body: `بتوقيت ${time} - أقم صلاتك تنعم بحياتك`,
          icon: '/logo-192.png'
        });
      } catch (e) {}
    }

    setTimeout(() => setActiveNotification(null), 12000);
  };

  const triggerMorningNotification = () => {
    const time = settings.morningAdhkarTime || '06:00';
    adhkarNotificationController.markTriggerFired('morning-session-alert');
    setActiveNotification({ 
      name: 'أذكار الصباح 🌅', 
      time, 
      type: 'morning',
      route: '/adhkar/morning',
      details: 'حصّن يومك بالذكر المبارك'
    });
    
    try {
      playNotificationChimeSound();
      triggerHaptic('success');
      playAdhan('morning', getAudioUrl('morning'));
    } catch (e) {
      console.error('Failed to play morning sound:', e);
    }

    if ("Notification" in window && Notification.permission === "granted") {
      try {
        triggerSafeNotification('حان الآن موعد أذكار الصباح 🌅', {
          body: 'ابدأ يومك بالحصن الحصين والذكر المبارك',
          icon: '/logo-192.png'
        });
      } catch (e) {}
    }

    setTimeout(() => setActiveNotification(null), 12000);
  };

  const triggerMorningFollowupNotification = () => {
    adhkarNotificationController.markTriggerFired('morning-adhkar-followup');
    setActiveNotification({ 
      name: 'تذكير: أذكار الصباح 🌿', 
      time: settings.morningAdhkarEndTime || '10:00', 
      type: 'morning',
      route: '/adhkar/morning',
      details: 'لم تقرأ أذكار الصباح بعد - اضغط للقراءة'
    });
    
    try {
      playNotificationChimeSound();
      triggerHaptic('light');
      playAdhan('morning-followup', getAudioUrl('morning'));
    } catch (e) {
      console.error('Failed to play morning followup sound:', e);
    }

    if ("Notification" in window && Notification.permission === "granted") {
      try {
        triggerSafeNotification('تذكير مبارك 🌿: أذكار الصباح', {
          body: 'لم تقرأ أذكار الصباح بعد. اجعل يومك عامراً بذكر الله!',
          icon: '/logo-192.png'
        });
      } catch (e) {}
    }

    setTimeout(() => setActiveNotification(null), 12000);
  };

  const triggerEveningNotification = () => {
    const time = settings.eveningAdhkarTime || '17:30';
    adhkarNotificationController.markTriggerFired('evening-session-alert');
    setActiveNotification({ 
      name: 'أذكار المساء 🌙', 
      time, 
      type: 'evening',
      route: '/adhkar/evening',
      details: 'احفظ ليلتك بذكر الله'
    });
    
    try {
      playNotificationChimeSound();
      triggerHaptic('success');
      playAdhan('evening', getAudioUrl('evening'));
    } catch (e) {
      console.error('Failed to play evening sound:', e);
    }

    if ("Notification" in window && Notification.permission === "granted") {
      try {
        triggerSafeNotification('حان الآن موعد أذكار المساء 🌙', {
          body: 'ختام يومك بالطاعات والذكر الحكيم',
          icon: '/logo-192.png'
        });
      } catch (e) {}
    }

    setTimeout(() => setActiveNotification(null), 12000);
  };

  const triggerEveningFollowupNotification = () => {
    adhkarNotificationController.markTriggerFired('evening-adhkar-followup');
    setActiveNotification({ 
      name: 'تذكير: أذكار المساء 🌙', 
      time: settings.eveningAdhkarEndTime || '22:00', 
      type: 'evening',
      route: '/adhkar/evening',
      details: 'لم تقرأ أذكار المساء بعد - اضغط للقراءة'
    });
    
    try {
      playNotificationChimeSound();
      triggerHaptic('light');
      playAdhan('evening-followup', getAudioUrl('evening'));
    } catch (e) {
      console.error('Failed to play evening followup sound:', e);
    }

    if ("Notification" in window && Notification.permission === "granted") {
      try {
        triggerSafeNotification('تذكير مبارك 🌙: أذكار المساء', {
          body: 'لم تقرأ أذكار المساء بعد. احفظ ليلتك بالطاعات والذكر!',
          icon: '/logo-192.png'
        });
      } catch (e) {}
    }

    setTimeout(() => setActiveNotification(null), 12000);
  };

  const triggerRandomDhikrNotification = (overrideText?: string) => {
    const list = settings.customRandomAdhkar || [];
    if (!list.length) return;
    // Always the whole formula, even from a list saved with cut-short texts.
    const selectedDhikr = normalizeCompleteDhikrText(overrideText || list[Math.floor(Math.random() * list.length)]);
    if (!selectedDhikr) return;

    // Random dhikr is silent by the client's request: no sound, the card only.

    // Use the silent Android card, never the helper's audible prayer channel.
    const notifType = settings.randomAdhkarNotificationType || 'both';
    if (notifType === 'both' || notifType === 'system') {
      if (isRandomDhikrNativeAvailable()) {
        // Foreground 'both' is rendered below, so there is only one card.
        if (notifType === 'system') {
          RandomDhikr.show({ text: selectedDhikr, style: randomDhikrStyle(settings) })
            .catch(err => console.warn('[RandomDhikr] Preview failed:', err));
        }
      } else if ("Notification" in window && Notification.permission === "granted") {
        triggerSafeNotification('ذكر الله 🌟', {
          body: selectedDhikr,
          icon: '/logo-192.png',
          silent: true
        });
      }
    }

    // In-App Toast / Banner Modal
    if (notifType === 'both' || notifType === 'banner') {
      updateSettings({ _triggerRandomText: selectedDhikr });
    }
  };

  const triggerSunnahReminderNotification = () => {
    const completedSaved = safeLocalStorageGetItem('believer_completed_habits_v2');
    const completedHabits: string[] = completedSaved ? JSON.parse(completedSaved) : [];

    const customSaved = safeLocalStorageGetItem('believer_custom_habits_v2');
    const customHabits: any[] = customSaved ? JSON.parse(customSaved) : [];

    const defaultSunnah = INITIAL_HABITS.filter(h => h.type === 'sunnah');
    const customSunnah = customHabits.filter(h => h.type === 'sunnah');
    const allSunnah = [...defaultSunnah, ...customSunnah];

    const uncompletedSunnah = allSunnah.filter(h => !completedHabits.includes(h.id));

    if (uncompletedSunnah.length > 0) {
      const titles = uncompletedSunnah.slice(0, 3).map(h => h.title).join('، ');
      const count = uncompletedSunnah.length;
      const remainingText = count > 3 ? ` وغيرها (${count - 3} سنن أخرى)` : '';
      const bodyText = `متبقٍ لك اليوم: ${titles}${remainingText}. احرص على إتمامها!`;

      setActiveNotification({
        name: 'سنن ونوافل لم تكتمل اليوم 🌟',
        time: settings.sunnahReminderTime || '21:30',
        type: 'sunnah',
        route: '/insights',
        details: bodyText
      });

      try {
        playAdhan('sunnah-reminder', getAudioUrl('custom'));
      } catch (e) {
        console.error('Failed to play sunnah sound:', e);
      }

      if ("Notification" in window && Notification.permission === "granted") {
        triggerSafeNotification('سنن ونوافل لم تكتمل اليوم 🌟', {
          body: bodyText,
          icon: '/logo-192.png'
        });
      }
    } else {
      setActiveNotification({
        name: 'هنيئاً لك إتمام السنن! 🎉',
        time: settings.sunnahReminderTime || '21:30',
        type: 'sunnah',
        route: '/insights',
        details: 'لقد أتممت جميع السنن والنوافل المجدولة لليوم'
      });

      try {
        playAdhan('sunnah-reminder', getAudioUrl('custom'));
      } catch (e) {
        console.error('Failed to play sunnah sound:', e);
      }

      if ("Notification" in window && Notification.permission === "granted") {
        triggerSafeNotification('هنيئاً لك! 🎉', {
          body: 'لقد أتممت جميع السنن والنوافل المجدولة لليوم. تقبل الله طاعتك وزادك رفعة!',
          icon: '/logo-192.png'
        });
      }
    }

    setTimeout(() => setActiveNotification(null), 12000);
  };

  const triggerCustomNotification = (reminder: Reminder) => {
    setActiveNotification({ 
      name: reminder.label, 
      time: reminder.time, 
      type: reminder.type,
      route: '/adhkar',
      details: 'تذكيرك الشخصي المجدول'
    });
    
    try {
      playAdhan(`custom-${reminder.id}`, getAudioUrl(reminder.type, reminder.soundId));
    } catch (e) {
      console.error('Failed to play custom sound:', e);
    }

    if ("Notification" in window && Notification.permission === "granted") {
      triggerSafeNotification(reminder.label, {
        body: `تذكير: ${reminder.label} - الموعد: ${reminder.time}`,
        icon: '/logo-192.png'
      });
    }

    setTimeout(() => setActiveNotification(null), 12000);
  };

  return (
    <>
    {/*
      Shown once, shortly after the first launch, immediately before the system
      permission dialog. Closing it is what issues the real request — see
      handlePermissionsIntroClose.
    */}
    <PermissionsExplainerModal
      isOpen={showPermissionsIntro}
      onClose={handlePermissionsIntroClose}
    />
    {typeof document !== 'undefined' && createPortal(
      <AnimatePresence>
        {activeNotification && (
          <motion.div
            initial={{ opacity: 0, y: -100, scale: 0.9 }}
            animate={{ opacity: 1, y: 16, scale: 1 }}
            exit={{ opacity: 0, y: -100, scale: 0.9 }}
            className="fixed top-0 left-3 right-3 z-[9999999] max-w-md mx-auto pointer-events-auto"
            style={{ paddingTop: 'max(env(safe-area-inset-top, 0px), 16px)' }}
          >
            <div className={cn(
              "backdrop-blur-2xl rounded-2xl p-4 shadow-2xl flex items-center justify-between gap-3 text-right border-2 transition-all select-none",
              activeNotification.type === 'morning'
                ? "bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 border-amber-100 shadow-[0_20px_60px_rgba(245,158,11,0.55)] text-slate-950"
                : activeNotification.type === 'evening'
                ? "bg-gradient-to-r from-indigo-700 via-purple-700 to-indigo-900 border-indigo-300/80 shadow-[0_20px_60px_rgba(99,102,241,0.55)] text-white"
                : activeNotification.type === 'prayer'
                ? "bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 border-emerald-200/80 shadow-[0_20px_60px_rgba(16,185,129,0.55)] text-white"
                : "bg-gradient-to-r from-teal-600 via-emerald-600 to-teal-700 border-teal-200/80 shadow-2xl text-white"
            )} dir="rtl">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className={cn(
                  "w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg shrink-0",
                  activeNotification.type === 'morning' 
                    ? "bg-white text-amber-600 shadow-amber-900/20" 
                    : "bg-white/20 text-white shadow-black/20"
                )}>
                  {activeNotification.type === 'morning' ? (
                    <Sunrise size={24} className="animate-pulse" />
                  ) : activeNotification.type === 'evening' ? (
                    <Sunset size={24} className="animate-pulse" />
                  ) : (
                    <Bell size={24} className="animate-bounce" />
                  )}
                </div>
                <div className="text-right min-w-0 flex-1">
                  <h4 className={cn(
                    "font-black text-sm tracking-tight leading-tight truncate",
                    activeNotification.type === 'morning' ? "text-slate-950" : "text-white"
                  )}>
                    {activeNotification.name}
                  </h4>
                  {activeNotification.details && (
                    <p className={cn(
                      "text-xs font-bold truncate mt-0.5",
                      activeNotification.type === 'morning' ? "text-slate-900/90" : "text-white/90"
                    )}>
                      {activeNotification.details}
                    </p>
                  )}
                  <p className={cn(
                    "text-[10px] font-black inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full font-mono",
                    activeNotification.type === 'morning' ? "bg-slate-950/15 text-slate-950" : "bg-black/20 text-white"
                  )} dir="ltr">
                    <Clock size={11} />
                    <span>{activeNotification.time}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => {
                    const audioUrl = getAudioUrl(activeNotification.type || 'prayer');
                    playAudioWithGestureFallback(`replay-${activeNotification.type || 'prayer'}`, audioUrl);
                  }}
                  className="p-2 rounded-xl bg-white/20 hover:bg-white/30 text-white font-black text-xs flex items-center justify-center transition-all active:scale-90 cursor-pointer"
                  title="استماع/إعادة تشغيل الصوت"
                >
                  <Bell size={16} />
                </button>
                {activeNotification.route && (
                  <button
                    onClick={() => {
                      stopAdhan();
                      const route = activeNotification.route!;
                      setActiveNotification(null);
                      navigate(route);
                    }}
                    className={cn(
                      "font-black text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 shadow-lg active:scale-95 transition-all cursor-pointer",
                      activeNotification.type === 'morning'
                        ? "bg-slate-950 hover:bg-slate-900 text-white shadow-slate-950/30"
                        : "bg-white hover:bg-white/90 text-slate-950 shadow-white/20"
                    )}
                  >
                    <span>اقرأ الآن</span>
                    <ArrowRight size={14} className="rotate-180" />
                  </button>
                )}
                <button 
                  onClick={() => {
                    stopAdhan();
                    setActiveNotification(null);
                  }}
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer",
                    activeNotification.type === 'morning'
                      ? "bg-slate-950/10 hover:bg-slate-950/20 text-slate-950"
                      : "bg-white/10 hover:bg-white/20 text-white/80 hover:text-white"
                  )}
                  title="إغلاق التنبيه"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>,
      document.body
    )}
    </>
  );
};

