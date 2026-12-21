import { useCallback, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export function useServerTime() {
  const [offsetMs, setOffsetMs] = useState(0);

  const syncTime = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    try {
      const before = Date.now();
      const { data, error } = await supabase.rpc('get_server_time');
      const after = Date.now();
      if (error || !data) return;
      const serverMs = new Date(data as string).getTime();
      const rtt = after - before;
      const estimatedClientNow = before + rtt / 2;
      setOffsetMs(serverMs - estimatedClientNow);
    } catch (err) {
      console.warn('Server time sync failed:', err);
    }
  }, []);

  useEffect(() => {
    syncTime();
  }, [syncTime]);

  const getServerNow = useCallback(() => Date.now() + offsetMs, [offsetMs]);

  return { offsetMs, getServerNow, syncTime };
}
