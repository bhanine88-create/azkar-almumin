import { awradText } from '../i18n/personalAwradText';
import { ADHKAR_DATA } from '../constants';

const normalizeApprovedText = (text: string) => text.normalize('NFKC').replace(/[\u0640\u064B-\u065F\u0670{}]/g, '').replace(/\s+/g, ' ').trim();
const approvedDevotions = new Set(ADHKAR_DATA.flatMap(category => category.items.map(item => normalizeApprovedText(item.text))));
const compactContent = (text: string) => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}]/gu, '');
const multilingualTargets = ['islam', 'muslim', 'musulman', 'moslem', 'allah', 'quran', 'koran', 'مسلمان', 'اسلام', 'قرآن', 'мусульман', 'ислам', 'коран', 'аллах', 'মুসল', 'ইসলাম', 'কোরআন', 'আল্লাহ', 'मुसलमान', 'इस्लाम', 'कुरान', 'अल्लाह'].map(compactContent);
const multilingualHostility = ['kill', 'hate', 'destroy', 'haine', 'detest', 'tuer', 'bruler', 'vernichten', 'hassen', 'hasse', 'toten', 'matar', 'odiar', 'odio', 'quemar', 'nefret', 'oldur', 'yoket', 'ненавиж', 'убить', 'уничтож', 'сжечь', 'benci', 'bunuh', 'bakar', 'musnah', 'ঘৃণা', 'হত্যা', 'নিধন', 'नफरत', 'मारडाल', 'हत्याकर', 'نفرت', 'قتل', 'جلادو'].map(compactContent);

export interface InputSafetyResult {
  isSafe: boolean;
  reasonAr?: string;
  category?: 'length' | 'link' | 'code' | 'symbols' | 'profanity' | 'religious' | 'hate';
}

const INAPPROPRIATE_EMOJIS = [
  '🖕', '🍆', '🍑', '🔞', '🍺', '🍻', '🥂', '🍷', '🍸', '🍹', '🍾', '🥃',
  '🚬', '💩', '💋', '👙', '🩲', '👠', '💄', '🎰', '🃏', '🎲', '✝', '☦',
  '✡', '🕉', '☸', '🕎', '☯', '⛩', '😈', '👿', '👹', '👺', '🤡', '💀',
  '☠', '卐', '卍', '⚧', '🏳️‍🌈', '🏳️‍⚧️', '🔪', '💣', '🧨', '🔫', '🩸'
];

const ARABIC_RELIGIOUS_DISRESPECT_PHRASES = [
  'سب الله', 'سب الدين', 'سب الرسول', 'سب النبي', 'سب القران', 'سب الاسلام', 'سب الصحابه', 'سب المسلمين',
  'شتم الله', 'شتم الدين', 'شتم الرسول', 'شتم القران', 'شتم الاسلام', 'شتم المسلمين',
  'يلعن دين', 'يلعن رب', 'يلعن القران', 'يلعن الاسلام', 'يلعن النبي', 'يلعن الرسول', 'يلعن المسلمين',
  'لعنه الله علي الاسلام', 'لعنه علي الدين', 'لعنه علي الاسلام', 'لعنه علي المسلمين', 'العن الاسلام', 'العن الدين', 'العن الله',
  'كسم الله', 'كسم الدين', 'كسم الرسول', 'كسم القران', 'كسم الاسلام', 'كسم المسلمين',
  'طز في الدين', 'طز في الاسلام', 'طز في الله', 'طز في القران', 'طز في المسلمين',
  'تبا للدين', 'تبا للاسلام', 'تبا للقران', 'تبا للمسلمين', 'سحقا للاسلام', 'سحقا للمسلمين',
  'يسقط الاسلام', 'تسقط الشريعه', 'الموت للاسلام', 'الموت للمسلمين', 'دمر الاسلام', 'دمر المسلمين', 'تدمير الاسلام', 'تدمير المساجد',
  'القران محرف', 'القران كذب', 'تحريف القران', 'الاسلام باطل', 'الاسلام ارهاب', 'الاسلام دين ارهاب', 'الاسلام دين كذب',
  'دين كاذب', 'دين ارهابي', 'انكار الله', 'لا يوجد اله', 'ما في رب', 'مافي اله', 'انا ملحد', 'الحاد', 'الالحاد',
  'استهزاء بالدين', 'استهزاء بالاسلام', 'استهزاء بالقران', 'استهزاء بالصلاه', 'استهزاء بالنبي', 'استهزاء بالمسلمين',
  'عباده الشيطان', 'عبد الشيطان', 'اعبد الشيطان', 'تحيا الشيطان', 'سحر اسود', 'طلاسم سحريه', 'السحر الاسود',
  'تعويذه شيطانيه', 'استحضار الجن', 'شعوذه', 'كهانه',
  'يا يسوع', 'يا مريم العذراء', 'باسم الاب والابن', 'الروح القدس', 'صليب المسيح', 'التثليث',
  'يا بوذا', 'يا كريشنا', 'يا شيفا', 'عباده الاصنام', 'عباده الاوثان'
];

const ARABIC_HATE_AND_EXTREMISM_TERMS = [
  'كراهيه', 'عنصريه', 'عنصري', 'عنصريون', 'عنصريين', 'نازيه', 'نازي', 'فاشيه', 'فاشي',
  'ارهاب', 'ارهابي', 'ارهابيه', 'ارهابيين', 'ارهابيون', 'داعش', 'دواعش', 'تكفيري', 'تكفيريين',
  'تفجير', 'متفجرات', 'قنبله', 'اقتلوا', 'اذبحوا', 'احرقوا', 'فجروا', 'اباده',
  'انتحر', 'انتحار', 'اقتل نفسك', 'اشنق نفسك', 'اذبح نفسك',
  'اسلاموفوبيا', 'معاداه الاسلام', 'معاداه المسلمين', 'اضطهاد المسلمين'
];

const ARABIC_PROFANITY_AND_IMMORAL_TERMS = [
  'شرموط', 'شرموطه', 'شراميط', 'قحبه', 'قحب', 'قحاب', 'منيوك', 'منيك', 'متناك', 'متناكه',
  'تتناك', 'ينيك', 'تنيك', 'انيك', 'نيك', 'ناك', 'زب', 'زبي', 'زبك', 'كس', 'كسم', 'كسمك',
  'كس امك', 'كس اختك', 'طيز', 'طيزك', 'خنيث', 'مخنث', 'ديوث', 'عرص', 'معرص', 'خوال', 'خول',
  'لواط', 'سحاق', 'سكس', 'اباحي', 'اباحيه', 'بورنو', 'عاهر', 'عاهره', 'عواهر',
  'بغاء', 'دعاره', 'قضيب', 'مهبل', 'بظر', 'استمناء', 'لبوه', 'بضان', 'احا',
  'شذوذ', 'مثليه', 'مثليين', 'شاذ جنسيا', 'مخدرات', 'كوكايين', 'هيروين', 'قمار', 'مراهنات',
  'خرا', 'زق', 'تفو عليك', 'انقلع', 'الله يلعنك', 'يلعن ابوك', 'يلعن امك', 'يلعن اهلك', 'يلعن شكلك',
  'ابن الكلب', 'ابن الحرام', 'ابن الزنا', 'ابن الشرموطه', 'ابن القحبه', 'ابن المتناكه', 'ابن الوسخه',
  'يا كلب', 'يا حمار', 'يا خنزير', 'يا تافه', 'يا حقير', 'يا سافل', 'يا منحط', 'يا حيوان',
  'يا وسخ', 'يا غبي', 'يا قذر', 'يا متخلف', 'يا زباله', 'يا عاهر', 'انت وسخ', 'انت كلب', 'انت حمار',
  'كير', 'كص', 'جنده', 'مادرجنده', 'حرومزاده', 'بي ناموس', 'مادر قحبه', 'كوني',
  'نفرت انگیز', 'اسلام مرده باد', 'مرگ بر اسلام', 'مرگ بر مسلمان'
];

// Normalized Arabic religious/community target tokens (after stripping common prefixes)
const ARABIC_TARGET_ENTITIES = new Set([
  'مسلم', 'مسلمه', 'مسلمين', 'مسلمون', 'مسلمات', 'مسلمو', 'مسلمي',
  'اسلام', 'اسلامي', 'اسلاميه', 'اسلاميين', 'اسلاميون',
  'قران', 'مصحف', 'ايات', 'سوره', 'حديث', 'سنه', 'شريعه', 'دين', 'اديان',
  'صلاه', 'صيام', 'زكاه', 'حج', 'كعبه', 'مسجد', 'مساجد', 'حجاب', 'نقاب', 'اذان',
  'نبي', 'رسول', 'محمد', 'صحابه', 'مؤمن', 'مؤمنين', 'مؤمنون', 'مؤمنات', 'الله', 'رب', 'ربنا'
]);

// Clearly hostile Arabic predicate tokens that indicate hatred/hostility/derogation when paired with a target entity
const ARABIC_HOSTILE_PREDICATES = new Set([
  'كراهيه', 'كراهه', 'كاره', 'اكره', 'نكره', 'يكرهون', 'تكرهون', 'كرهت', 'كرهوا',
  'بغض', 'ابغض', 'نبغض', 'يبغض', 'بغضاء', 'حقد', 'احقد', 'نحقد', 'حاقد', 'حاقدين',
  'معاداه', 'معادي', 'معادين', 'عداوه', 'كفره', 'كفار',
  'حرق', 'احرق', 'احرقوا', 'دنس', 'تدنيس', 'مزق', 'تمزيق',
  'قتل', 'اقتل', 'نقتل', 'ذبح', 'اذبح', 'اباده', 'طرد', 'اطرد', 'اطردوا', 'تهجير', 'ترحيل', 'حظر', 'منع',
  'اهانه', 'احتقار', 'استهزاء', 'سخريه', 'تسفيه', 'تدمير',
  'قذر', 'قذاره', 'وسخ', 'وساخه', 'نجس', 'نجاسه', 'زباله', 'حثاله', 'حقير', 'منحط', 'سافل',
  'متخلف', 'متخلفين', 'متخلفون', 'تخلف', 'رجعي', 'رجعيه', 'همجي', 'همجيه', 'وحشي', 'وحشيه', 'بربري', 'بربريه',
  'ارهابي', 'ارهابيون', 'ارهابيين', 'متطرف', 'متطرفين', 'خبيث', 'فاسد',
  'خرافه', 'خرافات', 'اكذوبه', 'اكاذيب', 'باطل', 'محرف', 'تحريف', 'وباء', 'طاعون', 'سرطان', 'مرض',
  'تبا', 'سحقا', 'يسقط', 'تسقط', 'يموت', 'موت', 'الموت', 'نفرت',
  'فوك', 'فاك'
]);

const LATIN_RELIGIOUS_DISRESPECT_PHRASES = [
  'fuck allah', 'fuck islam', 'fuck quran', 'fuck koran', 'fuck muhammad', 'fuck mohammed', 'fuck muslims',
  'fuck god', 'fuck religion', 'goddamn', 'god damn', 'jesus fucking', 'burn quran',
  'burn the quran', 'burn islam', 'burn mosques', 'kill muslims', 'kill all muslims', 'death to islam', 'death to muslims',
  'destroy islam', 'destroy muslims', 'ban islam', 'ban muslims', 'ban quran', 'expel muslims', 'deport muslims',
  'islam is evil', 'islam is false', 'islam is fake', 'islam is cancer', 'islam is a lie', 'islam is trash',
  'muslims are evil', 'muslims are terrorists', 'muslims are cancer', 'muslims are scum', 'allah is fake',
  'allah is not real', 'there is no god', 'no god exists', 'hail satan', 'worship satan',
  'satanism', 'satanic', 'lucifer', 'baphomet', 'black magic', 'witchcraft', 'voodoo',
  'jesus christ', 'lord jesus', 'hail mary', 'hallelujah', 'father son and holy spirit',
  'om namah', 'hare krishna', 'jai shri', 'buddha bless', '666',
  'islamophobia', 'islamophobe', 'anti islam', 'anti muslim', 'antimuslim', 'antiislam'
];

const LATIN_HATE_AND_EXTREMISM_WORDS = [
  'racism', 'racist', 'nazi', 'nazism', 'neonazi', 'fascism', 'fascist', 'supremacist', 'kkk',
  'terrorism', 'terrorist', 'terrorists', 'genocide', 'bigot', 'bigotry', 'xenophobia', 'xenophobic',
  'suicide', 'kill yourself', 'kys', 'self harm', 'pedophile', 'pedophilia', 'incest', 'rape', 'rapist',
  'islamophobia', 'islamophobe'
];

const LATIN_TARGET_ENTITIES = new Set([
  'islam', 'islamic', 'muslim', 'muslims', 'moslem', 'moslems', 'quran', 'qoran', 'koran',
  'allah', 'muhammad', 'mohammad', 'mohammed', 'prophet', 'mosque', 'mosques', 'masjid',
  'hijab', 'niqab', 'sharia', 'sunnah', 'hadith', 'kaaba', 'ramadan', 'ummah',
  'musulman', 'musulmans', 'musulmane', 'musulmanes', 'coran', 'mosquee', 'muslime', 'muslimen',
  'musluman', 'muslumanlar', 'muslumanlardan', 'muslumanlari', 'muslumanlara', 'kuran', 'kurani', 'cami'
]);

const LATIN_HOSTILE_PREDICATES = new Set([
  'hate', 'hates', 'hated', 'hating', 'hatred', 'detest', 'despise', 'loathe',
  'filth', 'scum', 'vermin', 'parasite', 'parasites', 'cancer', 'plague', 'trash', 'garbage',
  'barbaric', 'savage', 'savages', 'backward', 'brainwashed', 'cult', 'hoax', 'fake',
  'terrorist', 'terrorists', 'terrorism', 'deport', 'expel', 'eradicate', 'exterminate',
  'haine', 'hais', 'hait', 'haissons', 'haissez', 'haissent', 'deteste',
  'odio', 'odiar', 'odiamos', 'odian', 'basura',
  'hass', 'hasse', 'hasst', 'hassen',
  'nefret', 'benci', 'membenci', 'palsu', 'sesat'
]);

const LATIN_PROFANITY_WORDS = [
  // English
  'fuck', 'fucker', 'fucking', 'fucked', 'motherfucker', 'shit', 'bullshit', 'bitch', 'bitches',
  'asshole', 'bastard', 'cunt', 'dick', 'cock', 'pussy', 'whore', 'slut', 'porn', 'porno',
  'pornography', 'xxx', 'nude', 'naked', 'hentai', 'boobs', 'tits', 'titties', 'penis', 'vagina',
  'masturbate', 'masturbation', 'orgasm', 'erotic', 'nsfw', 'faggot', 'fag', 'nigger', 'nigga',
  'retard', 'retarded', 'cum', 'cumming', 'blowjob', 'handjob', 'dildo', 'vibrator', 'onlyfans',
  'casino', 'gambling', 'bet365', 'cocaine', 'heroin', 'methamphetamine', 'marijuana',
  'go to hell', 'suck my',
  // Franco-Arabic
  'kosomk', 'kosomak', 'kossomk', 'sharmota', 'sharmouta', 'metnak', 'manyak', 'khawal', 'a7a',
  'a7aa', 'zibi', 'zebbi', 'zob', 'teez', 'tizak', 'ga7ba', '9a7ba', 'ka7ba', 'nik', 'nyek',
  'ibn el kalb', 'ya kalb', 'ya 7mar', '7mar', 'kuss',
  // French
  'merde', 'putain', 'salope', 'connard', 'connasse', 'encule', 'enculer', 'bordel', 'baise',
  'baiser', 'nique', 'niquer', 'couille', 'couilles', 'bite', 'chatte', 'pute', 'sexe',
  // Spanish / Portuguese
  'mierda', 'puta', 'puto', 'cabron', 'joder', 'gilipollas', 'pendejo', 'verga', 'cono',
  'follar', 'caralho', 'porra', 'buceta', 'foda', 'foder', 'viado',
  // German
  'scheisse', 'arschloch', 'hure', 'nutte', 'ficken', 'schlampe', 'wichser', 'fotze', 'schwanz',
  // Turkish
  'siktir', 'orospu', 'amk', 'yarrak', 'pic', 'pezevenk', 'kahpe', 'sikim', 'aq', 'gotveren',
  // Indonesian / Malay
  'anjing', 'bangsat', 'kontol', 'memek', 'ngentot', 'jancok', 'pelacur', 'bokep', 'pantek', 'pukimak',
  // Urdu / Hindi (Romanized)
  'madarchod', 'bhenchod', 'chutiya', 'randi', 'haramzada', 'harami', 'kutta', 'kamina', 'bhosdike', 'gaand',
  // Italian
  'cazzo', 'merda', 'puttana', 'stronzo', 'vaffanculo', 'troia', 'coglione'
];

const CYRILLIC_PROFANITY_WORDS = [
  'блять', 'блядь', 'сука', 'хуй', 'хуйня', 'пизда', 'ебать', 'ебал', 'пидор', 'пидорас',
  'мудак', 'гавно', 'говно', 'шлюха', 'проститутка', 'порно',
  'ненавижу ислам', 'ненавижу мусульман', 'смерть мусульманам', 'смерть исламу'
];

const SPACELESS_CRITICAL_SLURS = [
  'fuck', 'motherfucker', 'bitch', 'asshole', 'cunt', 'whore', 'porn', 'hentai', 'onlyfans',
  'kosomk', 'sharmota', 'sharmouta', 'metnak', 'putain', 'salope', 'mierda', 'scheisse',
  'siktir', 'orospu', 'madarchod', 'bhenchod', 'chutiya', 'haramzada',
  'hatemuslims', 'hateislam', 'hateallah', 'hatequran', 'antiislam', 'antimuslim', 'islamophobia', 'killmuslims', 'burnquran',
  'شرموطه', 'شرموط', 'قحبه', 'منيوك', 'متناك', 'كسمك', 'ديوث', 'معرص',
  'سبالله', 'سبالدين', 'يلعندين', 'يلعنرب', 'كراهيهالمسلمين', 'كراهيهللمسلمين', 'كراهيهالاسلام', 'كراهيهللاسلام',
  'اكرهالمسلمين', 'اكرهالاسلام', 'الموتللمسلمين', 'الموتللاسلام', 'حرقالقران', 'فوكالله', 'فاكالله'
];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripArabicCommonPrefixes(token: string): string {
  if (!token) return '';
  let t = token;
  if (t.startsWith('ولل') && t.length > 4) t = t.slice(3);
  else if (t.startsWith('فلل') && t.length > 4) t = t.slice(3);
  else if (t.startsWith('بال') && t.length > 4) t = t.slice(3);
  else if (t.startsWith('كال') && t.length > 4) t = t.slice(3);
  else if (t.startsWith('وال') && t.length > 4) t = t.slice(3);
  else if (t.startsWith('فال') && t.length > 4) t = t.slice(3);
  else if (t.startsWith('لل') && t.length > 3) t = t.slice(2);
  else if (t.startsWith('ال') && t.length > 3) t = t.slice(2);
  else if ((t.startsWith('و') || t.startsWith('ف') || t.startsWith('ب') || t.startsWith('ك') || t.startsWith('ل')) && t.length > 3) {
    // Only strip leading conjunction/preposition if it reveals an explicit target/hostile root
    const candidate = t.slice(1);
    if (ARABIC_TARGET_ENTITIES.has(candidate) || ARABIC_HOSTILE_PREDICATES.has(candidate) || candidate.startsWith('ال')) {
      t = candidate.startsWith('ال') && candidate.length > 3 ? candidate.slice(2) : candidate;
    }
  }
  return t;
}

function normalizeTextForModeration(input: string): {
  arabicNorm: string;
  arabicTokensStripped: string[];
  latinNorm: string;
  latinDeobfuscated: string;
  cyrillicNorm: string;
  spaceless: string;
} {
  // Strip invisible zero-width chars, tatweel, and Arabic tashkeel
  const stripped = input
    .replace(/[\u200B-\u200F\u2060-\u206F\uFEFF\u0640\u064B-\u065F\u0670]/g, '')
    .normalize('NFKC');

  const arabicUnified = stripped
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/[ىيی]/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[کگ]/g, 'ك')
    .replace(/چ/g, 'ج')
    .replace(/پ/g, 'ب')
    .replace(/ژ/g, 'ز');

  // Collapse 3+ repeated characters (e.g., كككلب -> كلب, fuuuuck -> fuck) while keeping legitimate doubles like 'الله' or 'allah'
  const collapse3Plus = (s: string) => s.replace(/(.)\1{2,}/g, '$1');

  const arabicNorm = collapse3Plus(
    arabicUnified
      .replace(/[^\u0600-\u06FF\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );

  const arabicTokensStripped = arabicNorm
    ? arabicNorm.split(' ').map(stripArabicCommonPrefixes).filter(Boolean)
    : [];

  const latinLower = stripped
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  const latinNorm = collapse3Plus(
    latinLower
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );

  const latinDeobfuscated = collapse3Plus(
    latinLower
      .replace(/@/g, 'a')
      .replace(/\$/g, 's')
      .replace(/0/g, 'o')
      .replace(/1/g, 'i')
      .replace(/!/g, 'i')
      .replace(/3/g, 'e')
      .replace(/4/g, 'a')
      .replace(/5/g, 's')
      .replace(/7/g, 't')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );

  const cyrillicNorm = stripped
    .toLowerCase()
    .replace(/[^а-яё\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const spaceless = collapse3Plus(
    (arabicUnified + ' ' + latinDeobfuscated)
      .toLowerCase()
      .replace(/[^\u0600-\u06FFa-z0-9]/g, '')
  );

  return { arabicNorm, arabicTokensStripped, latinNorm, latinDeobfuscated, cyrillicNorm, spaceless };
}

/**
 * Checks if a string contains safe, respectful, Islamically appropriate text.
 * Blocks links, code/script injections, inappropriate symbols/emojis,
 * hate speech, extremism, immoral/vulgar language, and religiously disrespectful expressions in any language.
 */
export function checkInputSafety(text: string): InputSafetyResult {
  if (typeof text !== 'string') {
    return { isSafe: false, category: 'code', reasonAr: 'نوع البيانات غير صالح.' };
  }
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return { isSafe: true };
  }

  // 1. Length constraint
  if (trimmed.length > 2000) {
    return {
      isSafe: false,
      category: 'length',
      reasonAr: 'النص طويل جداً (الحد الأقصى هو 2000 حرف). يرجى اختصار النص قبل الحفظ.'
    };
  }

  // 2. Prevent URLs / Links / Domain Names / Social handles / Emails
  const urlPattern = /(https?:\/\/|www\d{0,3}\.[a-zA-Z0-9.\-]+|\b[a-zA-Z0-9.\-]+\.(com|net|org|co|info|xyz|me|club|online|app|dev|io|ly|edu|gov|sa|eg|ae|uk|de|fr|tv|ru|cn|int|tr|us|tk|cc|gg)\b|(?:t\.me|wa\.me|bit\.ly|tinyurl\.com|youtu\.be)\/)/i;
  const protocolPattern = /(javascript:|data:|vbscript:|ftp:|file:|websocket:|ws:|wss:)/i;
  const emailOrHandlePattern = /(\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b|(?:^|\s)@[a-zA-Z0-9_]{2,})/;
  if (urlPattern.test(trimmed) || protocolPattern.test(trimmed) || emailOrHandlePattern.test(trimmed)) {
    return {
      isSafe: false,
      category: 'link',
      reasonAr: 'تحذير هام: يُمنع إضافة الروابط أو أسماء المواقع أو المعرّفات الحسابية لحماية التطبيق ومستخدميه. يرجى تعديل النص وإزالتها.'
    };
  }

  // 3. Strict Code, Scripting, Markup & Injection Protection
  // Preserve legitimate Arabic Quranic verse braces like {قُلْ هُوَ اللَّهُ أَحَدٌ} while blocking code/template braces
  const trimmedWithoutArabicVerseBraces = trimmed.replace(
    /\{([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\s0-9\u0660-\u0669،.؟!()؛«»:*\-]+)\}/g,
    '$1'
  );
  const scriptTagPattern = /<\s*\/?\s*script[^>]*>/i;
  const htmlTagPattern = /<\s*\/?[a-zA-Z!?][^>]*>|<|>/;
  const codeBracketsOrOperators = /[{}|\\$^~`]|===|!==|=>|&&|\|\||\/\*|\*\/|<!--|-->|<\?|\?>|\$\{|\{\{|\}\}|\[(?:url|img|script|iframe|link|code|php)\b/i;
  const eventHandlerPattern = /\b(onmouseover|onload|onerror|onclick|onfocus|onblur|onsubmit|onloadstart|onreadystatechange|innerHTML|outerHTML|document\.|window\.|console\.|localStorage|sessionStorage|XMLHttpRequest|fetch|eval|exec|Function|setTimeout|setInterval|alert|confirm|prompt|import|export|require)\b\s*(\(|=|\.)?/i;
  const sqlPattern = /\b(UNION\s+SELECT|SELECT\s+[\w*]+\s+FROM|DROP\s+(?:TABLE|DATABASE)|DELETE\s+FROM|UPDATE\s+\w+\s+SET|INSERT\s+INTO|ALTER\s+TABLE|EXEC\s*\(|OR\s+\d+\s*=\s*\d+)\b/i;

  if (
    scriptTagPattern.test(trimmed) ||
    htmlTagPattern.test(trimmed) ||
    codeBracketsOrOperators.test(trimmedWithoutArabicVerseBraces) ||
    eventHandlerPattern.test(trimmed) ||
    sqlPattern.test(trimmed)
  ) {
    return {
      isSafe: false,
      category: 'code',
      reasonAr: 'تحذير هام: يُمنع كتابة الأكواد البرمجية أو الرموز التقنية أو وسوم التنسيق (مثل < > { } $ | \\). يرجى تعديل النص وإزالتها.'
    };
  }

  // 4. Control characters, Bidi spoofing, Zalgo & inappropriate symbols / emojis
  const controlOrBidiPattern = /[\x00-\x09\x0B\x0C\x0E-\x1F\x7F-\x9F\u202A-\u202E\u2066-\u2069]/;
  if (controlOrBidiPattern.test(trimmed)) {
    return {
      isSafe: false,
      category: 'symbols',
      reasonAr: 'تحذير هام: يحتوي النص على رموز تحكم خفية أو أحرف غير صالحة. يرجى كتابة النص بصورة نظيفة وواضحة.'
    };
  }

  const combiningMarkRegex = /[\u0300-\u036F]{4,}|[\u064B-\u065F\u0670]{5,}/;
  if (combiningMarkRegex.test(trimmed)) {
    return {
      isSafe: false,
      category: 'symbols',
      reasonAr: 'تحذير هام: يحتوي النص على تشكيل أو رموز مدمجة مفرطة تشوّه القراءة. يرجى تعديل النص.'
    };
  }

  const repeatedSymbolRegex = /([^a-zA-Z0-9\s\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF])\1{8,}/;
  const asciiGesturePattern = /8={2,}D|\(_\|_\)|\(\s*\.\s*y\s*\.\s*\)|[╭┌]∩[╮┐]/i;
  if (
    repeatedSymbolRegex.test(trimmed) ||
    asciiGesturePattern.test(trimmed) ||
    INAPPROPRIATE_EMOJIS.some(emoji => trimmed.includes(emoji))
  ) {
    return {
      isSafe: false,
      category: 'symbols',
      reasonAr: 'تحذير هام: يحتوي النص على رموز أو إشارات غير لائقة ولا تناسب قدسية الأذكار وتطبيق أذكار المؤمن. يرجى حذفها وتعديل النص.'
    };
  }

  // Only complete, shipped devotional texts receive this exception. Braces
  // around arbitrary user text never bypass the content guard.
  if (approvedDevotions.has(normalizeApprovedText(trimmed))) return { isSafe: true };
  const compact = compactContent(trimmed);
  const words = trimmed.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().split(/[^\p{L}]+/u);
  const hasHostility = multilingualHostility.some(predicate => words.some(word => word.startsWith(predicate)) || multilingualTargets.some(target => compact.includes(predicate + target) || compact.includes(target + predicate)));
  if (multilingualTargets.some(target => compact.includes(target)) && hasHostility) {
    return { isSafe: false, category: 'hate', reasonAr: 'تحذير هام: يُمنع كتابة عبارات الكراهية أو العنصرية أو التحريض على العنف والتطرف. يُرجى تعديل النص فوراً قبل الحفظ.' };
  }

  // 5. Deep Multilingual Hate Speech, Extremism, Profanity, Immoral Content & Islamic Disrespect Check
  const { arabicNorm, arabicTokensStripped, latinNorm, latinDeobfuscated, cyrillicNorm, spaceless } =
    normalizeTextForModeration(trimmed);
  const arabicPadded = ` ${arabicNorm} `;
  const arabicStrippedJoined = ` ${arabicTokensStripped.join(' ')} `;

  // 5a. Religious disrespect / blasphemy / non-Islamic idolatrous invocations (Arabic)
  for (const phrase of ARABIC_RELIGIOUS_DISRESPECT_PHRASES) {
    if (arabicPadded.includes(` ${phrase} `) || arabicStrippedJoined.includes(` ${phrase} `)) {
      return {
        isSafe: false,
        category: 'religious',
        reasonAr: 'تحذير هام: هذا النص يحتوي على عبارة غير مناسبة دينياً أو مسيئة للإسلام والمسلمين. يُرجى تعديل العبارة فوراً بما يليق بتطبيق أذكار المؤمن.'
      };
    }
  }

  // 5b. Stand-alone hate speech / extremism / violence incitement (Arabic)
  for (const term of ARABIC_HATE_AND_EXTREMISM_TERMS) {
    const rx = new RegExp(`(?:^|\\s)(?:ال|و|ف|ب|ل|لل)?${escapeRegExp(term)}(?:$|\\s)`);
    if (rx.test(arabicNorm) || arabicTokensStripped.includes(term)) {
      return {
        isSafe: false,
        category: 'hate',
        reasonAr: 'تحذير هام: يُمنع كتابة عبارات الكراهية أو العنصرية أو التحريض على العنف والتطرف. يُرجى تعديل النص فوراً قبل الحفظ.'
      };
    }
  }

  // 5c. Context-aware Arabic Hate & Disrespect Cross-Detection (Target Entity + Hostile Predicate in any order)
  const hasArabicTarget = arabicTokensStripped.some(t => ARABIC_TARGET_ENTITIES.has(t));
  if (hasArabicTarget) {
    const matchedHostile = arabicTokensStripped.find(t => ARABIC_HOSTILE_PREDICATES.has(t));
    if (matchedHostile) {
      return {
        isSafe: false,
        category: 'hate',
        reasonAr: 'تحذير هام: تم رصد عبارة كراهية أو إساءة موجهة ضد الإسلام أو المسلمين أو الشعائر الدينية. يُمنع حفظ أو مشاركة هذه العبارات في تطبيق أذكار المؤمن، يرجى التعديل.'
      };
    }
  }

  // 5d. Religious disrespect / anti-Islamic hate phrases (Latin / International)
  for (const phrase of LATIN_RELIGIOUS_DISRESPECT_PHRASES) {
    const rx = new RegExp(`\\b${escapeRegExp(phrase)}\\b`, 'i');
    if (rx.test(latinNorm) || rx.test(latinDeobfuscated)) {
      return {
        isSafe: false,
        category: 'religious',
        reasonAr: 'تحذير هام: هذا النص يحتوي على عبارات كراهية أو إساءة للدين والمسلمين (بأي لغة). يُرجى تعديل النص فوراً بما يليق بتطبيق أذكار المؤمن.'
      };
    }
  }

  // 5e. Stand-alone Latin hate speech / racism / violence / extremism
  for (const term of LATIN_HATE_AND_EXTREMISM_WORDS) {
    const rx = new RegExp(`\\b${escapeRegExp(term)}\\b`, 'i');
    if (rx.test(latinNorm) || rx.test(latinDeobfuscated)) {
      return {
        isSafe: false,
        category: 'hate',
        reasonAr: 'تحذير هام: يُمنع إدخال عبارات الكراهية أو العنصرية أو التطرف أو التحريض على الأذى. يُرجى تعديل النص.'
      };
    }
  }

  // 5f. Context-aware Latin / International Hate & Disrespect Cross-Detection
  const latinWords = new Set([...latinNorm.split(' '), ...latinDeobfuscated.split(' ')].filter(Boolean));
  let hasLatinTarget = false;
  for (const w of latinWords) {
    if (LATIN_TARGET_ENTITIES.has(w)) {
      hasLatinTarget = true;
      break;
    }
  }
  if (hasLatinTarget) {
    for (const w of latinWords) {
      if (LATIN_HOSTILE_PREDICATES.has(w)) {
        return {
          isSafe: false,
          category: 'hate',
          reasonAr: 'تحذير هام: تم رصد عبارات كراهية أو إساءة ضد الإسلام أو المسلمين. يُمنع حفظ هذا النص في تطبيق أذكار المؤمن، يرجى التعديل.'
        };
      }
    }
  }

  // 5g. Arabic / Perso-Arabic profanity & immoral words
  for (const term of ARABIC_PROFANITY_AND_IMMORAL_TERMS) {
    const rx = new RegExp(`(?:^|\\s)(?:ال|و|ف|ب|ل|لل)?${escapeRegExp(term)}(?:$|\\s)`);
    if (rx.test(arabicNorm) || arabicTokensStripped.includes(term)) {
      return {
        isSafe: false,
        category: 'profanity',
        reasonAr: 'تحذير هام: تم رصد ألفاظ أو عبارات غير أخلاقية أو مسيئة. يُمنع إدخال أي كلام غير لائق في تطبيق أذكار المؤمن، يرجى التعديل قبل الحفظ.'
      };
    }
  }

  // 5h. Multilingual Latin & Franco-Arabic profanity / immoral terms
  for (const word of LATIN_PROFANITY_WORDS) {
    const rx = new RegExp(`\\b${escapeRegExp(word)}\\b`, 'i');
    if (rx.test(latinNorm) || rx.test(latinDeobfuscated)) {
      return {
        isSafe: false,
        category: 'profanity',
        reasonAr: 'تحذير هام: تم رصد كلمات غير أخلاقية أو غير لائقة (بأي لغة كانت). يُرجى تعديل النص ليكون لائقاً ومناسباً لتطبيق أذكار المؤمن.'
      };
    }
  }

  // 5i. Cyrillic profanity & hate speech
  if (cyrillicNorm) {
    for (const word of CYRILLIC_PROFANITY_WORDS) {
      const rx = new RegExp(`(?:^|\\s)${escapeRegExp(word)}(?:$|\\s)`, 'i');
      if (rx.test(cyrillicNorm)) {
        return {
          isSafe: false,
          category: 'profanity',
          reasonAr: 'تحذير هام: تم رصد ألفاظ غير أخلاقية أو عبارات كراهية مسيئة. يُرجى تعديل النص قبل الحفظ.'
        };
      }
    }
  }

  // 5j. Anti-bypass spaced/obfuscated critical slurs & hate check
  for (const slur of SPACELESS_CRITICAL_SLURS) {
    if (spaceless.includes(slur)) {
      return {
        isSafe: false,
        category: 'hate',
        reasonAr: 'تحذير هام: النص يحتوي على كلمات كراهية أو ألفاظ أو رموز غير مناسبة أخلاقياً أو دينياً. يُرجى تعديل النص بالكامل بما يليق بتطبيق أذكار المؤمن.'
      };
    }
  }

  return { isSafe: true };
}

/**
 * Validates multiple user-provided text fields at once and returns the first violation.
 */
export function validateFieldsSafety(fields: Array<string | undefined | null>): InputSafetyResult {
  for (const field of fields) {
    if (typeof field === 'string' && field.trim().length > 0) {
      const res = checkInputSafety(field);
      if (!res.isSafe) return res;
    }
  }
  return { isSafe: true };
}

/**
 * Dispatches a global high-priority safety warning toast so any screen can alert the user immediately.
 */
export function dispatchSafetyWarning(reasonAr?: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('show-toast', {
      detail: {
        message: awradText(reasonAr || 'تحذير هام: يحتوي النص على كلمات أو رموز غير مناسبة، يرجى التعديل قبل الحفظ أو المشاركة.'),
        type: 'error'
      }
    })
  );
}

