import type { GameNumber, Language } from '../types/game';

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function normalizeDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .trim();
}

export interface GameCatalogEntry {
  id: GameNumber;
  order: number;
  title: string;
  shortTitle: string;
  emoji: string;
  description: string;
  accent: string;
  turnBased: boolean;
}

export const GAME_CATALOG: Record<GameNumber, GameCatalogEntry> = {
  1: {
    id: 1,
    order: 1,
    title: 'مسابقه‌ی چهارگزینه‌ای',
    shortTitle: 'چهارگزینه‌ای',
    emoji: '🎯',
    description: 'ریاضی و هوش، ضرب‌المثل‌های ایموجی و نوستالژی ایرانی. فقط ۱۰ ثانیه وقت داری و هر چی سریع‌تر جواب درست بدی امتیاز بیشتری می‌گیری!',
    accent: 'from-blue-500 to-indigo-600',
    turnBased: false,
  },
  2: {
    id: 2,
    order: 3,
    title: 'نزدیک‌ترین حدس',
    shortTitle: 'نزدیک‌ترین حدس',
    emoji: '📏',
    description: 'فقط یه عدد حدس بزن! سه نفری که به جواب واقعی نزدیک‌تر باشند ۲۰، ۱۵ و ۱۰ امتیاز می‌گیرند.',
    accent: 'from-emerald-500 to-teal-600',
    turnBased: false,
  },
  3: {
    id: 3,
    order: 4,
    title: 'پانتومیم هوشمند',
    shortTitle: 'پانتومیم',
    emoji: '🎭',
    description: 'بازیگر سختی کلمه رو انتخاب می‌کنه. خانواده‌ش کلمه رو نمی‌بینند و بقیه باید ساکت بمونند!',
    accent: 'from-fuchsia-500 to-purple-600',
    turnBased: true,
  },
  4: {
    id: 4,
    order: 5,
    title: 'اسم فامیل',
    shortTitle: 'اسم فامیل',
    emoji: '💣',
    description: 'توی زمان تعیین‌شده با صدای بلند اسم‌ها رو بگو! اگر میزبان تأیید کنه ۲۰ امتیاز می‌گیری.',
    accent: 'from-orange-500 to-red-600',
    turnBased: true,
  },
  5: {
    id: 5,
    order: 6,
    title: 'جوک',
    shortTitle: 'جوک',
    emoji: '😂',
    description: 'نماینده‌ی هر خانواده یک جوک از خودش برای جمع تعریف می‌کنه! اعضای خانواده‌ش نمی‌تونن رأی بدن، بقیه با استیکر از ۱ تا ۵ امتیاز می‌دن.',
    accent: 'from-amber-400 to-orange-500',
    turnBased: true,
  },
  6: {
    id: 6,
    order: 7,
    title: 'کی توی این جمع...؟',
    shortTitle: 'کی توی جمع؟',
    emoji: '👀',
    description: 'سوال فینال! اسم کسی که بهش فکر می‌کنی رو بزن. هر کی هم‌نظر اکثریت باشه ۱۵ امتیاز می‌گیره!',
    accent: 'from-pink-500 to-rose-600',
    turnBased: false,
  },
  7: {
    id: 7,
    order: 2,
    title: 'ریاضی سرعتی',
    shortTitle: 'ریاضی سرعتی',
    emoji: '⚡',
    description: 'هر نفر یک مسئله‌ی متفاوت (جمع، تفریق یا ضرب ساده) می‌گیره و فقط ۱۵ ثانیه وقت داره جواب بده!',
    accent: 'from-cyan-500 to-blue-600',
    turnBased: false,
  },
};

export const GAME_CATALOG_EN: Record<GameNumber, GameCatalogEntry> = {
  1: {
    id: 1,
    order: 1,
    title: 'Multiple Choice Quiz',
    shortTitle: 'Quiz',
    emoji: '🎯',
    description: 'Math & logic, emoji proverbs, and pop culture. Answer fast to earn bonus speed points!',
    accent: 'from-blue-500 to-indigo-600',
    turnBased: false,
  },
  2: {
    id: 2,
    order: 3,
    title: 'Closest Guess',
    shortTitle: 'Closest Guess',
    emoji: '📏',
    description: 'Enter a single number! Top 3 closest players earn 20, 15, and 10 points.',
    accent: 'from-emerald-500 to-teal-600',
    turnBased: false,
  },
  3: {
    id: 3,
    order: 4,
    title: 'Smart Charades',
    shortTitle: 'Charades',
    emoji: '🎭',
    description: 'Actor picks difficulty. Their family cannot see the word, and everyone else stays quiet!',
    accent: 'from-fuchsia-500 to-purple-600',
    turnBased: true,
  },
  4: {
    id: 4,
    order: 5,
    title: 'Name Categories',
    shortTitle: 'Categories',
    emoji: '💣',
    description: 'Shout out matching words before time runs out! Host approves for +20 points.',
    accent: 'from-orange-500 to-red-600',
    turnBased: true,
  },
  5: {
    id: 5,
    order: 6,
    title: 'Stand-Up Joke',
    shortTitle: 'Joke',
    emoji: '😂',
    description: 'Tell your own joke aloud! Your family cannot vote; others rate it with stickers (1–5).',
    accent: 'from-amber-400 to-orange-500',
    turnBased: true,
  },
  6: {
    id: 6,
    order: 7,
    title: 'Who in This Room...?',
    shortTitle: 'Who in Room?',
    emoji: '👀',
    description: 'Finale! Pick a guest in the room. Everyone matching the majority earns +15 points!',
    accent: 'from-pink-500 to-rose-600',
    turnBased: false,
  },
  7: {
    id: 7,
    order: 2,
    title: 'Speed Math',
    shortTitle: 'Speed Math',
    emoji: '⚡',
    description: 'Every player gets a unique mental math problem (add, subtract, or multiply). Solve it fast!',
    accent: 'from-cyan-500 to-blue-600',
    turnBased: false,
  },
};

export const GAME_ORDER: GameNumber[] = [1, 7, 2, 3, 4, 5, 6];
export const GAME_LIST: GameCatalogEntry[] = GAME_ORDER.map((id) => GAME_CATALOG[id]);

export function getGameCatalog(lang: Language): Record<GameNumber, GameCatalogEntry> {
  return lang === 'en' ? GAME_CATALOG_EN : GAME_CATALOG;
}

export function getGameList(lang: Language): GameCatalogEntry[] {
  const catalog = getGameCatalog(lang);
  return GAME_ORDER.map((id) => catalog[id]);
}

export const QUIZ_CATEGORY_LABELS: Record<string, string> = {
  math: 'ریاضی و هوش',
  proverb: 'ضرب‌المثل ایموجی',
  nostalgia: 'نوستالژی ایرانی',
};

const QUIZ_CATEGORY_LABELS_EN: Record<string, string> = {
  math: 'Math & Logic',
  proverb: 'Emoji Proverbs',
  nostalgia: 'General & Culture',
};

export function getQuizCategoryLabel(category: string | undefined, lang: Language): string {
  if (!category) return lang === 'en' ? 'Question' : 'سوال';
  return lang === 'en'
    ? QUIZ_CATEGORY_LABELS_EN[category] ?? category
    : QUIZ_CATEGORY_LABELS[category] ?? category;
}

export const DIFFICULTY_LABELS: Record<string, { label: string; points: number; color: string }> = {
  easy: { label: 'ساده', points: 10, color: 'bg-emerald-500 hover:bg-emerald-400' },
  medium: { label: 'متوسط', points: 20, color: 'bg-amber-500 hover:bg-amber-400' },
  hard: { label: 'سخت', points: 30, color: 'bg-rose-500 hover:bg-rose-400' },
};

const DIFFICULTY_LABELS_EN: Record<string, { label: string; points: number; color: string }> = {
  easy: { label: 'Easy', points: 10, color: 'bg-emerald-500 hover:bg-emerald-400' },
  medium: { label: 'Medium', points: 20, color: 'bg-amber-500 hover:bg-amber-400' },
  hard: { label: 'Hard', points: 30, color: 'bg-rose-500 hover:bg-rose-400' },
};

export function getDifficultyMeta(diff: string | undefined, lang: Language) {
  const key = diff ?? 'easy';
  return lang === 'en' ? DIFFICULTY_LABELS_EN[key] ?? DIFFICULTY_LABELS_EN.easy : DIFFICULTY_LABELS[key] ?? DIFFICULTY_LABELS.easy;
}

export const STICKER_RATINGS = [
  { value: 1, emoji: '😐', label: 'خنثی' },
  { value: 2, emoji: '🙂', label: 'باحال' },
  { value: 3, emoji: '😄', label: 'خوب' },
  { value: 4, emoji: '😂', label: 'خیلی خنده‌دار' },
  { value: 5, emoji: '🤣', label: 'ترکیدم از خنده' },
] as const;

export const STICKER_RATINGS_EN = [
  { value: 1, emoji: '😐', label: 'Meh' },
  { value: 2, emoji: '🙂', label: 'Nice' },
  { value: 3, emoji: '😄', label: 'Good' },
  { value: 4, emoji: '😂', label: 'Funny' },
  { value: 5, emoji: '🤣', label: 'Hilarious' },
] as const;

export function getStickerRatings(lang: Language) {
  return lang === 'en' ? STICKER_RATINGS_EN : STICKER_RATINGS;
}
