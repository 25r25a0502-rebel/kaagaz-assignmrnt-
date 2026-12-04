'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Logo from '@/components/Logo';
import Stars from '@/components/Stars';
import StatusBadge from '@/components/StatusBadge';
import {
  BOOKLET_PLAN_LABELS,
  PROJECT_BINDING_LABELS,
  formatDate,
  formatDateTime,
  formatMoney,
} from '@/lib/catalog';
import { STUDIO } from '@/lib/locations';
import type { Order, OrderStatus } from '@/lib/types';

interface Stats {
  total: number;
  active: number;
  capacity: number;
  remaining: number;
  ready: number;
  pending: number;
  collected: number;
  revenue: number;
  due: number;
}

const FILTERS: Array<{ id: 'all' | OrderStatus; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'writing', label: 'Writing' },
  { id: 'ready', label: 'Ready' },
  { id: 'collected', label: 'Collected' },
  { id: 'cancelled', label: 'Cancelled' },
];

const NEXT_ACTION: Partial<
  Record<OrderStatus, { action: string; label: string }>
> = {
  confirmed: { action: 'start', label: 'Start writing' },
  writing: { action: 'ready', label: 'Mark ready' },
  ready: { action: 'collected', label: 'Mark collected' },
};

export default function AdminDashboard() {
  const [token, setToken] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState<string>('');

  const load = useCallback(
    async (activeToken: string, quiet = false) => {
      if (!quiet) setLoading(true);
      try {
        const res = await fetch('/api/admin/orders', {
          headers: { Authorization: `Bearer ${activeToken}` },
          cache: 'no-store',
        });
        if (res.status === 401) {
          sessionStorage.removeItem('kaagaz_admin_token');
          setToken(null);
          setLoginError('Your session expired. Please sign in again.');
          return;
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not load orders.');
        setOrders(data.orders);
        setStats(data.stats);
        setLastUpdated(new Date().toISOString());
        setError('');
        setSelectedId((current) => {
          if (current && data.orders.some((o: Order) => o.id === current)) {
            return current;
          }
          const needsAction = data.orders.find(
            (o: Order) =>
              o.status === 'pending_payment' ||
              o.status === 'confirmed' ||
              o.status === 'writing' ||
              o.status === 'ready'
          );
          return needsAction?.id ?? data.orders[0]?.id ?? null;
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load orders.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const stored = sessionStorage.getItem('kaagaz_admin_token');
    if (!stored) {
      setChecking(false);
      return;
    }
    (async () => {
      try {
        const res = await fetch('/api/admin/login', {
          headers: { Authorization: `Bearer ${stored}` },
        });
        if (!res.ok) {
          sessionStorage.removeItem('kaagaz_admin_token');
          setChecking(false);
          return;
        }
        setToken(stored);
        await load(stored);
      } finally {
        setChecking(false);
      }
    })();
  }, [load]);

  useEffect(() => {
    if (!token) return;
    const timer = setInterval(() => load(token, true), 30000);
    return () => clearInterval(timer);
  }, [token, load]);

  async function login(event: React.FormEvent) {
    event.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not sign in.');
      sessionStorage.setItem('kaagaz_admin_token', data.token);
      window.dispatchEvent(new Event('kaagaz:auth'));
      setToken(data.token);
      setEmail('');
      setPassword('');
      await load(data.token);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Could not sign in.');
    } finally {
      setLoggingIn(false);
    }
  }

  async function act(id: string, action: string) {
    if (!token) return;
    if (action === 'cancel') {
      const ok = window.confirm(
        'Cancel this order and release its writing slot? This cannot be undone.'
      );
      if (!ok) return;
    }
    setActionId(id);
    setError('');
    try {
      const res = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ id, action }),
      });
      const data = await res.json();
      if (res.status === 401) {
        sessionStorage.removeItem('kaagaz_admin_token');
        setToken(null);
        setLoginError('Your session expired. Please sign in again.');
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Could not update the order.');
      await load(token, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update the order.');
    } finally {
      setActionId(null);
    }
  }

  if (checking) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-line border-t-forest" />
          <p className="mt-3 text-[12.5px] text-muted">Opening the studio desk…</p>
        </div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-paper">
        <div className="border-b border-line">
          <div className="shell flex h-[74px] items-center justify-between">
            <Logo />
            <Link href="/" className="text-[13px] text-muted hover:text-forest">
              ← Back to the site
            </Link>
          </div>
        </div>
        <div className="shell grid gap-12 py-14 lg:grid-cols-2 lg:py-24">
          <div className="max-w-[440px]">
            <p className="eyebrow">Staff only</p>
            <h1 className="display mt-3 text-[38px] text-ink sm:text-[46px]">
              The studio desk.
            </h1>
            <p className="mt-4 text-[14px] leading-relaxed text-muted">
              Orders, writing slots and collection status live here. Sign in
              with the staff email and password. If you are a customer,{' '}
              <Link
                href="/login"
                className="text-forest underline decoration-forest/30 underline-offset-2"
              >
                sign in to your account
              </Link>
              .
            </p>
            <div className="mt-8 border-l-2 border-forest/25 pl-4 text-[12.5px] leading-relaxed text-muted">
              50 writing slots. The queue closes automatically when all 50 are
              taken and reopens when an order is marked ready, collected or
              cancelled.
            </div>
            <p className="mt-5 text-[12.5px] text-muted">
              Customer enquiries:{' '}
              <a
                href={`tel:${STUDIO.phoneHref}`}
                className="text-forest underline decoration-forest/30 underline-offset-2"
              >
                {STUDIO.phone}
              </a>
            </p>
          </div>

          <form
            onSubmit={login}
            className="h-fit max-w-[420px] border border-line bg-cream p-6 sm:p-8 lg:justify-self-end lg:w-full"
          >
            <p className="font-display text-[22px] text-ink">Sign in</p>
            <p className="mt-1 text-[12.5px] text-muted">
              Only the staff email configured in{' '}
              <code className="text-[11.5px]">ADMIN_EMAIL</code> can open this
              desk.
            </p>
            <div className="mt-5">
              <label htmlFor="admin-email" className="field-label">
                Staff email
              </label>
              <input
                id="admin-email"
                type="email"
                className="field"
                autoComplete="username"
                inputMode="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (loginError) setLoginError('');
                }}
                aria-invalid={Boolean(loginError)}
              />
            </div>
            <div className="mt-4">
              <label htmlFor="admin-password" className="field-label">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                className="field"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (loginError) setLoginError('');
                }}
                aria-invalid={Boolean(loginError)}
              />
              {loginError && <p className="field-error">{loginError}</p>}
            </div>
            <button
              type="submit"
              disabled={loggingIn || !email || !password}
              className="btn-primary mt-4 w-full"
            >
              {loggingIn ? 'Signing in…' : 'Open the desk'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const filtered =
    filter === 'all' ? orders : orders.filter((o) => o.status === filter);
  const selected = orders.find((o) => o.id === selectedId) ?? null;
  const action = selected ? NEXT_ACTION[selected.status] : undefined;
  const deadlines = orders
    .filter((o) => o.status === 'confirmed' || o.status === 'writing')
    .map((o) => ({
      order: o,
      hoursLeft: (new Date(o.estimatedReady).getTime() - Date.now()) / 3600000,
    }))
    .filter((item) => item.hoursLeft <= 24)
    .sort((a, b) => a.hoursLeft - b.hoursLeft);

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-line bg-paper/95">
        <div className="shell flex h-[74px] items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Logo compact />
            <span className="hidden h-5 w-px bg-line sm:block" aria-hidden="true" />
            <span className="hidden text-[12px] uppercase tracking-[0.14em] text-muted sm:block">
              Studio desk
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => load(token)}
              disabled={loading}
              className="btn-outline !min-h-[38px] !px-3 !py-1.5 text-[12px]"
            >
              {loading ? 'Refreshing…' : 'Refresh'}
            </button>
            <Link
              href="/"
              className="hidden px-2 text-[12.5px] text-muted hover:text-forest sm:block"
            >
              View site
            </Link>
            <a
              href={`tel:${STUDIO.phoneHref}`}
              className="hidden px-2 text-[12.5px] text-muted hover:text-forest lg:block"
            >
              {STUDIO.phone}
            </a>
            <button
              type="button"
              onClick={() => {
                sessionStorage.removeItem('kaagaz_admin_token');
                window.dispatchEvent(new Event('kaagaz:auth'));
                setToken(null);
                setOrders([]);
                setStats(null);
              }}
              className="text-[12.5px] text-muted underline decoration-line underline-offset-4 hover:text-forest"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="shell py-8 lg:py-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Today at the desk</p>
            <h1 className="display mt-2 text-[32px] text-ink sm:text-[38px]">
              Orders &amp; writing slots
            </h1>
          </div>
          <p className="text-[11.5px] text-muted">
            {lastUpdated ? `Updated ${formatDateTime(lastUpdated)}` : 'Loading…'}
            <span className="mx-2">·</span>
            Auto-refreshes every 30s
          </p>
        </div>

        {error && (
          <div role="alert" className="mt-5 border border-[#d8b4ab] bg-[#f7e8e4] px-4 py-3 text-[13px] text-[#7d2f24]">
            {error}
          </div>
        )}

        {stats && (
          <div className="mt-6 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-3 lg:grid-cols-6">
            <Stat label="Writing slots" value={`${stats.active} / ${stats.capacity}`}>
              <div className="mt-2 h-1 w-full bg-line" aria-hidden="true">
                <div
                  className="h-1 bg-forest"
                  style={{
                    width: `${Math.min(
                      100,
                      (stats.active / Math.max(stats.capacity, 1)) * 100
                    )}%`,
                  }}
                />
              </div>
              <p className="mt-1 text-[10.5px] text-muted">
                {stats.remaining} open
              </p>
            </Stat>
            <Stat label="Payment due" value={String(stats.pending)} />
            <Stat label="Ready for pickup" value={String(stats.ready)} />
            <Stat label="Collected" value={String(stats.collected)} />
            <Stat label="Collected revenue" value={formatMoney(stats.revenue)} />
            <Stat label="Due at counter" value={formatMoney(stats.due)} />
          </div>
        )}

        {deadlines.length > 0 && (
          <section className="mt-6 border border-[#d8b4ab] bg-[#f7e8e4]">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#d8b4ab]/70 px-4 py-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7d2f24]">
                  Deadline reminder
                </p>
                <p className="mt-0.5 text-[13px] text-[#7d2f24]">
                  {deadlines.length}{' '}
                  {deadlines.length === 1 ? 'order is' : 'orders are'} due
                  within 24 hours.
                </p>
              </div>
              <p className="text-[11.5px] text-[#7d2f24]/75">
                Check the writing desk and call the customer if anything is
                running late.
              </p>
            </div>
            <ul className="divide-y divide-[#d8b4ab]/50">
              {deadlines.map(({ order, hoursLeft }) => (
                <li
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div>
                    <p className="font-mono text-[11.5px] text-[#7d2f24]">
                      {order.id}
                    </p>
                    <p className="text-[13px] font-medium text-ink">
                      {order.customer.name} · {order.serviceName}
                    </p>
                    <p className="text-[11.5px] text-muted">
                      {order.subject} · ready {formatDateTime(order.estimatedReady)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11.5px] font-medium text-[#7d2f24]">
                      {hoursLeft < 0
                        ? `Overdue by ${Math.ceil(Math.abs(hoursLeft))}h`
                        : hoursLeft < 1
                          ? 'Due in under an hour'
                          : `Due in ${Math.ceil(hoursLeft)}h`}
                    </span>
                    <a
                      href={`tel:${order.customer.phone}`}
                      className="border border-[#7d2f24]/30 px-2.5 py-1 text-[11px] text-[#7d2f24] hover:bg-[#7d2f24] hover:text-cream"
                    >
                      Call
                    </a>
                    <button
                      type="button"
                      onClick={() => setSelectedId(order.id)}
                      className="border border-[#7d2f24]/30 px-2.5 py-1 text-[11px] text-[#7d2f24] hover:bg-[#7d2f24] hover:text-cream"
                    >
                      Open
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-8 flex flex-wrap gap-2 border-b border-line pb-3">
          {FILTERS.map((f) => {
            const count =
              f.id === 'all'
                ? orders.length
                : orders.filter((o) => o.status === f.id).length;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`border px-3 py-1.5 text-[12px] transition-colors ${
                  filter === f.id
                    ? 'border-forest bg-forest text-cream'
                    : 'border-line bg-cream text-ink/70 hover:border-ink/30'
                }`}
              >
                {f.label}{' '}
                <span
                  className={
                    filter === f.id ? 'text-cream/60' : 'text-muted/70'
                  }
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div>
            {loading && orders.length === 0 && (
              <div className="space-y-2">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="animate-pulse border border-line bg-cream p-4"
                  >
                    <div className="h-3 w-28 bg-line/70" />
                    <div className="mt-2 h-4 w-52 bg-line/60" />
                  </div>
                ))}
              </div>
            )}

            {!loading && filtered.length === 0 && (
              <div className="border border-dashed border-line px-6 py-14 text-center">
                <p className="font-display text-[24px] text-ink">
                  {orders.length === 0
                    ? 'No orders yet.'
                    : 'Nothing in this status.'}
                </p>
                <p className="mx-auto mt-2 max-w-sm text-[12.5px] leading-relaxed text-muted">
                  {orders.length === 0
                    ? 'When a customer places an order, it will appear here with the full brief and collection details.'
                    : 'Choose another filter to see the rest of the queue.'}
                </p>
                {orders.length === 0 && (
                  <Link href="/book" className="btn-outline mt-5">
                    Open the order form
                  </Link>
                )}
              </div>
            )}

            {filtered.length > 0 && (
              <div className="hidden border border-line bg-cream md:block">
                <table className="w-full text-left text-[12.5px]">
                  <thead>
                    <tr className="border-b border-line text-[10px] uppercase tracking-[0.1em] text-muted">
                      <th className="px-4 py-3 font-medium">Order</th>
                      <th className="px-4 py-3 font-medium">Brief</th>
                      <th className="px-4 py-3 font-medium">Ready</th>
                      <th className="px-4 py-3 text-right font-medium">Amount</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">
                        <span className="sr-only">Action</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((o) => {
                      const next = NEXT_ACTION[o.status];
                      return (
                        <tr
                          key={o.id}
                          className={`border-b border-line/70 last:border-b-0 ${
                            selectedId === o.id
                              ? 'bg-paper-deep/50'
                              : 'hover:bg-paper-deep/25'
                          }`}
                        >
                          <td className="px-4 py-3 align-top">
                            <button
                              type="button"
                              onClick={() => setSelectedId(o.id)}
                              className="text-left"
                            >
                              <span className="font-mono text-[11.5px] text-forest">
                                {o.id}
                              </span>
                              <span className="mt-0.5 block font-medium text-ink">
                                {o.customer.name}
                              </span>
                              <span className="block text-[11px] text-muted">
                                {o.customer.phone}
                              </span>
                            </button>
                          </td>
                          <td className="px-4 py-3 align-top">
                            <button
                              type="button"
                              onClick={() => setSelectedId(o.id)}
                              className="text-left"
                            >
                              <span className="block text-ink/85">
                                {o.serviceName}
                              </span>
                              <span className="block text-[11px] text-muted">
                                {o.serviceId === 'project-reports'
                                  ? o.pricing.projectBinding
                                    ? PROJECT_BINDING_LABELS[o.pricing.projectBinding]
                                    : 'Whole document'
                                  : o.pricing.writingSurface === 'booklet'
                                    ? `${o.pricing.booklets ?? 1} ${
                                        (o.pricing.booklets ?? 1) === 1
                                          ? 'booklet'
                                          : 'booklets'
                                      }`
                                    : `${o.pages} pages`}{' '}
                                · {o.subject}
                              </span>
                            </button>
                          </td>
                          <td className="px-4 py-3 align-top text-[12px] text-ink/70">
                            {formatDate(o.estimatedReady)}
                          </td>
                          <td className="px-4 py-3 text-right align-top">
                            <span className="font-display text-[16px] text-ink">
                              {formatMoney(o.payment.amount)}
                            </span>
                            <span className="block text-[10.5px] text-muted">
                              {o.payment.method === 'online'
                                ? 'Online'
                                : 'At counter'}
                            </span>
                          </td>
                          <td className="px-4 py-3 align-top">
                            <StatusBadge status={o.status} size="sm" />
                          </td>
                          <td className="px-4 py-3 text-right align-top">
                            {next ? (
                              <button
                                type="button"
                                onClick={() => act(o.id, next.action)}
                                disabled={actionId === o.id}
                                className="whitespace-nowrap border border-forest/30 px-2.5 py-1 text-[11px] text-forest hover:bg-forest hover:text-cream disabled:opacity-50"
                              >
                                {actionId === o.id ? 'Saving…' : next.label}
                              </button>
                            ) : o.status === 'pending_payment' ? (
                              <button
                                type="button"
                                onClick={() => act(o.id, 'mark-paid')}
                                disabled={actionId === o.id}
                                className="whitespace-nowrap border border-forest/30 px-2.5 py-1 text-[11px] text-forest hover:bg-forest hover:text-cream disabled:opacity-50"
                              >
                                Mark paid
                              </button>
                            ) : (
                              <span className="text-[11px] text-muted">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {filtered.length > 0 && (
              <div className="space-y-2 md:hidden">
                {filtered.map((o) => {
                  const next = NEXT_ACTION[o.status];
                  return (
                    <article
                      key={o.id}
                      className={`border p-4 ${
                        selectedId === o.id
                          ? 'border-forest/40 bg-cream'
                          : 'border-line bg-cream'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedId(o.id)}
                        className="w-full text-left"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-mono text-[11px] text-forest">
                            {o.id}
                          </span>
                          <StatusBadge status={o.status} size="sm" />
                        </div>
                        <p className="mt-2 font-display text-[18px] text-ink">
                          {o.serviceName}
                        </p>
                        <p className="text-[12px] text-muted">
                          {o.customer.name} ·{' '}
                          {o.serviceId === 'project-reports'
                            ? o.pricing.projectBinding
                              ? PROJECT_BINDING_LABELS[o.pricing.projectBinding]
                              : 'whole document'
                            : o.pricing.writingSurface === 'booklet'
                              ? `${o.pricing.booklets ?? 1} ${
                                  (o.pricing.booklets ?? 1) === 1
                                    ? 'booklet'
                                    : 'booklets'
                                }`
                              : `${o.pages} pages`}{' '}
                          · {o.subject}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[12px]">
                          <span className="text-muted">
                            Ready {formatDate(o.estimatedReady)}
                          </span>
                          <span className="font-medium">
                            {formatMoney(o.payment.amount)}
                          </span>
                        </div>
                      </button>
                      {next && (
                        <button
                          type="button"
                          onClick={() => act(o.id, next.action)}
                          disabled={actionId === o.id}
                          className="btn-outline mt-3 w-full !min-h-[38px] !py-1.5 text-[12px]"
                        >
                          {actionId === o.id ? 'Saving…' : next.label}
                        </button>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          <aside>
            <div className="sticky top-6 border border-line bg-cream">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <p className="eyebrow">Selected order</p>
                {selected && (
                  <span className="font-mono text-[11px] text-muted">
                    {selected.id}
                  </span>
                )}
              </div>

              {!selected ? (
                <div className="px-5 py-10 text-center">
                  <p className="text-[13px] text-muted">
                    Select an order to see the brief, contact details and
                    available actions.
                  </p>
                </div>
              ) : (
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-[21px] leading-tight text-ink">
                        {selected.customer.name}
                      </p>
                      <p className="mt-0.5 text-[12px] text-muted">
                        {selected.customer.phone}
                      </p>
                    </div>
                    <StatusBadge status={selected.status} size="sm" />
                  </div>

                  <dl className="mt-4 space-y-2.5 border-t border-line pt-3 text-[12px]">
                    <Row label="Service" value={selected.serviceName} />
                    <Row
                      label={
                        selected.serviceId === 'project-reports'
                          ? 'Project title'
                          : 'Subject'
                      }
                      value={selected.subject}
                    />
                    {selected.serviceId === 'project-reports' ? (
                      <>
                        <Row
                          label="Binding"
                          value={
                            selected.pricing.projectBinding
                              ? PROJECT_BINDING_LABELS[
                                  selected.pricing.projectBinding
                                ]
                              : 'Whole document'
                          }
                        />
                        <Row label="Report text" value="Included" />
                      </>
                    ) : (
                      <>
                        <Row
                          label={
                            selected.pricing.writingSurface === 'booklet'
                              ? 'Booklets'
                              : 'Pages'
                          }
                          value={String(
                            selected.pricing.writingSurface === 'booklet'
                              ? selected.pricing.booklets ?? 1
                              : selected.pages
                          )}
                        />
                        <Row
                          label="Language / style"
                          value={`${selected.language} · ${selected.style}`}
                        />
                        <Row
                          label={
                            selected.pricing.writingSurface ? 'Writing on' : 'Speed'
                          }
                          value={
                            selected.pricing.writingSurface === 'booklet'
                              ? `Your booklet · ${BOOKLET_PLAN_LABELS[selected.pricing.bookletPlan ?? '3-day']}`
                              : selected.pricing.writingSurface === 'paper'
                                ? `Kaagaz paper · ${selected.pricing.sheets} ${
                                    selected.pricing.sheets === 1 ? 'sheet' : 'sheets'
                                  }`
                                : selected.urgency === 'express'
                                  ? 'Express'
                                  : 'Standard'
                          }
                        />
                      </>
                    )}
                    <Row
                      label="Ready by"
                      value={formatDate(selected.estimatedReady)}
                    />
                    <Row
                      label="Collection"
                      value={
                        selected.collection.method === 'studio'
                          ? selected.collection.locationName
                          : 'Doorstep'
                      }
                    />
                    <Row
                      label="Payment"
                      value={
                        selected.payment.status === 'paid'
                          ? 'Paid'
                          : selected.payment.status === 'due'
                            ? 'Due at counter'
                            : 'Pending'
                      }
                    />
                    <Row
                      label="Amount"
                      value={formatMoney(selected.payment.amount)}
                    />
                  </dl>

                  <div className="mt-3 border-t border-line pt-3">
                    <p className="text-[10px] uppercase tracking-[0.12em] text-muted">
                      Topic / reference
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-[12px] leading-relaxed text-ink/75">
                      {selected.topic}
                    </p>
                    {selected.notes && (
                      <>
                        <p className="mt-2 text-[10px] uppercase tracking-[0.12em] text-muted">
                          Notes
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-[12px] leading-relaxed text-ink/75">
                          {selected.notes}
                        </p>
                      </>
                    )}
                    {selected.review && (
                      <>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <p className="text-[10px] uppercase tracking-[0.12em] text-muted">
                            Customer review
                          </p>
                          <Stars
                            rating={selected.review.rating}
                            className="text-[14px]"
                          />
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-[12px] leading-relaxed text-ink/75">
                          {selected.review.message}
                        </p>
                        <p className="mt-1 text-[10.5px] text-muted">
                          {formatDateTime(selected.review.createdAt)}
                        </p>
                      </>
                    )}
                    {selected.collection.address && (
                      <>
                        <p className="mt-2 text-[10px] uppercase tracking-[0.12em] text-muted">
                          Address
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-[12px] leading-relaxed text-ink/75">
                          {selected.collection.address}
                        </p>
                      </>
                    )}
                  </div>

                  <div className="mt-4 flex gap-2 border-t border-line pt-3">
                    <a
                      href={`tel:${selected.customer.phone}`}
                      className="btn-outline flex-1 !min-h-[36px] !px-2 !py-1.5 text-[11.5px]"
                    >
                      Call
                    </a>
                    <a
                      href={`mailto:${selected.customer.email}?subject=Order ${selected.id}`}
                      className="btn-outline flex-1 !min-h-[36px] !px-2 !py-1.5 text-[11.5px]"
                    >
                      Email
                    </a>
                    <Link
                      href={`/orders/${selected.id}`}
                      className="btn-outline flex-1 !min-h-[36px] !px-2 !py-1.5 text-[11.5px]"
                    >
                      View
                    </Link>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-line pt-3">
                    {action && (
                      <button
                        type="button"
                        onClick={() => act(selected.id, action.action)}
                        disabled={actionId === selected.id}
                        className="btn-primary w-full !min-h-[40px] !py-2 text-[12.5px]"
                      >
                        {actionId === selected.id
                          ? 'Saving…'
                          : action.label}
                      </button>
                    )}
                    {selected.status === 'pending_payment' && (
                      <button
                        type="button"
                        onClick={() => act(selected.id, 'mark-paid')}
                        disabled={actionId === selected.id}
                        className="btn-primary w-full !min-h-[40px] !py-2 text-[12.5px]"
                      >
                        {actionId === selected.id
                          ? 'Saving…'
                          : 'Mark payment received'}
                      </button>
                    )}
                    {selected.status !== 'collected' &&
                      selected.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => act(selected.id, 'cancel')}
                          disabled={actionId === selected.id}
                          className="btn-ghost w-full !min-h-[34px] !py-1 text-[11.5px] text-[#8f3226] hover:bg-[#f7e8e4]"
                        >
                          Cancel &amp; release slot
                        </button>
                      )}
                  </div>

                  <div className="mt-4 border-t border-line pt-3">
                    <p className="text-[10px] uppercase tracking-[0.12em] text-muted">
                      History
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {selected.history
                        .slice()
                        .reverse()
                        .slice(0, 4)
                        .map((h, i) => (
                          <li
                            key={`${h.status}-${i}`}
                            className="flex justify-between gap-3 text-[11px] text-muted"
                          >
                            <span className="capitalize text-ink/70">
                              {h.status.replace('_', ' ')}
                            </span>
                            <span>{formatDateTime(h.at)}</span>
                          </li>
                        ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

function Stat({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="bg-cream px-4 py-3.5">
      <p className="text-[10px] uppercase tracking-[0.12em] text-muted">
        {label}
      </p>
      <p className="mt-1 font-display text-[20px] leading-none text-ink">
        {value}
      </p>
      {children}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right text-ink/80">{value}</dd>
    </div>
  );
}
