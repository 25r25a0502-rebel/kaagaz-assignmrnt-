import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import OrderLookup from '@/components/OrderLookup';
import { STUDIO } from '@/lib/locations';

export const metadata: Metadata = {
  title: 'Track an order',
  description:
    'Check the live status of your Kaagaz handwritten assignment or project report order with your mobile number or order number.',
};

export default function OrdersPage() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <div className="shell py-12 lg:py-20">
          <div className="max-w-[760px]">
            <p className="eyebrow">Order tracking</p>
            <h1 className="display mt-3 text-[38px] text-ink sm:text-[50px]">
              Track your order.
            </h1>
            <p className="mt-4 max-w-[580px] text-[15px] leading-relaxed text-ink/70">
              Enter the mobile number you booked with, or the order number on
              your receipt, to see the current status, ready date and pickup
              point.
            </p>

            <OrderLookup />

            <div className="mt-10 border border-forest/25 bg-forest/[0.045] p-6 sm:p-8">
              <p className="text-[12px] uppercase tracking-[0.14em] text-muted">
                Prefer to talk?
              </p>
              <a
                href={`tel:${STUDIO.phoneHref}`}
                className="mt-2 block font-display text-[30px] leading-none text-forest sm:text-[36px]"
              >
                {STUDIO.phone}
              </a>
              <p className="mt-3 text-[13px] leading-relaxed text-muted">
                Keep your order number ready. If you do not have it, tell us the
                name and mobile number used on the order. Pickup timings differ
                by location, so a quick call is the best way to confirm.
              </p>
              <a
                href={`tel:${STUDIO.phoneHref}`}
                className="btn-primary mt-5 !min-h-[46px] w-full sm:w-auto"
              >
                Call the studio <span aria-hidden="true">→</span>
              </a>
            </div>

            <div className="mt-8 flex flex-col gap-3 text-[13px] text-muted sm:flex-row sm:items-center sm:justify-between">
              <p>
                Placed an order? Your receipt page is linked from the
                confirmation screen and from the status above.
              </p>
              <Link href="/book" className="btn-outline shrink-0">
                Start an order
              </Link>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
