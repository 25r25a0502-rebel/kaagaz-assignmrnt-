import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import StatusBadge from '@/components/StatusBadge';
import PrintButton from '@/components/PrintButton';
import ReviewForm from '@/components/ReviewForm';
import Stars from '@/components/Stars';
import { getOrder } from '@/lib/store';
import { getSessionUser } from '@/lib/auth';
import { canSeeFullOrder, maskOrder } from '@/lib/privacy';
import { getLocation, STUDIO } from '@/lib/locations';
import {
  BOOKLET_PLAN_LABELS,
  PROJECT_BINDING_LABELS,
  formatDate,
  formatDateTime,
  formatMoney,
} from '@/lib/catalog';
import type { Order, OrderStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Order details',
  robots: { index: false },
};

const STATUS_COPY: Record<OrderStatus, string> = {
  pending_payment:
    'The slot is held, but payment has not been confirmed yet. Call the studio and we will check it for you.',
  confirmed:
    'Your order is in the writing queue. We will message you when it moves to the desk.',
  writing:
    'Your pages are being written by hand. The ready date below is the date we are working to.',
  ready:
    'Your pages are ready. Please call us to confirm the pickup time at your chosen stop.',
  collected:
    'Collected. Thank you — we hope the pages are exactly what you needed.',
  cancelled:
    'This order was cancelled, and the slot has been released for someone else.',
};

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const record = await getOrder(decodeURIComponent(id));
  if (!record) notFound();

  const viewer = await getSessionUser();
  const order = canSeeFullOrder(record, viewer) ? record : maskOrder(record);

  const isNew = query?.new === '1';
  const isProject = order.serviceId === 'project-reports';
  const projectBindingLabel = order.pricing.projectBinding
    ? PROJECT_BINDING_LABELS[order.pricing.projectBinding]
    : 'Whole document';
  const location =
    order.collection.method === 'studio'
      ? getLocation(order.collection.locationId)
      : undefined;

  return (
    <>
      <SiteHeader />
      <main id="main">
        <div className="shell py-8 lg:py-12">
          <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted no-print">
            <Link href="/" className="hover:text-forest">
              Kaagaz
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/orders" className="hover:text-forest">
              Orders
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-mono text-ink">{order.id}</span>
          </div>

          {isNew && (
            <div className="mt-6 border border-forest/25 bg-forest/[0.055] p-5 sm:p-6">
              <div className="flex items-start gap-4">
                <span
                  className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-forest/30 text-[15px] text-forest"
                  aria-hidden="true"
                >
                  ✓
                </span>
                <div>
                  <p className="font-display text-[22px] leading-tight text-forest">
                    {order.payment.status === 'paid'
                      ? 'Payment received. Your slot is confirmed.'
                      : 'Order placed. Your slot is confirmed.'}
                  </p>
                  <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-ink/70">
                    Save the order number{' '}
                    <strong className="font-mono font-semibold text-ink">
                      {order.id}
                    </strong>
                    . You can find this page again with the order number, or
                    call{' '}
                    <a
                      href={`tel:${STUDIO.phoneHref}`}
                      className="text-forest underline decoration-forest/30 underline-offset-2"
                    >
                      {STUDIO.phone}
                    </a>{' '}
                    and we will track it for you.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="eyebrow">Order</p>
              <h1 className="display mt-2 text-[34px] text-ink sm:text-[42px]">
                {order.id}
              </h1>
              <p className="mt-1.5 text-[13px] text-muted">
                Placed {formatDateTime(order.createdAt)} · {order.serviceName}
              </p>
            </div>
            <div className="flex flex-col items-start gap-2 sm:items-end">
              <StatusBadge status={order.status} />
              <p className="max-w-[300px] text-[12px] leading-relaxed text-muted sm:text-right">
                {STATUS_COPY[order.status]}
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_360px] lg:gap-14">
            <div className="space-y-9">
              {order.status === 'pending_payment' && (
                <div className="border border-[#d8b4ab] bg-[#f7e8e4] p-4">
                  <p className="text-[13.5px] font-medium text-[#7d2f24]">
                    This order is not confirmed yet.
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[#7d2f24]/80">
                    Call the studio on the number below with this order number
                    and we will check the desk for you.
                  </p>
                </div>
              )}

              {order.status === 'ready' && (
                <div className="border border-forest/25 bg-forest/[0.055] p-4">
                  <p className="text-[13.5px] font-medium text-forest">
                    Ready to collect
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-ink/70">
                    {order.collection.method === 'studio'
                      ? `${location?.area} — ${location?.landmark}. ${location?.hours}.`
                      : 'Our runner will contact you to arrange the doorstep return.'}
                  </p>
                </div>
              )}

              {order.status === 'collected' && (
                <section
                  id="review"
                  aria-labelledby="review-heading"
                  className="scroll-mt-24 border border-forest/25 bg-forest/[0.045] p-5"
                >
                  {order.review ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2
                          id="review-heading"
                          className="font-display text-[21px] text-ink"
                        >
                          Your review
                        </h2>
                        <Stars
                          rating={order.review.rating}
                          className="text-[20px]"
                        />
                      </div>
                      <p className="mt-1 text-[12.5px] text-muted">
                        Posted {formatDate(order.review.createdAt)} · thank you
                        for helping the next customer.
                      </p>
                      <p className="mt-3 whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink/80">
                        {order.review.message}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="eyebrow">Completed order</p>
                      <h2
                        id="review-heading"
                        className="mt-1 font-display text-[24px] text-ink"
                      >
                        How were your pages?
                      </h2>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                        Add a star rating and a short message. It will appear on
                        the homepage with your first name.
                      </p>
                      <ReviewForm orderId={order.id} />
                    </>
                  )}
                </section>
              )}

              <section aria-labelledby="brief-heading">
                <h2
                  id="brief-heading"
                  className="border-b border-line pb-2 font-display text-[21px] text-ink"
                >
                  The brief
                </h2>
                <dl className="mt-4 grid gap-x-8 gap-y-4 text-[13.5px] sm:grid-cols-2">
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.13em] text-muted">
                      Service
                    </dt>
                    <dd className="mt-0.5 text-ink">{order.serviceName}</dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.13em] text-muted">
                      {isProject ? 'Project title' : 'Subject'}
                    </dt>
                    <dd className="mt-0.5 text-ink">{order.subject}</dd>
                  </div>
                  {isProject && (
                    <div>
                      <dt className="text-[10.5px] uppercase tracking-[0.13em] text-muted">
                        Binding
                      </dt>
                      <dd className="mt-0.5 text-ink">{projectBindingLabel}</dd>
                    </div>
                  )}
                  {!isProject && (
                    <>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.13em] text-muted">
                      {order.pricing.writingSurface === 'booklet'
                        ? 'Booklets'
                        : 'Pages'}
                    </dt>
                    <dd className="mt-0.5 text-ink">
                      {order.pricing.writingSurface === 'booklet'
                        ? order.pricing.booklets
                        : order.pages}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.13em] text-muted">
                      Language &amp; style
                    </dt>
                    <dd className="mt-0.5 text-ink">
                      {order.language} · {order.style}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.13em] text-muted">
                      {order.pricing.writingSurface ? 'Writing on' : 'Speed'}
                    </dt>
                    <dd className="mt-0.5 text-ink">
                      {order.pricing.writingSurface === 'booklet'
                        ? `Your booklet · ${BOOKLET_PLAN_LABELS[order.pricing.bookletPlan ?? '3-day']}`
                        : order.pricing.writingSurface === 'paper'
                          ? `Kaagaz paper · ${order.pricing.sheets} ${
                              order.pricing.sheets === 1 ? 'sheet' : 'sheets'
                            }`
                          : order.urgency === 'express'
                            ? 'Express (+25%)'
                            : 'Standard'}
                    </dd>
                  </div>
                    </>
                  )}
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.13em] text-muted">
                      Ready by
                    </dt>
                    <dd className="mt-0.5 font-medium text-forest">
                      {formatDate(order.estimatedReady)}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[10.5px] uppercase tracking-[0.13em] text-muted">
                      Topic / reference
                    </dt>
                    <dd className="mt-1 whitespace-pre-wrap leading-relaxed text-ink/80">
                      {order.topic}
                    </dd>
                  </div>
                  {order.notes && (
                    <div className="sm:col-span-2">
                      <dt className="text-[10.5px] uppercase tracking-[0.13em] text-muted">
                        Format notes
                      </dt>
                      <dd className="mt-1 whitespace-pre-wrap leading-relaxed text-ink/80">
                        {order.notes}
                      </dd>
                    </div>
                  )}
                </dl>
              </section>

              <section aria-labelledby="collection-heading">
                <h2
                  id="collection-heading"
                  className="border-b border-line pb-2 font-display text-[21px] text-ink"
                >
                  Collection
                </h2>
                <div className="mt-4 text-[13.5px]">
                  <p className="font-medium text-ink">
                    {order.collection.method === 'studio'
                      ? `Studio pickup — ${order.collection.locationName}`
                      : 'Doorstep pickup and return'}
                  </p>
                  {order.collection.method === 'studio' && location ? (
                    <>
                      <p className="mt-1 text-ink/70">{location.landmark}</p>
                      <p className="mt-1 text-forest">{location.hours}</p>
                      <p className="mt-1 text-[12px] text-muted">
                        {location.note}
                      </p>
                    </>
                  ) : (
                    <p className="mt-1 whitespace-pre-wrap text-ink/70">
                      {order.collection.address}
                    </p>
                  )}
                  <p className="mt-3 text-[12px] text-muted">
                    Bring or quote the order number. Pages are kept in a sealed
                    folder under this number.
                  </p>
                </div>
              </section>

              <section aria-labelledby="customer-heading">
                <h2
                  id="customer-heading"
                  className="border-b border-line pb-2 font-display text-[21px] text-ink"
                >
                  Customer
                </h2>
                <dl className="mt-4 grid gap-x-8 gap-y-3 text-[13.5px] sm:grid-cols-2">
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.13em] text-muted">
                      Name
                    </dt>
                    <dd className="mt-0.5 text-ink">{order.customer.name}</dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.13em] text-muted">
                      Mobile
                    </dt>
                    <dd className="mt-0.5 text-ink">{order.customer.phone}</dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.13em] text-muted">
                      Email
                    </dt>
                    <dd className="mt-0.5 break-all text-ink">
                      {order.customer.email}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-[0.13em] text-muted">
                      Updates
                    </dt>
                    <dd className="mt-0.5 text-ink">
                      {order.customer.whatsapp
                        ? 'WhatsApp and email'
                        : 'Email only'}
                    </dd>
                  </div>
                </dl>
              </section>

              <section aria-labelledby="history-heading">
                <h2
                  id="history-heading"
                  className="border-b border-line pb-2 font-display text-[21px] text-ink"
                >
                  Order history
                </h2>
                <ol className="mt-4 space-y-0">
                  {order.history.map((event, i) => (
                    <li key={`${event.status}-${i}`} className="relative flex gap-4 pb-4">
                      <div className="flex flex-col items-center">
                        <span
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                            i === order.history.length - 1
                              ? 'bg-forest'
                              : 'bg-line'
                          }`}
                          aria-hidden="true"
                        />
                        {i < order.history.length - 1 && (
                          <span className="mt-1 w-px flex-1 bg-line" aria-hidden="true" />
                        )}
                      </div>
                      <div className="pb-1">
                        <p className="text-[13px] font-medium capitalize text-ink">
                          {event.status.replace('_', ' ')}
                        </p>
                        <p className="text-[11.5px] text-muted">
                          {formatDateTime(event.at)}
                        </p>
                        {event.note && (
                          <p className="mt-1 max-w-md text-[12.5px] leading-relaxed text-ink/65">
                            {event.note}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            </div>

            <aside>
              <div className="sticky top-[94px] border border-line bg-cream">
                <div className="border-b border-line px-5 py-4">
                  <p className="eyebrow">Receipt</p>
                  <p className="mt-1 font-mono text-[11.5px] text-muted">
                    {order.id}
                  </p>
                </div>
                <div className="p-5">
                  <dl className="space-y-2.5 text-[13px]">
                    <div className="flex justify-between gap-3">
                      <dt className="text-ink/65">
                        {isProject
                          ? `Project report — ${projectBindingLabel}`
                          : order.pricing.writingSurface === 'booklet'
                            ? `${order.pricing.booklets} × ₹${Math.round(
                                order.pricing.base /
                                  Math.max(order.pricing.booklets ?? 1, 1)
                              )} booklet`
                            : order.pricing.writingSurface === 'paper'
                              ? `${order.pricing.sheets} × ₹${Math.round(
                                  order.pricing.base /
                                    Math.max(order.pricing.sheets ?? 1, 1)
                                )} sheet`
                              : order.serviceName}
                      </dt>
                      <dd>{formatMoney(order.pricing.base)}</dd>
                    </div>
                    {order.pricing.languageFee > 0 && (
                      <div className="flex justify-between gap-3">
                        <dt className="text-ink/65">Non-English script</dt>
                        <dd>{formatMoney(order.pricing.languageFee)}</dd>
                      </div>
                    )}
                    {order.pricing.rushFee > 0 && (
                      <div className="flex justify-between gap-3">
                        <dt className="text-ink/65">Express writing</dt>
                        <dd>{formatMoney(order.pricing.rushFee)}</dd>
                      </div>
                    )}
                    {order.pricing.pickupFee > 0 && (
                      <div className="flex justify-between gap-3">
                        <dt className="text-ink/65">Doorstep pickup</dt>
                        <dd>{formatMoney(order.pricing.pickupFee)}</dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-3">
                      <dt className="text-ink/65">
                        {isProject
                          ? 'Report text & finishing'
                          : order.pricing.writingSurface === 'booklet'
                            ? 'Booklet'
                            : 'Paper & stationery'}
                      </dt>
                      <dd className="text-muted">
                        {isProject
                          ? 'Included'
                          : order.pricing.writingSurface === 'booklet'
                            ? 'Supplied by you'
                            : 'Included'}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex items-baseline justify-between border-t border-ink/20 pt-4">
                    <p className="text-[13px] font-medium">Total</p>
                    <p className="font-display text-[29px] leading-none text-forest">
                      {formatMoney(order.payment.amount)}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-line pt-3">
                    <div className="flex items-center justify-between gap-2 text-[12.5px]">
                      <span className="text-muted">Payment</span>
                      <span className="font-medium text-ink">
                        {order.payment.method === 'online'
                          ? 'Online'
                          : 'At collection'}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-[12.5px]">
                      <span className="text-muted">Status</span>
                      <span
                        className={`font-medium ${
                          order.payment.status === 'paid'
                            ? 'text-forest'
                            : order.payment.status === 'due'
                              ? 'text-[#7a4a25]'
                              : 'text-[#8f3226]'
                        }`}
                      >
                        {order.payment.status === 'paid'
                          ? 'Paid'
                          : order.payment.status === 'due'
                            ? 'Due at collection'
                            : order.payment.status === 'failed'
                              ? 'Not completed'
                              : 'Pending'}
                      </span>
                    </div>
                    {order.payment.paidAt && (
                      <p className="mt-1 text-[11px] text-muted">
                        {formatDateTime(order.payment.paidAt)}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 space-y-2 no-print">
                    <PrintButton />
                    <Link
                      href="/"
                      className="btn-ghost w-full !py-2 text-[12.5px]"
                    >
                      Back to Kaagaz
                    </Link>
                  </div>
                </div>
              </div>

              <div className="mt-4 border border-line p-4 text-[12px] leading-relaxed text-muted">
                Need a change or an update? Call{' '}
                <a
                  href={`tel:${STUDIO.phoneHref}`}
                  className="text-forest underline decoration-forest/30 underline-offset-2"
                >
                  {STUDIO.phone}
                </a>{' '}
                with this order number.
              </div>
            </aside>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
