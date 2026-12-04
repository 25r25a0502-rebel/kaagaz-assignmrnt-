'use client';

import { useEffect, useState } from 'react';
import type { Availability } from '@/lib/types';
import { formatDate } from '@/lib/catalog';

export default function AvailabilityBadge({
  variant = 'inline',
}: {
  variant?: 'inline' | 'note';
}) {
  const [data, setData] = useState<Availability | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch('/api/availability', { cache: 'no-store' });
        if (!res.ok) throw new Error();
        const json = (await res.json()) as Availability;
        if (alive) {
          setData(json);
          setFailed(false);
        }
      } catch {
        if (alive) setFailed(true);
      }
    };
    load();
    const timer = setInterval(load, 60000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  if (variant === 'note') {
    return (
      <div className="border border-line bg-cream p-4 shadow-paper">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Writing desk</p>
            {!data && !failed && (
              <p className="mt-1.5 text-[13px] text-muted">Checking today&apos;s slots…</p>
            )}
            {failed && (
              <p className="mt-1.5 text-[13px] text-muted">
                Call the studio to check availability.
              </p>
            )}
            {data && (
              <>
                <p className="mt-1.5 font-display text-[20px] text-forest">
                  {data.state === 'open'
                    ? `${data.remaining} of ${data.capacity} slots open`
                    : `All ${data.capacity} slots are taken`}
                </p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                  {data.state === 'open'
                    ? 'Orders are accepted now and worked through in order.'
                    : data.nextSlotAt
                      ? `Next slot expected around ${formatDate(data.nextSlotAt)}.`
                      : 'Call us and we will add you to the waitlist.'}
                </p>
              </>
            )}
          </div>
          <span
            className={`mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full ${
              data?.state === 'open' ? 'bg-forest' : 'bg-clay'
            }`}
            aria-hidden="true"
          />
        </div>
        <div className="mt-3 h-1 w-full bg-line" aria-hidden="true">
          <div
            className="h-1 bg-forest"
            style={{
              width: `${
                data ? (data.remaining / Math.max(data.capacity, 1)) * 100 : 0
              }%`,
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 border border-line bg-cream px-3 py-1.5 text-[12px] font-medium text-ink/75">
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          data?.state === 'open' ? 'bg-forest' : 'bg-clay'
        }`}
        aria-hidden="true"
      />
      {!data && !failed && 'Checking slots…'}
      {failed && 'Call to check slots'}
      {data &&
        (data.state === 'open'
          ? `${data.remaining} of ${data.capacity} writing slots open`
          : 'All slots taken · join the waitlist')}
    </span>
  );
}
