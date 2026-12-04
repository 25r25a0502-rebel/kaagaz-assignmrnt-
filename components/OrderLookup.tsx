'use client';

import { useState } from 'react';
import Link from 'next/link';
import StatusBadge from './StatusBadge';
import { formatDate, formatMoney } from '@/lib/catalog';
import { STUDIO } from '@/lib/locations';
import type { Order, OrderStatus } from '@/lib/types';

const STATUS_NOTE: Record<OrderStatus, string> = {
  pending_payment: 'This order is waiting for payment.',
  confirmed: 'Confirmed — your order is in the writing queue.',
  writing: 'Being written by hand.',
  ready: 'Ready for collection at your pickup point.',
  collected: 'Collected. Thank you.',
  cancelled: 'This order was cancelled.',
};

export default function OrderLookup() {
  const [query, setQuery] = useState('');
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function lookup(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setOrders(null);

    const value = query.trim();
    if (!value) {
      setError('Enter your mobile number or order number.');
      return;
    }

    setLoading(true);
    try {
      if (value.toUpperCase().startsWith('KZ-')) {
        const res = await fetch(
          `/api/orders/${encodeURIComponent(value.toUpperCase())}`,
          { cache: 'no-store' }
        );
        if (res.status === 404) {
          setError('No order found with that number. Check it and try again.');
          return;
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not load the order.');
        setOrders([data.order]);
        return;
      }

      const digits = value.replace(/\D/g, '').slice(-10);
      if (!/^[6-9]\d{9}$/.test(digits)) {
        setError(
          'Enter the 10-digit mobile number used for the order, or the order number starting with KZ-.'
        );
        return;
      }

      const res = await fetch(`/api/orders?phone=${digits}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load your orders.');
      setOrders(data.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your orders.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <form
        onSubmit={lookup}
        className="mt-8 border border-line bg-cream p-5 sm:p-7"
      >
        <label htmlFor="track-query" className="field-label">
          Mobile number or order number
        </label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            id="track-query"
            className="field"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (error) setError('');
            }}
            placeholder="98765 43210 or KZ-2612-14E33A7B9C"
            autoComplete="tel"
            aria-invalid={Boolean(error)}
            aria-describedby="track-hint"
          />
          <button
            type="submit"
            disabled={loading}
            className="btn-primary shrink-0 !min-h-[46px] sm:w-auto"
          >
            {loading ? 'Checking…' : 'Show status'}
          </button>
        </div>
        <p id="track-hint" className="hint mt-2">
          Use the number you gave when booking, or the order number on your
          receipt.
        </p>
        {error && <p className="field-error">{error}</p>}
      </form>

      {orders && orders.length === 0 && (
        <div className="mt-6 border border-line bg-paper-deep/30 px-5 py-6">
          <p className="font-display text-[20px] text-ink">
            No orders found for that number.
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            Check the number you booked with, or call the studio and we will look
            it up for you.
          </p>
          <a
            href={`tel:${STUDIO.phoneHref}`}
            className="mt-4 inline-block text-[13.5px] font-medium text-forest underline decoration-forest/30 underline-offset-2"
          >
            Call {STUDIO.phone}
          </a>
        </div>
      )}

      {orders && orders.length > 0 && (
        <div className="mt-6">
          <p className="text-[12px] uppercase tracking-[0.13em] text-muted">
            {orders.length === 1 ? '1 order found' : `${orders.length} orders found`}
          </p>
          <ul className="mt-3 space-y-4">
            {orders.map((order) => (
              <li
                key={order.id}
                className="border border-line bg-cream p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-[21px] text-ink">
                      {order.id}
                    </p>
                    <p className="mt-0.5 text-[13px] text-muted">
                      {order.serviceName} · {order.subject}
                    </p>
                  </div>
                  <StatusBadge status={order.status} />
                </div>

                <p className="mt-3 text-[13.5px] text-ink/80">
                  {STATUS_NOTE[order.status]}
                </p>

                <dl className="mt-4 grid gap-x-6 gap-y-3 border-t border-line pt-4 text-[13px] sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.12em] text-muted">
                      Ready by
                    </dt>
                    <dd className="mt-0.5 font-medium text-forest">
                      {formatDate(order.estimatedReady)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.12em] text-muted">
                      Amount
                    </dt>
                    <dd className="mt-0.5 text-ink">
                      {formatMoney(order.payment.amount)}
                      <span className="ml-1 text-muted">
                        {order.payment.status === 'paid'
                          ? '· paid'
                          : '· due at collection'}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.12em] text-muted">
                      Collection
                    </dt>
                    <dd className="mt-0.5 text-ink">
                      {order.collection.locationName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.12em] text-muted">
                      Placed
                    </dt>
                    <dd className="mt-0.5 text-ink">
                      {formatDate(order.createdAt)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <Link
                    href={`/orders/${order.id}`}
                    className="text-[13px] font-medium text-forest underline decoration-forest/30 underline-offset-2"
                  >
                    View full order →
                  </Link>
                  {order.status === 'collected' && (
                    <Link
                      href={`/orders/${order.id}#review`}
                      className="text-[13px] font-medium text-forest underline decoration-forest/30 underline-offset-2"
                    >
                      {order.review ? 'View your review →' : 'Leave a review →'}
                    </Link>
                  )}
                  <a
                    href={`tel:${STUDIO.phoneHref}`}
                    className="text-[13px] text-muted hover:text-forest"
                  >
                    Questions? Call {STUDIO.phone}
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
