import { Globe } from 'lucide-react';
import { useI18n } from '../lib/i18n';

interface LanguageToggleProps {
  className?: string;
}

export function LanguageToggle({ className = '' }: LanguageToggleProps) {
  const { lang, toggleLang } = useI18n();

  return (
    <button
      type="button"
      onClick={toggleLang}
      title={lang === 'fa' ? 'Switch to English' : 'تغییر به فارسی'}
      className={`h-9 px-3 rounded-xl bg-surface-800 hover:bg-surface-700 border border-white/15 text-xs font-extrabold text-slate-100 inline-flex items-center gap-1.5 transition-colors shrink-0 ${className}`}
    >
      <Globe className="w-3.5 h-3.5 text-amber-300" />
      <span>{lang === 'fa' ? 'EN' : 'فارسی'}</span>
    </button>
  );
}
