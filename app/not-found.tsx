import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="shell py-20 lg:py-28">
        <p className="eyebrow">404</p>
        <h1 className="display mt-3 max-w-[540px] text-[40px] text-ink sm:text-[52px]">
          This page is not on the desk.
        </h1>
        <p className="mt-4 max-w-[440px] text-[14px] leading-relaxed text-muted">
          The link may be old, or the order number may have a typo. Try tracking
          the order with your mobile number, or start a new one.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/orders" className="btn-primary">
            Track an order
          </Link>
          <Link href="/" className="btn-outline">
            Back to the studio
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
