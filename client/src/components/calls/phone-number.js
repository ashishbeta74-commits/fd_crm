'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, Copy, Mic, MicOff } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

const key10 = (p) => {
  const d = String(p || '').replace(/\D/g, '');
  return d.length >= 10 ? d.slice(-10) : '';
};
const PROVIDER = { ringcentral: 'RingCentral', zoom: 'Zoom', vonage: 'Vonage' };
const SHORT = { ringcentral: 'RC', zoom: 'Zoom', vonage: 'Vonage' };

// Every phone on a page asks for its call summary; the asks made in the same moment go out as one request.
let batch = null;
function summaryFor(key) {
  if (!batch) {
    const b = { keys: new Set() };
    b.promise = new Promise((resolve, reject) => setTimeout(() => (batch === b && (batch = null), api.calls.summary([...b.keys]).then(resolve, reject)), 30));
    batch = b;
  }
  batch.keys.add(key);
  return batch.promise.then((all) => all[key] || null);
}

/** Which phone systems have called this number, and whether any call was recorded. Nothing when never called. */
function CallBadge({ phone }) {
  const key = key10(phone);
  const { data } = useQuery({ queryKey: ['callSummary', key], queryFn: () => summaryFor(key), enabled: Boolean(key), staleTime: 5 * 60_000 });
  if (!data) return null;
  const recorded = data.recorded > 0;
  const Rec = recorded ? Mic : MicOff;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex shrink-0 items-center gap-1 rounded border px-1 text-[11px] leading-5 text-muted-foreground" tabIndex={0}>
          {data.providers.map((p) => SHORT[p] || p).join(' · ')}
          <Rec className={cn('size-3', recorded ? 'text-emerald-600' : 'opacity-60')} aria-label={recorded ? 'Recording available' : 'No recording'} />
        </span>
      </TooltipTrigger>
      <TooltipContent suppressHydrationWarning>
        Called {data.calls}× on {data.providers.map((p) => PROVIDER[p] || p).join(', ')} · last {formatDateTime(data.last)}
        <br />
        {recorded ? `${data.recorded} recording${data.recorded === 1 ? '' : 's'} available — open the profile to play` : 'No recording'}
      </TooltipContent>
    </Tooltip>
  );
}

function CopyPhone({ value }) {
  const [done, setDone] = useState(false);
  const copy = async (e) => {
    e.preventDefault();
    e.stopPropagation(); // rows open their profile on click
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch {
      toast.error('Could not copy');
    }
  };
  return (
    <button type="button" onClick={copy} className="inline-flex size-6 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={`Copy ${value}`} title="Copy number">
      {done ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
    </button>
  );
}

/** A phone number: tap to call, a copy button, and which phone system called it (with / without recording). */
export function PhoneNumber({ value, className, icon = null }) {
  const v = String(value || '').trim();
  if (!v) return null;
  return (
    <span className="inline-flex max-w-full items-center gap-1">
      <a href={`tel:${v.replace(/[^\d+]/g, '')}`} onClick={(e) => e.stopPropagation()} className={cn('inline-flex items-center gap-1 whitespace-nowrap hover:underline', className)}>
        {icon}
        {v}
      </a>
      <CopyPhone value={v} />
      <CallBadge phone={v} />
    </span>
  );
}
