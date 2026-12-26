import { Wifi, WifiOff, Loader2 } from 'lucide-react';
import type { ConnectionStatus } from '../hooks/useRoomRealtime';
import { useI18n } from '../lib/i18n';

interface ConnectionPillProps {
  status: ConnectionStatus;
}

export function ConnectionPill({ status }: ConnectionPillProps) {
  const { t } = useI18n();

  if (status === 'CONNECTED') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1 text-xs font-bold text-emerald-300">
        <Wifi className="w-3.5 h-3.5" />
        {t('متصل', 'Live')}
      </span>
    );
  }
  if (status === 'DISCONNECTED') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 border border-rose-400/30 px-2.5 py-1 text-xs font-bold text-rose-300">
        <WifiOff className="w-3.5 h-3.5" />
        {t('قطع', 'Offline')}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 px-2.5 py-1 text-xs font-bold text-amber-300">
      <Loader2 className="w-3.5 h-3.5 animate-spin" />
      {t('در حال اتصال...', 'Connecting...')}
    </span>
  );
}
