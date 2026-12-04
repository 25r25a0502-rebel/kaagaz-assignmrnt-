import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import BookingForm from '@/components/BookingForm';
import { SERVICES } from '@/lib/catalog';
import type { ServiceId } from '@/lib/types';
import { STUDIO } from '@/lib/locations';

export const metadata: Metadata = {
  title: 'Start an order',
  description:
    'Place a handwritten assignment or project report order with Kaagaz, Hyderabad. See the price and delivery date before you pay.',
};

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  const query = await searchParams;
  const requested = query?.service;
  const initialService = SERVICES.some((s) => s.id === requested)
    ? (requested as ServiceId)
    : ('assignment-papers' as const);

  return (
    <>
      <SiteHeader />
      <main id="main">
        <div className="border-b border-line">
          <div className="shell py-10 lg:py-14">
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted">
              <span>Kaagaz</span>
              <span aria-hidden="true">/</span>
              <span className="text-ink">New order</span>
            </div>
            <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_0.8fr] lg:items-end">
              <div>
                <p className="eyebrow">The order form</p>
                <h1 className="display mt-3 max-w-[620px] text-[38px] text-ink sm:text-[48px]">
                  Start a handwritten order.
                </h1>
              </div>
              <p className="max-w-[430px] text-[14px] leading-relaxed text-muted lg:justify-self-end">
                Four short sections. The price, collection point and ready date
                update as you go — and are shown again before you reserve a
                slot. Payment is made at collection.
              </p>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-3 text-[11px] uppercase tracking-[0.12em] text-muted">
              <span>01 Customer details</span>
              <span className="hidden h-px w-5 bg-line sm:block" aria-hidden="true" />
              <span>02 Brief</span>
              <span className="hidden h-px w-5 bg-line sm:block" aria-hidden="true" />
              <span>03 Collection</span>
              <span className="hidden h-px w-5 bg-line sm:block" aria-hidden="true" />
              <span>04 Payment</span>
            </div>
          </div>
        </div>

        <div className="shell py-10 lg:py-14">
          <div className="mb-8 flex flex-col gap-2 border-l-2 border-forest/30 pl-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[12.5px] leading-relaxed text-muted">
              Have the question paper or draft ready? You can send it on
              WhatsApp after the order is placed.
            </p>
            <a
              href={`tel:${STUDIO.phoneHref}`}
              className="shrink-0 text-[12.5px] font-medium text-forest underline decoration-forest/30 underline-offset-2"
            >
              Need help? {STUDIO.phone}
            </a>
          </div>

          <BookingForm initialService={initialService} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
