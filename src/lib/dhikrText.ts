/**
 * Random dhikr text helpers, kept free of dependencies so the settings
 * migration on the start-up path (services/randomDhikrCatalog.ts) can use them.
 * Re-exported from lib/utils.ts.
 */

/** Letters only: no tashkeel, punctuation or hamza/alef variants, single spaces. */
function plainArabic(text: string): string {
  return text
    // Tashkeel, tatweel and Quranic annotation marks.
    .replace(/[ؐ-ًؚ-ٰٟـۖ-ۭ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[،؛؟,.;:!?«»"'()\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface CompletionRule {
  /** The text starts with this: it is (part of) this formula. */
  anchor: string;
  /** The complete formula. */
  full: string;
  /**
   * Text that a complete copy contains. Without it, a text is incomplete when
   * it is a strict prefix of `full`.
   */
  complete?: string;
}

/**
 * Formulas seen cut short: by the old AI Studio presets, by the first random
 * dhikr catalog (v2), or typed partially by users.
 */
const COMPLETION_RULES: CompletionRule[] = [
  { anchor: 'حسبي الله لا إله إلا هو', full: 'حسبي الله لا إله إلا هو عليه توكلت وهو رب العرش العظيم' },
  { anchor: 'لا إله إلا أنت سبحانك', full: 'لا إله إلا أنت سبحانك إني كنت من الظالمين' },
  { anchor: 'لا حول ولا قوة', full: 'لا حول ولا قوة إلا بالله العلي العظيم' },
  { anchor: 'اللهم صل وسلم وبارك على نبينا', full: 'اللهم صلِّ وسلم وبارك على نبينا محمد' },
  { anchor: 'اللهم صل وسلم على نبينا', full: 'اللهم صلِّ وسلم على نبينا محمد' },
  { anchor: 'اللهم صل على محمد وعلى آل محمد كما صليت', full: 'اللهم صلِّ على محمد وعلى آل محمد كما صليت على إبراهيم وعلى آل إبراهيم إنك حميد مجيد' },
  { anchor: 'أستغفر الله العظيم الذي', full: 'أستغفر الله العظيم الذي لا إله إلا هو الحي القيوم وأتوب إليه' },
  { anchor: 'أستغفر الله العظيم', full: 'أستغفر الله العظيم وأتوب إليه' },
  { anchor: 'أستغفر الله وأتوب', full: 'أستغفر الله وأتوب إليه' },
  { anchor: 'اللهم أنت ربي لا إله إلا أنت', full: 'اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت، أعوذ بك من شر ما صنعت، أبوء لك بنعمتك عليّ، وأبوء بذنبي، فاغفر لي فإنه لا يغفر الذنوب إلا أنت' },
  { anchor: 'يا حي يا قيوم برحمتك أستغيث', full: 'يا حي يا قيوم برحمتك أستغيث، أصلح لي شأني كله، ولا تكلني إلى نفسي طرفة عين' },
  { anchor: 'اللهم إني أعوذ بك من الهم والحزن', full: 'اللهم إني أعوذ بك من الهم والحزن، والعجز والكسل، والبخل والجبن، وضلع الدين، وغلبة الرجال' },
  { anchor: 'اللهم إني أعوذ بك من زوال نعمتك', full: 'اللهم إني أعوذ بك من زوال نعمتك، وتحول عافيتك، وفجاءة نقمتك، وجميع سخطك' },
  { anchor: 'اللهم آت نفسي تقواها', full: 'اللهم آت نفسي تقواها، وزكها أنت خير من زكاها، أنت وليها ومولاها' },
  { anchor: 'اللهم إني أعوذ بك من جهد البلاء', full: 'اللهم إني أعوذ بك من جهد البلاء، ودرك الشقاء، وسوء القضاء، وشماتة الأعداء' },
  {
    anchor: 'اللهم إني أسألك من الخير كله',
    full: 'اللهم إني أسألك من الخير كله عاجله وآجله، ما علمت منه وما لم أعلم، وأعوذ بك من الشر كله عاجله وآجله، ما علمت منه وما لم أعلم',
    complete: 'وأعوذ بك من الشر كله عاجله وآجله ما علمت منه وما لم أعلم',
  },
  { anchor: 'اللهم اجعل القرآن ربيع قلبي', full: 'اللهم اجعل القرآن ربيع قلبي، ونور صدري، وجلاء حزني، وذهاب همي' },
  { anchor: 'ربنا لا تزغ قلوبنا', full: 'ربنا لا تزغ قلوبنا بعد إذ هديتنا وهب لنا من لدنك رحمة إنك أنت الوهاب' },
  { anchor: 'ربنا اغفر لنا ذنوبنا وإسرافنا', full: 'ربنا اغفر لنا ذنوبنا وإسرافنا في أمرنا وثبت أقدامنا وانصرنا على القوم الكافرين' },
].map(rule => ({ ...rule, anchor: plainArabic(rule.anchor), complete: rule.complete && plainArabic(rule.complete) }));

const PLAIN_FULL = new Map(COMPLETION_RULES.map(rule => [rule, plainArabic(rule.full)]));

/**
 * Returns the dhikr complete: a known formula that was cut short (whatever its
 * tashkeel or punctuation) comes back whole; anything else is returned trimmed.
 */
export function normalizeCompleteDhikrText(rawText: string): string {
  if (!rawText || typeof rawText !== 'string') return '';
  const text = rawText.replace(/\s+/g, ' ').trim();
  const plain = plainArabic(text);
  if (!plain) return text;
  for (const rule of COMPLETION_RULES) {
    if (!plain.startsWith(rule.anchor)) continue;
    const full = PLAIN_FULL.get(rule)!;
    if (plain === full) return text;
    const cutShort = rule.complete ? !plain.includes(rule.complete) : full.startsWith(plain);
    if (cutShort) return rule.full;
  }
  return text;
}

/** Completes every text in a list, dropping blanks and duplicates. */
export function completeDhikrList(list: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of list) {
    const text = normalizeCompleteDhikrText(item);
    const key = plainArabic(text);
    if (!text || seen.has(key)) continue;
    seen.add(key);
    result.push(text);
  }
  return result;
}

export const RANDOM_DHIKR_MIN_VISIBLE_MS = 11_000;
export const RANDOM_DHIKR_MAX_VISIBLE_MS = 24_000;

/**
 * How long the random dhikr card stays up: 0.2 s per character, between 11 s
 * and 24 s. RandomDhikrPopup.visibleMs (Android) uses the same rule.
 */
export function randomDhikrDisplayMs(text: string): number {
  return Math.max(RANDOM_DHIKR_MIN_VISIBLE_MS, Math.min(RANDOM_DHIKR_MAX_VISIBLE_MS, (text || '').length * 200));
}
