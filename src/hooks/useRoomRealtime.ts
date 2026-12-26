import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Family, Player, Room, Submission } from '../types/game';

export type ConnectionStatus = 'CONNECTING' | 'CONNECTED' | 'RECONNECTING' | 'DISCONNECTED';

interface UseRoomRealtimeResult {
  room: Room | null;
  families: Family[];
  players: Player[];
  submissions: Submission[];
  loading: boolean;
  error: string | null;
  connectionStatus: ConnectionStatus;
  refresh: () => Promise<void>;
  broadcastStateChange: (reason?: string) => Promise<void>;
}

const ROOM_COLUMNS =
  'id,code,language,status,current_game,phase,current_item_id,round_number,timer_ends_at,active_family_id,active_player_id,used_item_ids,round_meta,created_at,updated_at';

const PLAYER_COLUMNS = 'id,room_id,family_id,name,score,is_connected,created_at';

export function useRoomRealtime(roomId: string | null): UseRoomRealtimeResult {
  const [room, setRoom] = useState<Room | null>(null);
  const [families, setFamilies] = useState<Family[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(Boolean(roomId));
  const [error, setError] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('CONNECTING');

  const channelRef = useRef<RealtimeChannel | null>(null);
  const isSubscribedRef = useRef(false);
  const activeRoundKeyRef = useRef<string | undefined>(undefined);

  const fetchSubmissions = useCallback(async (id: string, roundKey?: string) => {
    if (!roundKey) {
      setSubmissions([]);
      return;
    }
    const { data, error: subErr } = await supabase
      .from('submissions')
      .select('id,room_id,round_key,player_id,payload,points_awarded,submitted_at')
      .eq('room_id', id)
      .eq('round_key', roundKey);
    if (!subErr && data) {
      setSubmissions(data as Submission[]);
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!roomId || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    try {
      const [roomRes, famRes, playerRes] = await Promise.all([
        supabase.from('rooms').select(ROOM_COLUMNS).eq('id', roomId).single(),
        supabase.from('families').select('*').eq('room_id', roomId).order('sort_order', { ascending: true }),
        supabase.from('players').select(PLAYER_COLUMNS).eq('room_id', roomId).order('created_at', { ascending: true }),
      ]);

      if (roomRes.error || !roomRes.data) {
        setError('اتاق پیدا نشد یا منقضی شده است.');
        setRoom(null);
        setLoading(false);
        return;
      }

      const nextRoom = roomRes.data as Room;
      setRoom(nextRoom);
      setError(null);
      if (famRes.data) setFamilies(famRes.data as Family[]);
      if (playerRes.data) setPlayers(playerRes.data as Player[]);

      const roundKey = nextRoom.round_meta?.round_key;
      activeRoundKeyRef.current = roundKey;
      await fetchSubmissions(roomId, roundKey);
    } catch (err) {
      console.error('Failed to refresh room state:', err);
      setError('خطا در دریافت اطلاعات اتاق');
    } finally {
      setLoading(false);
    }
  }, [roomId, fetchSubmissions]);

  const broadcastStateChange = useCallback(async (reason = 'state_changed') => {
    const ch = channelRef.current;
    if (!ch) return;
    try {
      await ch.send({
        type: 'broadcast',
        event: 'state_changed',
        payload: { reason, at: Date.now() },
      });
    } catch (err) {
      console.warn('Broadcast send failed:', err);
    }
  }, []);

  useEffect(() => {
    if (!roomId || !isSupabaseConfigured) {
      setLoading(false);
      setRoom(null);
      return;
    }

    setLoading(true);
    setConnectionStatus('CONNECTING');
    refresh();

    const channel = supabase
      .channel(`room:${roomId}`, {
        config: { broadcast: { self: false } },
      })
      .on('broadcast', { event: 'state_changed' }, () => {
        refresh();
      })
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
        () => {
          refresh();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'families', filter: `room_id=eq.${roomId}` },
        () => {
          supabase
            .from('families')
            .select('*')
            .eq('room_id', roomId)
            .order('sort_order', { ascending: true })
            .then(({ data }) => {
              if (data) setFamilies(data as Family[]);
            });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'players', filter: `room_id=eq.${roomId}` },
        () => {
          supabase
            .from('players')
            .select(PLAYER_COLUMNS)
            .eq('room_id', roomId)
            .order('created_at', { ascending: true })
            .then(({ data }) => {
              if (data) setPlayers(data as Player[]);
            });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'submissions', filter: `room_id=eq.${roomId}` },
        () => {
          fetchSubmissions(roomId, activeRoundKeyRef.current);
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          isSubscribedRef.current = true;
          setConnectionStatus('CONNECTED');
        } else if (status === 'TIMED_OUT' || status === 'CHANNEL_ERROR') {
          isSubscribedRef.current = false;
          setConnectionStatus('RECONNECTING');
        } else if (status === 'CLOSED') {
          isSubscribedRef.current = false;
          setConnectionStatus('DISCONNECTED');
        }
      });

    channelRef.current = channel;

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refresh();
      }
    };
    const handleOnline = () => {
      refresh();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('online', handleOnline);

    // Fallback polling when Realtime socket is disconnected or on flaky mobile networks
    const pollId = window.setInterval(() => {
      if (!isSubscribedRef.current && document.visibilityState === 'visible') {
        refresh();
      }
    }, 8000);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('online', handleOnline);
      window.clearInterval(pollId);
      isSubscribedRef.current = false;
      channelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [roomId, refresh, fetchSubmissions]);

  return {
    room,
    families,
    players,
    submissions,
    loading,
    error,
    connectionStatus,
    refresh,
    broadcastStateChange,
  };
}
