import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import {
  Database,
  Loader2,
  LogOut,
  Plus,
  Trash2,
  Pencil,
  ToggleLeft,
  ToggleRight,
  Download,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { getGameCatalog, getGameList, getQuizCategoryLabel } from '../lib/persian';
import { useI18n } from '../lib/i18n';
import { LanguageToggle } from '../components/LanguageToggle';
import type { Difficulty, GameItem, GameNumber, Language } from '../types/game';

export function AdminPage() {
  const { lang, isRtl, t, fmtNum } = useI18n();
  const [authSession, setAuthSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeGame, setActiveGame] = useState<GameNumber>(1);
  const [items, setItems] = useState<GameItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [filterDifficulty, setFilterDifficulty] = useState<string>('all');
  const [filterLanguage, setFilterLanguage] = useState<string>('all');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Editor State
  const [editingItem, setEditingItem] = useState<GameItem | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [formLanguage, setFormLanguage] = useState<Language>('fa');
  const [formCategory, setFormCategory] = useState('math');
  const [formDifficulty, setFormDifficulty] = useState<Difficulty>('easy');
  const [formQuestion, setFormQuestion] = useState('');
  const [formOptions, setFormOptions] = useState(['', '', '', '']);
  const [formCorrectIndex, setFormCorrectIndex] = useState(0);
  const [formDuration, setFormDuration] = useState(10);
  const [formCorrectNumber, setFormCorrectNumber] = useState('');
  const [formUnit, setFormUnit] = useState('');
  const [formWord, setFormWord] = useState('');
  const [formLetter, setFormLetter] = useState('');
  const [formRequiredCount, setFormRequiredCount] = useState(3);
  const [formJokeText, setFormJokeText] = useState('');
  const [saving, setSaving] = useState(false);

  const gameList = getGameList(lang);
  const gameCatalog = getGameCatalog(lang);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setAuthSession(data.session);
      setAuthLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthSession(session);
    });
    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const fetchItems = useCallback(async () => {
    if (!authSession) return;
    setLoadingItems(true);
    try {
      let query = supabase
        .from('game_items')
        .select('*')
        .eq('game_type', activeGame)
        .order('created_at', { ascending: false });

      if (filterDifficulty !== 'all') {
        query = query.eq('difficulty', filterDifficulty);
      }
      if (filterLanguage !== 'all') {
        query = query.eq('language', filterLanguage);
      }

      const { data, error } = await query;
      if (!error && data) {
        setItems(data as GameItem[]);
      }
    } finally {
      setLoadingItems(false);
    }
  }, [authSession, activeGame, filterDifficulty, filterLanguage]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setAuthError(t('ایمیل یا رمز عبور اشتباه است.', 'Invalid email or password.'));
    }
  };

  const handleImportSeed = async () => {
    setStatusMessage(null);
    const { data, error } = await supabase.rpc('seed_default_game_items');
    if (error) {
      setStatusMessage(`${t('خطا:', 'Error:')} ${error.message}`);
      return;
    }
    const count = Number(data ?? 0);
    setStatusMessage(
      count > 0
        ? t(`${fmtNum(count)} سوال پیش‌فرض فارسی با موفقیت اضافه شد.`, `Imported ${fmtNum(count)} default items.`)
        : t('سوالات از قبل در دیتابیس وجود دارند.', 'Seed items already exist in the database.')
    );
    fetchItems();
  };

  const openNewEditor = () => {
    setEditingItem(null);
    setFormLanguage(filterLanguage === 'en' ? 'en' : lang);
    setFormCategory(activeGame === 1 ? 'math' : activeGame === 4 ? 'esm_famil' : 'general');
    setFormDifficulty('easy');
    setFormQuestion('');
    setFormOptions(['', '', '', '']);
    setFormCorrectIndex(0);
    setFormDuration(activeGame === 1 ? 10 : 25);
    setFormCorrectNumber('');
    setFormUnit('');
    setFormWord('');
    setFormLetter('');
    setFormRequiredCount(3);
    setFormJokeText('');
    setShowEditor(true);
  };

  const openEditEditor = (item: GameItem) => {
    setEditingItem(item);
    const c = item.content;
    setFormLanguage((item.language ?? 'fa') as Language);
    setFormCategory(item.category ?? 'general');
    setFormDifficulty((item.difficulty ?? 'easy') as Difficulty);
    setFormQuestion(String(c.question ?? ''));
    setFormOptions(Array.isArray(c.options) ? (c.options as string[]).slice(0, 4) : ['', '', '', '']);
    setFormCorrectIndex(Number(c.correct_index ?? 0));
    setFormDuration(Number(c.duration_sec ?? 10));
    setFormCorrectNumber(String(c.correct_number ?? ''));
    setFormUnit(String(c.unit ?? ''));
    setFormWord(String(c.word ?? ''));
    setFormLetter(String(c.letter ?? ''));
    setFormRequiredCount(Number(c.required_count ?? 3));
    setFormJokeText(String(c.joke_text ?? ''));
    setShowEditor(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);

    let content: Record<string, unknown> = {};
    if (activeGame === 1) {
      content = {
        question: formQuestion.trim(),
        options: formOptions.map((o) => o.trim()),
        correct_index: formCorrectIndex,
        duration_sec: formDuration,
      };
    } else if (activeGame === 2) {
      content = {
        question: formQuestion.trim(),
        correct_number: Number(formCorrectNumber),
        unit: formUnit.trim(),
        duration_sec: formDuration,
      };
    } else if (activeGame === 3) {
      content = { word: formWord.trim() };
    } else if (activeGame === 4) {
      content = {
        letter: formLetter.trim(),
        category: formCategory.trim(),
        required_count: formRequiredCount,
      };
    } else if (activeGame === 5) {
      content = { joke_text: formJokeText.trim() };
    } else if (activeGame === 6) {
      content = {
        question: formQuestion.trim(),
        duration_sec: formDuration,
      };
    }

    try {
      if (editingItem) {
        const { error } = await supabase
          .from('game_items')
          .update({
            language: formLanguage,
            category: formCategory,
            difficulty: formDifficulty,
            content,
          })
          .eq('id', editingItem.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('game_items').insert({
          game_type: activeGame,
          language: formLanguage,
          category: formCategory,
          difficulty: formDifficulty,
          content,
          is_active: true,
        });
        if (error) throw error;
      }
      setShowEditor(false);
      fetchItems();
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : t('خطا در ذخیره', 'Save failed'));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (item: GameItem) => {
    await supabase.from('game_items').update({ is_active: !item.is_active }).eq('id', item.id);
    fetchItems();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('game_items').delete().eq('id', id);
    fetchItems();
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
      </div>
    );
  }

  if (!authSession) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <form onSubmit={handleLogin} className="card-panel max-w-sm w-full space-y-4">
          <div className="flex justify-end">
            <LanguageToggle />
          </div>
          <div className="text-center space-y-1">
            <Database className="w-10 h-10 text-amber-400 mx-auto" />
            <h1 className="text-2xl font-extrabold">{t('ورود به مدیریت سوالات', 'Admin Content Manager')}</h1>
            <p className="text-xs text-slate-400">{t('با اکانت ادمین Supabase وارد شوید', 'Sign in with your Supabase admin account')}</p>
          </div>

          <input
            type="email"
            dir="ltr"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@example.com"
            className="input-touch text-base"
          />
          <input
            type="password"
            dir="ltr"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t('رمز عبور', 'Password')}
            className="input-touch text-base"
          />

          {authError && (
            <div className="rounded-xl bg-rose-500/20 p-2.5 text-sm font-bold text-rose-200 text-center">
              {authError}
            </div>
          )}

          <button type="submit" className="btn-touch w-full bg-amber-400 text-slate-950">
            {t('ورود', 'Sign In')}
          </button>

          <div className="text-center">
            <Link to="/" className="text-xs text-slate-400 hover:text-white">
              {t('بازگشت به صفحه اصلی', 'Back to Home')}
            </Link>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen max-w-5xl mx-auto p-4 pb-12 space-y-4">
      <header className="card-panel flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="flex items-center gap-2 font-extrabold text-xl">
          <Database className="w-6 h-6 text-amber-400" />
          <span>{t('مدیریت محتوای بازی‌ها', 'Content Manager')}</span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <LanguageToggle />
          <button
            type="button"
            onClick={handleImportSeed}
            className="h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold text-xs flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            {t('ایمپورت سوالات پیش‌فرض فارسی', 'Import Default FA Seeds')}
          </button>
          <Link to="/" className="h-9 px-3 rounded-xl bg-surface-800 hover:bg-surface-700 font-bold text-xs flex items-center gap-1">
            {t('بازگشت', 'Back')}
            {isRtl ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
          </Link>
          <button
            type="button"
            onClick={() => supabase.auth.signOut()}
            className="w-9 h-9 rounded-xl bg-surface-800 hover:bg-rose-500/20 flex items-center justify-center"
            title={t('خروج', 'Sign Out')}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {statusMessage && (
        <div className="rounded-2xl bg-indigo-500/20 border border-indigo-400/40 p-3 text-sm font-bold text-indigo-200 text-center">
          {statusMessage}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {gameList.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => {
              setActiveGame(g.id);
              setShowEditor(false);
            }}
            className={`h-11 px-4 rounded-xl font-bold text-sm transition-colors ${
              activeGame === g.id ? 'bg-amber-400 text-slate-950' : 'bg-surface-800 text-slate-300 hover:bg-surface-700'
            }`}
          >
            {g.emoji} {fmtNum(g.order)}. {g.shortTitle}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterLanguage}
            onChange={(e) => setFilterLanguage(e.target.value)}
            className="h-10 rounded-xl bg-surface-800 border border-white/15 px-3 text-sm font-bold"
          >
            <option value="all">{t('همه‌ی زبان‌ها', 'All Languages')}</option>
            <option value="fa">فارسی (FA)</option>
            <option value="en">English (EN)</option>
          </select>
          <select
            value={filterDifficulty}
            onChange={(e) => setFilterDifficulty(e.target.value)}
            className="h-10 rounded-xl bg-surface-800 border border-white/15 px-3 text-sm font-bold"
          >
            <option value="all">{t('همه‌ی سطح‌ها', 'All Difficulties')}</option>
            <option value="easy">{t('ساده', 'Easy')}</option>
            <option value="medium">{t('متوسط', 'Medium')}</option>
            <option value="hard">{t('سخت', 'Hard')}</option>
          </select>
          <span className="text-xs text-slate-400">{fmtNum(items.length)} {t('مورد', 'items')}</span>
        </div>

        {activeGame !== 5 && activeGame !== 7 && (
          <button
            type="button"
            onClick={openNewEditor}
            className="h-10 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            {t('افزودن آیتم جدید', 'Add Item')}
          </button>
        )}
      </div>

      {showEditor && (
        <form onSubmit={handleSaveItem} className="card-panel space-y-3 border-amber-400/50">
          <h3 className="font-extrabold text-amber-300">
            {editingItem ? t('ویرایش آیتم', 'Edit Item') : t('ایجاد آیتم جدید', 'New Item')} (
            {t('بازی', 'Game')} {fmtNum(gameCatalog[activeGame].order)})
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={formLanguage}
              onChange={(e) => setFormLanguage(e.target.value as Language)}
              className="input-touch text-sm"
            >
              <option value="fa">فارسی (FA)</option>
              <option value="en">English (EN)</option>
            </select>
            {activeGame === 1 && (
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                className="input-touch text-sm"
              >
                <option value="math">{t('ریاضی و هوش', 'Math & Logic')}</option>
                <option value="proverb">{t('ضرب‌المثل ایموجی', 'Emoji Proverbs')}</option>
                <option value="nostalgia">{t('نوستالژی ایرانی', 'General & Culture')}</option>
              </select>
            )}
            <select
              value={formDifficulty}
              onChange={(e) => setFormDifficulty(e.target.value as Difficulty)}
              className="input-touch text-sm"
            >
              <option value="easy">{t('ساده', 'Easy')}</option>
              <option value="medium">{t('متوسط', 'Medium')}</option>
              <option value="hard">{t('سخت', 'Hard')}</option>
            </select>
          </div>

          {(activeGame === 1 || activeGame === 2 || activeGame === 6) && (
            <input
              type="text"
              required
              value={formQuestion}
              onChange={(e) => setFormQuestion(e.target.value)}
              placeholder={t('متن سوال...', 'Question text...')}
              className="input-touch text-base"
            />
          )}

          {activeGame === 1 && (
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {formOptions.map((opt, idx) => (
                  <input
                    key={idx}
                    type="text"
                    required
                    value={opt}
                    onChange={(e) => {
                      const next = [...formOptions];
                      next[idx] = e.target.value;
                      setFormOptions(next);
                    }}
                    placeholder={`${t('گزینه', 'Option')} ${fmtNum(idx + 1)}`}
                    className="input-touch text-sm"
                  />
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <label className="font-bold">{t('گزینه صحیح:', 'Correct option:')}</label>
                <select
                  value={formCorrectIndex}
                  onChange={(e) => setFormCorrectIndex(Number(e.target.value))}
                  className="h-10 rounded-xl bg-surface-800 border border-white/15 px-3"
                >
                  {[0, 1, 2, 3].map((i) => (
                    <option key={i} value={i}>
                      {t('گزینه', 'Option')} {fmtNum(i + 1)}
                    </option>
                  ))}
                </select>
                <label className="font-bold">{t('زمان (ثانیه):', 'Timer (s):')}</label>
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={formDuration}
                  onChange={(e) => setFormDuration(Number(e.target.value))}
                  className="w-20 h-10 rounded-xl bg-surface-800 border border-white/15 px-2 text-center"
                />
              </div>
            </div>
          )}

          {activeGame === 2 && (
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                required
                value={formCorrectNumber}
                onChange={(e) => setFormCorrectNumber(e.target.value)}
                placeholder={t('عدد دقیق', 'Exact number')}
                className="input-touch text-sm"
              />
              <input
                type="text"
                value={formUnit}
                onChange={(e) => setFormUnit(e.target.value)}
                placeholder={t('واحد (مثلاً متر)', 'Unit (e.g. meters)')}
                className="input-touch text-sm"
              />
              <input
                type="number"
                value={formDuration}
                onChange={(e) => setFormDuration(Number(e.target.value))}
                placeholder={t('ثانیه', 'Seconds')}
                className="input-touch text-sm"
              />
            </div>
          )}

          {activeGame === 3 && (
            <input
              type="text"
              required
              value={formWord}
              onChange={(e) => setFormWord(e.target.value)}
              placeholder={t('کلمه یا عبارت پانتومیم...', 'Charades word or phrase...')}
              className="input-touch text-base"
            />
          )}

          {activeGame === 4 && (
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                maxLength={3}
                value={formLetter}
                onChange={(e) => setFormLetter(e.target.value)}
                placeholder={t('حرف (مثلاً ق)', 'Letter (e.g. A)')}
                className="input-touch text-sm text-center"
              />
              <input
                type="text"
                required
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                placeholder={t('موضوع (غذای ایرانی)', 'Category (e.g. Fruit)')}
                className="input-touch text-sm"
              />
              <input
                type="number"
                min={1}
                max={6}
                value={formRequiredCount}
                onChange={(e) => setFormRequiredCount(Number(e.target.value))}
                placeholder={t('تعداد', 'Count')}
                className="input-touch text-sm text-center"
              />
            </div>
          )}

          {activeGame === 6 && (
            <input
              type="number"
              min={5}
              max={180}
              value={formDuration}
              onChange={(e) => setFormDuration(Number(e.target.value))}
              placeholder={t('زمان (ثانیه)', 'Seconds')}
              className="input-touch text-sm w-32"
            />
          )}

          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={() => setShowEditor(false)}
              className="h-11 px-4 rounded-xl bg-surface-700 font-bold text-sm"
            >
              {t('انصراف', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-11 px-5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm"
            >
              {saving ? t('در حال ذخیره...', 'Saving...') : t('ذخیره', 'Save')}
            </button>
          </div>
        </form>
      )}

      {activeGame === 5 ? (
        <div className="card-panel text-center space-y-3 py-10 border-amber-400/40 bg-amber-500/10">
          <div className="text-5xl">😂</div>
          <h3 className="text-xl font-extrabold text-amber-300">{t('جوک (اجرای آزاد)', 'Stand-Up Joke (Freeform)')}</h3>
          <p className="text-sm text-slate-300 leading-7 max-w-md mx-auto">
            {t(
              'در این بخش هر بازیکن یک جوک از خودش تعریف می‌کند و بقیه‌ی خانواده‌ها با استیکر امتیاز می‌دهند؛ نیازی به تعریف جوک از پیش تعیین‌شده نیست.',
              'Players tell their own jokes aloud and other families rate with stickers. No preset jokes required.'
            )}
          </p>
        </div>
      ) : activeGame === 7 ? (
        <div className="card-panel text-center space-y-3 py-10 border-cyan-400/40 bg-cyan-500/10">
          <div className="text-5xl">⚡</div>
          <h3 className="text-xl font-extrabold text-cyan-300">{t('ریاضی سرعتی (تولید خودکار)', 'Speed Math (Auto-Generated)')}</h3>
          <p className="text-sm text-slate-300 leading-7 max-w-md mx-auto">
            {t(
              'مسئله‌های این بخش (جمع دورقمی، تفریق و ضرب ۱ رقم در ۲ رقم) در شروع هر دور به‌صورت خودکار و متفاوت برای هر بازیکن روی سرور تولید می‌شوند و نیازی به تعریف سوال دستی ندارند. زمان هر مرحله هم مستقیماً در پنل میزبان قابل تغییر است.',
              'Problems are generated uniquely for each player at round start. Round timers are adjustable directly in the Host Panel.'
            )}
          </p>
        </div>
      ) : loadingItems ? (
        <div className="flex justify-center py-10">
          <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((item) => {
            const c = item.content;
            const summary =
              activeGame === 3
                ? String(c.word ?? '')
                : activeGame === 4
                ? `${fmtNum(Number(c.required_count ?? 3))} × ${c.category ?? ''} — «${c.letter ?? ''}»`
                : String(c.question ?? '');

            return (
              <div
                key={item.id}
                className={`rounded-2xl bg-surface-900 border p-4 flex items-center justify-between gap-3 ${
                  item.is_active ? 'border-white/10' : 'border-white/5 opacity-55'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="font-bold text-sm leading-relaxed">{summary}</div>
                  <div className="flex flex-wrap gap-2 text-[11px] text-slate-400 items-center">
                    <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-bold uppercase text-amber-300">
                      {item.language ?? 'fa'}
                    </span>
                    {item.category && (
                      <span>{getQuizCategoryLabel(item.category, lang)}</span>
                    )}
                    {item.difficulty && <span>• {item.difficulty}</span>}
                    {activeGame === 2 && (
                      <span>
                        • {t('جواب:', 'Answer:')} {fmtNum(String(c.correct_number ?? ''))} {String(c.unit ?? '')}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleActive(item)}
                    className="p-2 rounded-xl hover:bg-white/10"
                    title={t('فعال/غیرفعال', 'Toggle active')}
                  >
                    {item.is_active ? (
                      <ToggleRight className="w-6 h-6 text-emerald-400" />
                    ) : (
                      <ToggleLeft className="w-6 h-6 text-slate-500" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditEditor(item)}
                    className="p-2 rounded-xl hover:bg-white/10 text-sky-300"
                    title={t('ویرایش', 'Edit')}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="p-2 rounded-xl hover:bg-rose-500/20 text-rose-400"
                    title={t('حذف', 'Delete')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
          {items.length === 0 && (
            <div className="card-panel text-center text-sm text-slate-400 py-10">
              {t('آیتمی برای این بازی پیدا نشد.', 'No items found for this game.')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
