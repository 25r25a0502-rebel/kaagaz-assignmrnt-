import Link from 'next/link';
import Logo from './Logo';
import { LOCATIONS, STUDIO } from '@/lib/locations';

export default function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-paper-deep/45">
      <div className="shell grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-muted">
            A small handwriting studio in Hyderabad. We write the pages you
            would write yourself, if the week allowed it.
          </p>
          <a
            href={`tel:${STUDIO.phoneHref}`}
            className="mt-4 inline-block font-display text-[20px] text-forest"
          >
            {STUDIO.phone}
          </a>
          <p className="mt-1 text-[12px] text-muted">
            Call for pickup times and order details.
          </p>
        </div>

        <div>
          <p className="eyebrow">Services</p>
          <ul className="mt-4 space-y-2.5 text-[14px] text-ink/75">
            <li><Link className="hover:text-forest" href="/#services">Assignments</Link></li>
            <li><Link className="hover:text-forest" href="/#services">Project reports</Link></li>
            <li><Link className="hover:text-forest" href="/#reviews">Reviews</Link></li>
            <li><Link className="hover:text-forest" href="/book">Start an order</Link></li>
          </ul>
        </div>

        <div>
          <p className="eyebrow">Collection</p>
          <ul className="mt-4 space-y-2.5 text-[14px] text-ink/75">
            {LOCATIONS.map((l) => (
              <li key={l.id}>
                <Link className="hover:text-forest" href="/#collection">
                  {l.area}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="eyebrow">Studio</p>
          <ul className="mt-4 space-y-2.5 text-[14px] text-ink/75">
            <li>
              <a className="hover:text-forest" href={`tel:${STUDIO.phoneHref}`}>
                {STUDIO.phone}
              </a>
            </li>
            <li className="text-muted">{STUDIO.address}</li>
            <li>
              <Link className="hover:text-forest" href="/orders">
                Track an order — see status
              </Link>
            </li>
            <li><Link className="hover:text-forest" href="/policies">Policies</Link></li>
            <li><Link className="hover:text-forest" href="/login">Sign in</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="shell flex flex-col gap-2 py-5 text-[12px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Kaagaz Handwriting Studio, Hyderabad.</p>
          <p>
            Written by hand. Booklet or paper. 50 orders at a time.
          </p>
        </div>
      </div>
    </footer>
  );
}
