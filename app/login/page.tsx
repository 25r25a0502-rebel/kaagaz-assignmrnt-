import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import AuthForm from '@/components/AuthForm';
import { STUDIO } from '@/lib/locations';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to your Kaagaz account to place a handwritten order.',
};

export default function LoginPage() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <div className="shell grid gap-10 py-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20 lg:py-20">
          <div className="max-w-[440px]">
            <p className="eyebrow">Your account</p>
            <h1 className="display mt-3 text-[38px] text-ink sm:text-[46px]">
              Sign in.
            </h1>
            <p className="mt-4 text-[14px] leading-relaxed text-muted">
              Your saved details fill the order form automatically. Orders are
              still confirmed by the studio, and payment is made at collection.
            </p>
            <div className="mt-8 border-l-2 border-forest/25 pl-4 text-[12.5px] leading-relaxed text-muted">
              No account yet?{' '}
              <Link
                href="/signup"
                className="font-medium text-forest underline decoration-forest/30 underline-offset-2"
              >
                Create one in a minute
              </Link>
              .
            </div>
            <p className="mt-6 text-[12.5px] leading-relaxed text-muted">
              Trouble signing in? Call{' '}
              <a
                href={`tel:${STUDIO.phoneHref}`}
                className="font-medium text-forest underline decoration-forest/30 underline-offset-2"
              >
                {STUDIO.phone}
              </a>
              .
            </p>
          </div>

          <div className="w-full max-w-[460px] lg:justify-self-end">
            <AuthForm mode="login" />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
