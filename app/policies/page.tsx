import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { STUDIO } from '@/lib/locations';

export const metadata: Metadata = {
  title: 'Policies',
  description:
    'Order, payment, cancellation, privacy and academic-integrity policies for Kaagaz Handwriting Studio, Hyderabad.',
};

const sections = [
  {
    id: 'orders',
    title: 'Orders and page counts',
    body: [
      'An order is confirmed when the slot is accepted. The page count you enter is the page count we write. If the source material needs more pages, we will tell you before writing the extra pages and quote the difference.',
      'For assignments, we write from the content you provide and you are responsible for its accuracy. For project reports, we draft the report text from the topic and notes you give us; you review and approve it before submission.',
    ],
  },
  {
    id: 'slots',
    title: '50 writing slots',
    body: [
      'The studio accepts up to 50 active orders at a time: confirmed orders and orders currently being written. A slot is released automatically when an order is marked ready, collected or cancelled.',
      'If the desk is full, the order form will show the expected date of the next slot.',
    ],
  },
  {
    id: 'payment',
    title: 'Payment',
    body: [
      'Payment is offline, at collection. There is no online payment on this site, and no card or UPI details are collected here. Your order is confirmed when you place it; you pay at the pickup point after you have seen the work.',
      'Assignments can be written on a booklet you supply, priced at ₹80 for a 3-day turnaround, ₹120 for 2 days or ₹150 for 1 day per booklet, or on Kaagaz paper at ₹15 per sheet written front and back. Paper turnaround depends on the page count, at roughly 20 pages per working day. A project report is ₹399 with thermal binding, ₹349 with spiral binding or ₹299 print-only, including the report text and formatting.',
      'Amounts shown in the order form include paper, basic stationery and applicable taxes. Doorstep pickup is ₹99.',
    ],
  },
  {
    id: 'collection',
    title: 'Collection and doorstep pickup',
    body: [
      'Studio pickup is free at Secunderabad (Rathefile bus stop), Uppal Skywalk, Gandimisamma bus stop, IDPL bus stop, Narayanguda and Koti. Pickup timings differ by location, so call us before you come. Bring or quote the order number; pages are kept in a sealed folder under that number.',
      'Doorstep pickup and return is available within Hyderabad for ₹99. If your address is outside the ORR, call the studio before ordering so we can confirm coverage.',
    ],
  },
  {
    id: 'cancellation',
    title: 'Cancellation and refunds',
    body: [
      'You may cancel before writing begins at no cost. Once writing has started, the work already done is chargeable at the agreed rate for that order.',
      'If we cannot meet the promised date because of a mistake at our end, you may cancel at no cost even after writing has begun.',
      'Because payment is made only at collection, there is no advance payment to refund. If you have paid at the counter and an order is later corrected or cancelled by us, the amount is returned at the counter or by UPI, as you prefer.',
    ],
  },
  {
    id: 'corrections',
    title: 'Corrections',
    body: [
      'If a page is spoilt in our care, we rewrite it before pickup at no cost. If a page does not match the brief you gave us, tell us at collection or within 48 hours; we will correct it where possible.',
      'Changes to the brief after writing has begun are treated as a new page count and quoted before any extra work is done.',
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy',
    body: [
      'We collect your name, mobile number, email address, collection details and the brief for the purpose of fulfilling the order. Your number is used for pickup messages, not marketing.',
      'Question papers, drafts and personal details are seen only by the writer assigned to your order. Source files are removed from our desk after collection. Order records are retained for accounting and dispute resolution.',
      'We do not sell personal data. Payment is taken at the counter, so no card or UPI credentials pass through this site.',
    ],
  },
  {
    id: 'integrity',
    title: 'Academic integrity',
    body: [
      'Kaagaz writes assignments from the content you supply. We do not invent assignment answers, write examinations on anyone’s behalf, or sign a student’s name. For project reports, we draft the report text from the topic and notes you provide; you are responsible for reviewing it and for confirming that submitting it is permitted.',
      'By placing an order you confirm that the material is yours to submit and that using a handwriting or drafting service is permitted for that piece of work. If you are unsure, check with your institution first.',
    ],
  },
];

export default function PoliciesPage() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <div className="border-b border-line">
          <div className="shell py-10 lg:py-14">
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted">
              <Link href="/" className="hover:text-forest">
                Kaagaz
              </Link>
              <span aria-hidden="true">/</span>
              <span className="text-ink">Policies</span>
            </div>
            <p className="eyebrow mt-4">The small print</p>
            <h1 className="display mt-3 max-w-[640px] text-[38px] text-ink sm:text-[48px]">
              Clear terms, in plain language.
            </h1>
            <p className="mt-3 max-w-[560px] text-[14px] leading-relaxed text-muted">
              Last updated 28 November 2026. These terms apply to orders placed
              with Kaagaz Handwriting Studio, Hyderabad. If anything is unclear,
              call us before ordering.
            </p>
          </div>
        </div>

        <div className="shell grid gap-10 py-10 lg:grid-cols-[220px_1fr] lg:gap-16 lg:py-14">
          <nav aria-label="Policy sections" className="lg:sticky lg:top-24 lg:h-fit">
            <p className="eyebrow">On this page</p>
            <ul className="mt-3 space-y-2 border-l border-line pl-4 text-[12.5px]">
              {sections.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="text-muted transition-colors hover:text-forest"
                  >
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="max-w-[720px]">
            {sections.map((s, i) => (
              <section
                key={s.id}
                id={s.id}
                className={`scroll-mt-24 ${i === 0 ? '' : 'mt-9 border-t border-line pt-8'}`}
              >
                <h2 className="font-display text-[24px] text-ink">{s.title}</h2>
                <div className="mt-3 space-y-3">
                  {s.body.map((p) => (
                    <p
                      key={p.slice(0, 24)}
                      className="text-[13.5px] leading-relaxed text-ink/75"
                    >
                      {p}
                    </p>
                  ))}
                </div>
              </section>
            ))}

            <div className="mt-10 border border-line bg-cream p-5">
              <p className="font-display text-[19px] text-ink">
                Questions about an order?
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                Call{' '}
                <a
                  href={`tel:${STUDIO.phoneHref}`}
                  className="text-forest underline decoration-forest/30 underline-offset-2"
                >
                  {STUDIO.phone}
                </a>{' '}
                for the pickup time at your chosen stop.
              </p>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
