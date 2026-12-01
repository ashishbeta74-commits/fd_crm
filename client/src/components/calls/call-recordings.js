'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, PhoneIncoming, PhoneOutgoing, Play, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { ApiError, api, getToken } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { Button } from '@/components/ui/button';

const digits = (p) => String(p || '').replace(/\D/g, '');
const mmss = (s) => `${Math.floor((s || 0) / 60)}:${String((s || 0) % 60).padStart(2, '0')}`;
const PROVIDER = { ringcentral: 'RingCentral', zoom: 'Zoom', vonage: 'Vonage' };

/** The audio is fetched with the sign-in token (an <audio src> cannot send it), then played from memory. */
async function loadAudio(id) {
  const token = getToken();
  const res = await fetch(api.calls.audioUrl(id), { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) {
    let message = `${res.status} ${res.statusText}`;
    try {
      message = (await res.json()).error || message;
    } catch {}
    throw new ApiError(res.status, message);
  }
  return URL.createObjectURL(await res.blob());
}

function CallRow({ call }) {
  const [src, setSrc] = useState('');
  const [loading, setLoading] = useState(false);
  const Icon = call.direction === 'outbound' ? PhoneOutgoing : PhoneIncoming;
  const other = call.direction === 'outbound' ? call.to : call.from;
  const play = async () => {
    setLoading(true);
    try {
      setSrc(await loadAudio(call._id));
    } catch (err) {
      toast.error(err?.message || 'Could not load the recording');
    } finally {
      setLoading(false);
    }
  };
  return (
    <li className="grid gap-2 py-2.5 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <Icon className="size-4 text-muted-foreground" aria-label={call.direction === 'outbound' ? 'Outgoing call' : 'Incoming call'} />
        <span className="font-medium" suppressHydrationWarning>
          {formatDateTime(call.startedAt)}
        </span>
        <span className="text-muted-foreground tabular-nums">{mmss(call.duration)}</span>
        <span className="rounded border px-1.5 text-xs text-muted-foreground">{PROVIDER[call.provider] || call.provider}</span>
        <span className="min-w-0 truncate text-xs text-muted-foreground">
          {[call.agent, other, call.result && call.result !== 'Accepted' && call.result !== 'Call connected' ? call.result : ''].filter(Boolean).join(' · ')}
        </span>
        {!call.recorded ? (
          <span className="ml-auto text-xs text-muted-foreground">No recording</span>
        ) : src ? null : (
          <Button type="button" size="sm" variant="outline" className="ml-auto h-8" onClick={play} disabled={loading}>
            {loading ? <Loader2 className="animate-spin" /> : <Play />} Play
          </Button>
        )}
      </div>
      {src ? <audio controls autoPlay src={src} className="h-9 w-full" /> : null}
    </li>
  );
}

/**
 * Recorded calls with any of `phones`, from whichever phone system made them (RingCentral, Zoom, Vonage).
 * Used on every profile: contacts, sheet rows (BMC Price Checks, enquiries, ...), email evaluation rows.
 */
export function CallRecordings({ phones = [], heading = true }) {
  const list = [...new Set(phones.map(digits).filter((d) => d.length >= 10))];
  const qc = useQueryClient();
  const queryKey = ['calls', list.join(',')];
  const { data, isPending, isError } = useQuery({ queryKey, queryFn: () => api.calls.list(list.join(',')), enabled: list.length > 0 });
  const sync = useMutation({
    mutationFn: api.calls.sync,
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['calls'] }), qc.invalidateQueries({ queryKey: ['callSummary'] })]),
    onError: (err) => toast.error(err?.message || 'Could not check for new recordings'),
  });
  const connected = (data?.providers || []).filter((p) => p.configured);
  const failing = connected.filter((p) => p.lastError);

  let body;
  if (!list.length) body = <p className="text-sm text-muted-foreground">No phone number on this profile yet.</p>;
  else if (isPending) body = <p className="text-sm text-muted-foreground">Loading calls…</p>;
  else if (isError) body = <p className="text-sm text-destructive">Could not load the calls.</p>;
  else if (!connected.length) body = <p className="text-sm text-muted-foreground">Call recording is not connected yet: the RingCentral, Zoom and Vonage keys go on the server.</p>;
  else if (!data.calls.length) body = <p className="text-sm text-muted-foreground">No calls with this number yet.</p>;
  else
    body = (
      <ul className="divide-y">
        {data.calls.map((c) => (
          <CallRow key={c._id} call={c} />
        ))}
      </ul>
    );

  return (
    <section className="grid gap-2">
      <div className="flex items-center gap-2">
        {heading ? <h3 className="text-sm font-semibold">Calls &amp; recordings</h3> : null}
        {connected.length && list.length ? (
          <Button type="button" size="sm" variant="ghost" className="ml-auto h-8" onClick={() => sync.mutate()} disabled={sync.isPending}>
            {sync.isPending ? <Loader2 className="animate-spin" /> : <RefreshCw />} Check for new
          </Button>
        ) : null}
      </div>
      {body}
      {failing.length ? <p className="text-xs text-destructive">{failing.map((p) => `${p.label}: ${p.lastError}`).join(' · ')}</p> : null}
    </section>
  );
}
