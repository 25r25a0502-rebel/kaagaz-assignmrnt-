import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import AuthForm from '@/components/AuthForm';
import { STUDIO } from '@/lib/locations';

export const metadata: Metadata = {
  title: 'Create an account',
  description: 'Create a Kaagaz account to save your details for handwritten orders.',
};

export default function SignupPage() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <div className="shell grid gap-10 py-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20 lg:py-20">
          <div className="max-w-[440px]">
            <p className="eyebrow">Your account</p>
            <h1 className="display mt-3 text-[38px] text-ink sm:text-[46px]">
              Create an account.
            </h1>
            <p className="mt-4 text-[14px] leading-relaxed text-muted">
              Name, mobile number, email and a password — that is all we need.
              Your details are used to fill the order form and contact you about
              pickup.
            </p>
            <div className="mt-8 border-l-2 border-forest/25 pl-4 text-[12.5px] leading-relaxed text-muted">
              Already have an account?{' '}
              <Link
                href="/login"
                className="font-medium text-forest underline decoration-forest/30 underline-offset-2"
              >
                Sign in
              </Link>
              .
            </div>
            <p className="mt-6 text-[12.5px] leading-relaxed text-muted">
              Questions? Call{' '}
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
            <AuthForm mode="signup" />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
