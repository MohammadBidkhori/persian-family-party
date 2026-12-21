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
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { GAME_CATALOG, GAME_LIST, QUIZ_CATEGORY_LABELS, toPersianDigits } from '../lib/persian';
import type { Difficulty, GameItem, GameNumber } from '../types/game';

export function AdminPage() {
  const [authSession, setAuthSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeGame, setActiveGame] = useState<GameNumber>(1);
  const [items, setItems] = useState<GameItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [filterDifficulty, setFilterDifficulty] = useState<string>('all');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Editor State
  const [editingItem, setEditingItem] = useState<GameItem | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [formCategory, setFormCategory] = useState('math');
  const [formDifficulty, setFormDifficulty] = useState<Difficulty>('easy');
  const [formQuestion, setFormQuestion] = useState('');
  const [formOptions, setFormOptions] = useState(['', '', '', '']);
  const [formCorrectIndex, setFormCorrectIndex] = useState(0);
  const [formDuration, setFormDuration] = useState(25);
  const [formCorrectNumber, setFormCorrectNumber] = useState('');
  const [formUnit, setFormUnit] = useState('');
  const [formWord, setFormWord] = useState('');
  const [formLetter, setFormLetter] = useState('');
  const [formRequiredCount, setFormRequiredCount] = useState(3);
  const [formJokeText, setFormJokeText] = useState('');
  const [saving, setSaving] = useState(false);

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

      const { data, error } = await query;
      if (!error && data) {
        setItems(data as GameItem[]);
      }
    } finally {
      setLoadingItems(false);
    }
  }, [authSession, activeGame, filterDifficulty]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setAuthError('ایمیل یا رمز عبور اشتباه است.');
    }
  };

  const handleImportSeed = async () => {
    setStatusMessage(null);
    const { data, error } = await supabase.rpc('seed_default_game_items');
    if (error) {
      setStatusMessage(`خطا: ${error.message}`);
      return;
    }
    const count = Number(data ?? 0);
    setStatusMessage(
      count > 0
        ? `${toPersianDigits(count)} سوال پیش‌فرض فارسی با موفقیت اضافه شد.`
        : 'سوالات از قبل در دیتابیس وجود دارند.'
    );
    fetchItems();
  };

  const openNewEditor = () => {
    setEditingItem(null);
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
    setFormCategory(item.category ?? 'general');
    setFormDifficulty((item.difficulty ?? 'easy') as Difficulty);
    setFormQuestion(String(c.question ?? ''));
    setFormOptions(Array.isArray(c.options) ? (c.options as string[]).slice(0, 4) : ['', '', '', '']);
    setFormCorrectIndex(Number(c.correct_index ?? 0));
    setFormDuration(Number(c.duration_sec ?? 25));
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
            category: formCategory,
            difficulty: formDifficulty,
            content,
          })
          .eq('id', editingItem.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('game_items').insert({
          game_type: activeGame,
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
      setStatusMessage(err instanceof Error ? err.message : 'خطا در ذخیره');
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
          <div className="text-center space-y-1">
            <Database className="w-10 h-10 text-amber-400 mx-auto" />
            <h1 className="text-2xl font-extrabold">ورود به مدیریت سوالات</h1>
            <p className="text-xs text-slate-400">با اکانت ادمین Supabase وارد شوید</p>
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
            placeholder="رمز عبور"
            className="input-touch text-base"
          />

          {authError && (
            <div className="rounded-xl bg-rose-500/20 p-2.5 text-sm font-bold text-rose-200 text-center">
              {authError}
            </div>
          )}

          <button type="submit" className="btn-touch w-full bg-amber-400 text-slate-950">
            ورود
          </button>

          <div className="text-center">
            <Link to="/" className="text-xs text-slate-400 hover:text-white">
              بازگشت به صفحه اصلی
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
          <span>مدیریت محتوای بازی‌ها</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleImportSeed}
            className="h-10 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold text-xs flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            ایمپورت سوالات پیش‌فرض فارسی
          </button>
          <Link to="/" className="h-10 px-3 rounded-xl bg-surface-800 hover:bg-surface-700 font-bold text-xs flex items-center gap-1">
            بازگشت
            <ArrowRight className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => supabase.auth.signOut()}
            className="w-10 h-10 rounded-xl bg-surface-800 hover:bg-rose-500/20 flex items-center justify-center"
            title="خروج"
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

      {/* Game Tabs */}
      <div className="flex flex-wrap gap-2">
        {GAME_LIST.map((g) => (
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
            {g.emoji} {toPersianDigits(g.order)}. {g.shortTitle}
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <select
            value={filterDifficulty}
            onChange={(e) => setFilterDifficulty(e.target.value)}
            className="h-10 rounded-xl bg-surface-800 border border-white/15 px-3 text-sm font-bold"
          >
            <option value="all">همه‌ی سطح‌ها</option>
            <option value="easy">ساده</option>
            <option value="medium">متوسط</option>
            <option value="hard">سخت</option>
          </select>
          <span className="text-xs text-slate-400">{toPersianDigits(items.length)} مورد</span>
        </div>

        <button
          type="button"
          onClick={openNewEditor}
          className="h-10 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          افزودن آیتم جدید
        </button>
      </div>

      {/* Item Form */}
      {showEditor && (
        <form onSubmit={handleSaveItem} className="card-panel space-y-3 border-amber-400/50">
          <h3 className="font-extrabold text-amber-300">
            {editingItem ? 'ویرایش آیتم' : 'ایجاد آیتم جدید'} (بازی {toPersianDigits(GAME_CATALOG[activeGame].order)})
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activeGame === 1 && (
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                className="input-touch text-sm"
              >
                <option value="math">ریاضی و هوش</option>
                <option value="proverb">ضرب‌المثل ایموجی</option>
                <option value="nostalgia">نوستالژی ایرانی</option>
              </select>
            )}
            <select
              value={formDifficulty}
              onChange={(e) => setFormDifficulty(e.target.value as Difficulty)}
              className="input-touch text-sm"
            >
              <option value="easy">ساده</option>
              <option value="medium">متوسط</option>
              <option value="hard">سخت</option>
            </select>
          </div>

          {(activeGame === 1 || activeGame === 2 || activeGame === 6) && (
            <input
              type="text"
              required
              value={formQuestion}
              onChange={(e) => setFormQuestion(e.target.value)}
              placeholder="متن سوال..."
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
                    placeholder={`گزینه ${toPersianDigits(idx + 1)}`}
                    className="input-touch text-sm"
                  />
                ))}
              </div>
              <div className="flex items-center gap-3 text-sm">
                <label className="font-bold">گزینه صحیح:</label>
                <select
                  value={formCorrectIndex}
                  onChange={(e) => setFormCorrectIndex(Number(e.target.value))}
                  className="h-10 rounded-xl bg-surface-800 border border-white/15 px-3"
                >
                  {[0, 1, 2, 3].map((i) => (
                    <option key={i} value={i}>
                      گزینه {toPersianDigits(i + 1)}
                    </option>
                  ))}
                </select>
                <label className="font-bold mr-2">زمان (ثانیه):</label>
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
                placeholder="عدد دقیق"
                className="input-touch text-sm"
              />
              <input
                type="text"
                value={formUnit}
                onChange={(e) => setFormUnit(e.target.value)}
                placeholder="واحد (مثلاً متر)"
                className="input-touch text-sm"
              />
              <input
                type="number"
                value={formDuration}
                onChange={(e) => setFormDuration(Number(e.target.value))}
                placeholder="ثانیه"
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
              placeholder="کلمه یا عبارت پانتومیم..."
              className="input-touch text-base"
            />
          )}

          {activeGame === 4 && (
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                maxLength={2}
                value={formLetter}
                onChange={(e) => setFormLetter(e.target.value)}
                placeholder="حرف (مثلاً ق)"
                className="input-touch text-sm text-center"
              />
              <input
                type="text"
                required
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                placeholder="موضوع (غذای ایرانی)"
                className="input-touch text-sm"
              />
              <input
                type="number"
                min={1}
                max={6}
                value={formRequiredCount}
                onChange={(e) => setFormRequiredCount(Number(e.target.value))}
                placeholder="تعداد"
                className="input-touch text-sm text-center"
              />
            </div>
          )}

          {activeGame === 5 && (
            <textarea
              required
              rows={3}
              value={formJokeText}
              onChange={(e) => setFormJokeText(e.target.value)}
              placeholder="متن جوک خانوادگی..."
              className="w-full rounded-2xl bg-surface-800 border-2 border-white/15 p-3 text-sm text-white focus:outline-none focus:border-amber-400"
            />
          )}

          {activeGame === 6 && (
            <input
              type="number"
              min={10}
              max={60}
              value={formDuration}
              onChange={(e) => setFormDuration(Number(e.target.value))}
              placeholder="زمان (ثانیه)"
              className="input-touch text-sm w-32"
            />
          )}

          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={() => setShowEditor(false)}
              className="h-11 px-4 rounded-xl bg-surface-700 font-bold text-sm"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-11 px-5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm"
            >
              {saving ? 'در حال ذخیره...' : 'ذخیره'}
            </button>
          </div>
        </form>
      )}

      {/* Items List */}
      {activeGame === 5 ? (
        <div className="card-panel text-center space-y-3 py-10 border-amber-400/40 bg-amber-500/10">
          <div className="text-5xl">😂</div>
          <h3 className="text-xl font-extrabold text-amber-300">جوک (اجرای آزاد)</h3>
          <p className="text-sm text-slate-300 leading-7 max-w-md mx-auto">
            در این بخش هر بازیکن یک جوک از خودش تعریف می‌کند و بقیه‌ی خانواده‌ها با استیکر امتیاز می‌دهند؛ نیازی به تعریف جوک از پیش تعیین‌شده نیست.
          </p>
        </div>
      ) : activeGame === 7 ? (
        <div className="card-panel text-center space-y-3 py-10 border-cyan-400/40 bg-cyan-500/10">
          <div className="text-5xl">⚡</div>
          <h3 className="text-xl font-extrabold text-cyan-300">ریاضی سرعتی (تولید خودکار)</h3>
          <p className="text-sm text-slate-300 leading-7 max-w-md mx-auto">
            مسئله‌های این بخش (جمع دورقمی، تفریق و ضرب ۱ رقم در ۲ رقم) در شروع هر دور به‌صورت <strong>خودکار و متفاوت</strong> برای هر بازیکن روی سرور تولید می‌شوند و نیازی به تعریف سوال دستی ندارند. زمان هر مرحله هم مستقیماً در پنل میزبان قابل تغییر است.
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
                ? `${toPersianDigits(Number(c.required_count ?? 3))} تا ${c.category ?? ''} با حرف «${c.letter ?? ''}»`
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
                  <div className="flex flex-wrap gap-2 text-[11px] text-slate-400">
                    {item.category && (
                      <span>{QUIZ_CATEGORY_LABELS[item.category] ?? item.category}</span>
                    )}
                    {item.difficulty && <span>• سطح: {item.difficulty}</span>}
                    {activeGame === 2 && (
                      <span>
                        • جواب: {toPersianDigits(String(c.correct_number ?? ''))} {String(c.unit ?? '')}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleActive(item)}
                    className="p-2 rounded-xl hover:bg-white/10"
                    title="فعال/غیرفعال"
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
                    title="ویرایش"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="p-2 rounded-xl hover:bg-rose-500/20 text-rose-400"
                    title="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
          {items.length === 0 && (
            <div className="card-panel text-center text-sm text-slate-400 py-10">
              آیتمی برای این بازی پیدا نشد. از دکمه «ایمپورت سوالات پیش‌فرض فارسی» استفاده کنید.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
