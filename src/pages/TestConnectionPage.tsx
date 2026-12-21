import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { toPersianDigits } from '../lib/persian';

interface TestResult {
  restLatencyMs: number | null;
  realtimeLatencyMs: number | null;
  status: 'idle' | 'running' | 'done';
  restOk: boolean;
  realtimeOk: boolean;
  message: string;
}

export function TestConnectionPage() {
  const [result, setResult] = useState<TestResult>({
    restLatencyMs: null,
    realtimeLatencyMs: null,
    status: 'idle',
    restOk: false,
    realtimeOk: false,
    message: '',
  });

  const runDiagnostics = async () => {
    if (!isSupabaseConfigured) {
      setResult({
        restLatencyMs: null,
        realtimeLatencyMs: null,
        status: 'done',
        restOk: false,
        realtimeOk: false,
        message: 'متغیرهای محیطی Supabase تنظیم نشده‌اند.',
      });
      return;
    }

    setResult({
      restLatencyMs: null,
      realtimeLatencyMs: null,
      status: 'running',
      restOk: false,
      realtimeOk: false,
      message: 'در حال بررسی اتصال...',
    });

    // 1. REST Latency Test
    let restMs: number | null = null;
    let restOk = false;
    try {
      const t0 = performance.now();
      const { error } = await supabase.rpc('get_server_time');
      restMs = Math.round(performance.now() - t0);
      restOk = !error;
    } catch {
      restOk = false;
    }

    // 2. Realtime Broadcast Round-Trip Test
    let realtimeMs: number | null = null;
    let realtimeOk = false;
    try {
      const channelName = `diag:${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const channel = supabase.channel(channelName, {
        config: { broadcast: { self: true } },
      });

      realtimeMs = await new Promise<number | null>((resolve) => {
        const timeout = window.setTimeout(() => {
          supabase.removeChannel(channel);
          resolve(null);
        }, 6000);

        let sentAt = 0;
        channel
          .on('broadcast', { event: 'ping' }, () => {
            window.clearTimeout(timeout);
            const elapsed = Math.round(performance.now() - sentAt);
            supabase.removeChannel(channel);
            resolve(elapsed);
          })
          .subscribe(async (status) => {
            if (status === 'SUBSCRIBED') {
              sentAt = performance.now();
              await channel.send({ type: 'broadcast', event: 'ping', payload: { ok: true } });
            }
          });
      });

      realtimeOk = realtimeMs !== null;
    } catch {
      realtimeOk = false;
    }

    setResult({
      restLatencyMs: restMs,
      realtimeLatencyMs: realtimeMs,
      status: 'done',
      restOk,
      realtimeOk,
      message:
        restOk && realtimeOk
          ? 'همه چیز عالی است! شبکه برای دورهمی آماده است.'
          : 'در یکی از تست‌ها مشکلی وجود دارد. اینترنت موبایل یا تنظیمات Supabase را بررسی کنید.',
    });
  };

  return (
    <div className="min-h-screen max-w-md mx-auto p-4 space-y-5">
      <div className="flex items-center justify-between pt-2">
        <h1 className="text-xl font-extrabold flex items-center gap-2">
          <Activity className="w-6 h-6 text-sky-400" />
          تست اتصال و تاخیر
        </h1>
        <Link to="/" className="text-sm font-bold text-slate-300 flex items-center gap-1 hover:text-white">
          بازگشت
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="card-panel space-y-4">
        <p className="text-sm text-slate-300 leading-7">
          قبل از شروع مهمونی، با این صفحه سرعت اتصال به دیتابیس و کانال زنده (Realtime) را روی اینترنت موبایل بررسی کنید.
        </p>

        <button
          type="button"
          onClick={runDiagnostics}
          disabled={result.status === 'running'}
          className="btn-touch w-full bg-sky-500 hover:bg-sky-400 text-slate-950"
        >
          {result.status === 'running' ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              در حال تست...
            </>
          ) : (
            'شروع تست اتصال'
          )}
        </button>

        {result.status === 'done' && (
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between rounded-2xl bg-surface-800 p-4 border border-white/10">
              <div className="flex items-center gap-2 font-bold">
                {result.restOk ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-400" />
                )}
                REST / دیتابیس
              </div>
              <span className="font-extrabold text-amber-300 tabular-nums">
                {result.restLatencyMs !== null ? `${toPersianDigits(result.restLatencyMs)} ms` : 'ناموفق'}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-surface-800 p-4 border border-white/10">
              <div className="flex items-center gap-2 font-bold">
                {result.realtimeOk ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-400" />
                )}
                Realtime Broadcast
              </div>
              <span className="font-extrabold text-amber-300 tabular-nums">
                {result.realtimeLatencyMs !== null ? `${toPersianDigits(result.realtimeLatencyMs)} ms` : 'ناموفق'}
              </span>
            </div>

            <div
              className={`rounded-2xl p-3 text-sm font-bold text-center ${
                result.restOk && result.realtimeOk
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                  : 'bg-rose-500/20 text-rose-200 border border-rose-400/40'
              }`}
            >
              {result.message}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
