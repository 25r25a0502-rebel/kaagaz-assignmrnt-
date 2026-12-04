import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import AvailabilityBadge from '@/components/AvailabilityBadge';
import Stars from '@/components/Stars';
import { LOCATIONS, STUDIO } from '@/lib/locations';
import { SERVICES, formatDate } from '@/lib/catalog';
import { listReviews } from '@/lib/store';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Handwritten assignments & project reports in Hyderabad',
  description:
    'Kaagaz is a handwriting studio in Hyderabad. Assignments on your booklet or our paper, plus project reports written and formatted by hand.',
};

const steps = [
  {
    number: '01',
    title: 'Share the brief',
    body: 'Send the subject, page count, deadline and any format your college expects. A photo of the question paper is enough.',
    meta: 'Takes about 4 minutes',
  },
  {
    number: '02',
    title: 'We confirm the slot',
    body: 'Up to 50 orders are open at a time. Your order takes one slot as soon as it is placed, so the date you see is the date we work to.',
    meta: 'Instant confirmation',
  },
  {
    number: '03',
    title: 'It is written by hand',
    body: 'One writer handles your order from the first page to the last. Assignments follow your content; project reports are drafted and formatted from your topic. Diagrams are drawn in pencil.',
    meta: '1–5 working days',
  },
  {
    number: '04',
    title: 'Collect in the city',
    body: 'Pick up from Secunderabad (Rathefile bus stop), Uppal Skywalk, Gandimisamma bus stop, IDPL bus stop, Narayanguda or Koti. Call us to confirm the pickup time for your stop.',
    meta: '6 pickup points',
  },
];

const faqs = [
  {
    q: 'Do you write the content as well?',
    a: 'For project reports, yes. The fee covers drafting the report text from your topic and notes, then formatting the whole document. Choose thermal binding (₹399), spiral binding (₹349) or print-only pages (₹299). For assignments, you send the answers or question references and we write them out; we do not invent answers or sit exams on anyone’s behalf.',
  },
  {
    q: 'Why a 50-order limit?',
    a: 'Each order is written by one person, not passed around a room. The desk accepts up to 50 active orders at a time. A slot frees up automatically when an order is marked ready, collected or cancelled.',
  },
  {
    q: 'What is the minimum order?',
    a: 'Assignments can be written on your own booklet — ₹80 for 3 days, ₹120 for 2 days or ₹150 for 1 day per booklet — or on Kaagaz paper at ₹15 per sheet, written front and back. Project reports are ₹399 with thermal binding, ₹349 with spiral binding, or ₹299 print-only, including the report text and formatting.',
  },
  {
    q: 'Can you match a particular handwriting style?',
    a: 'We offer neat print, cursive and exam-style writing. Send a photo of your own writing and we will tell you honestly whether we can get close. We will not claim an exact match.',
  },
  {
    q: 'How does payment work?',
    a: 'Payment is made offline, at collection. Your order is confirmed as soon as you place it, and you pay when you pick up the pages — after you have seen the work. There is no online payment on this site.',
  },
  {
    q: 'What if a page is damaged?',
    a: 'If a page is spoilt in our care, we rewrite it before pickup at no cost. If the brief changes after writing has begun, we will quote the extra pages before doing them.',
  },
  {
    q: 'Do you deliver?',
    a: 'Pickup from our six counters is free. Doorstep pickup within Hyderabad is ₹99. We do not courier outside the city. Pickup timings differ by location, so call before you come.',
  },
];

const includes = [
  'Kaagaz paper included, or bring your own assignment booklet',
  'One writer for the whole order',
  'Project report text, formatting and chosen binding included',
  'Pencil diagrams where the subject needs them',
  'A message when the pages are ready',
];

export default async function HomePage() {
  const reviews = await listReviews();
  const averageRating =
    reviews.length > 0
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
      : 0;

  return (
    <>
      <SiteHeader />
      <main id="main">
        {/* HERO */}
        <section className="border-b border-line">
          <div className="shell grid items-center gap-12 py-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16 lg:py-16">
            <div className="rise max-w-[610px]">
              <div className="flex items-center gap-3">
                <span className="h-px w-9 bg-forest/50" aria-hidden="true" />
                <p className="eyebrow">A Hyderabad handwriting studio</p>
              </div>

              <h1 className="display mt-5 text-[42px] leading-[1.04] text-ink sm:text-[56px] lg:text-[64px]">
                The pages you&apos;d write yourself
                <span className="text-forest"> — if you had the week.</span>
              </h1>

              <p className="mt-5 max-w-[520px] text-[16.5px] leading-relaxed text-ink/75">
                Assignments written by hand from your content, and project
                reports drafted and formatted for you. Bring your own booklet,
                or use our paper at ₹15 a sheet — 50 orders at a time, and
                pickup across Hyderabad.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/book" className="btn-primary">
                  Start an order <span aria-hidden="true">→</span>
                </Link>
                <Link href="#services" className="btn-outline">
                  See prices
                </Link>
              </div>

              <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[12.5px] text-muted">
                {['No fonts or printouts', 'Your content or our draft', 'Pickup or doorstep'].map(
                  (item) => (
                    <li key={item} className="flex items-center gap-2">
                      <span
                        className="h-1 w-1 rounded-full bg-forest/60"
                        aria-hidden="true"
                      />
                      {item}
                    </li>
                  )
                )}
              </ul>
            </div>

            <div className="rise-late relative">
              <figure className="relative">
                <div className="relative aspect-[4/3] overflow-hidden border border-line bg-paper-deep sm:aspect-[5/4] lg:aspect-[4/4.4]">
                  <Image
                    src="/images/notebook-pen.jpg"
                    alt="An open ruled notebook with a fountain pen resting on the page"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 480px"
                    className="object-cover"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-ink/20 via-transparent to-transparent"
                    aria-hidden="true"
                  />
                </div>
                <figcaption className="mt-2.5 flex items-center justify-between text-[11.5px] text-muted">
                  <span>Ruled paper, blue-black ink.</span>
                  <span className="hidden sm:inline">Fig. 01</span>
                </figcaption>
              </figure>

              <div className="relative z-10 -mt-10 ml-0 max-w-[320px] sm:-mt-14 sm:ml-6 lg:-mt-16 lg:-ml-8">
                <AvailabilityBadge variant="note" />
              </div>
            </div>
          </div>
        </section>

        {/* QUIET FACTS STRIP */}
        <div className="border-b border-line bg-paper-deep/35">
          <div className="shell grid grid-cols-2 divide-x divide-line/70 sm:grid-cols-4">
            {[
              ['₹15 / sheet', 'assignments on Kaagaz paper'],
              ['₹80 / booklet', 'or ₹120 for 2 days, ₹150 for 1 day'],
              ['₹299–399', 'project report, by binding'],
              ['6 counters', 'across Hyderabad'],
            ].map(([big, small], i) => (
              <div
                key={big}
                className={`py-5 ${
                  i % 2 === 0 ? 'pr-5' : 'pl-5'
                } ${i > 1 ? 'border-t border-line/70 sm:border-t-0' : ''} sm:px-6`}
              >
                <p className="font-display text-[19px] text-forest">{big}</p>
                <p className="mt-0.5 text-[11.5px] leading-snug text-muted">
                  {small}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* SERVICES */}
        <section id="services" className="shell scroll-mt-24 py-16 lg:py-24">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
            <div>
              <p className="eyebrow">Services &amp; pricing</p>
              <h2 className="display mt-3 max-w-[460px] text-[34px] text-ink sm:text-[44px]">
                Priced by the page,
                <br />
                booklet or report.
              </h2>
            </div>
            <p className="max-w-[430px] text-[15px] leading-relaxed text-ink/70 lg:justify-self-end">
              Assignments are ₹15 per sheet written front and back, or a flat
              rate per booklet you supply. A project report is ₹399 with
              thermal binding, ₹349 with spiral binding or ₹299 print-only,
              including the report text. The order form shows the full amount
              before you reserve a slot.
            </p>
          </div>

          <div className="mt-10 border-t border-ink/25">
            {SERVICES.map((s, i) => {
              const price =
                s.id === 'assignment-papers'
                  ? '15'
                  : s.id === 'project-reports'
                    ? '299–399'
                    : String(s.flatPrice ?? s.pricePerPage);
              const unit =
                s.id === 'assignment-papers'
                  ? 'per sheet (front & back)'
                  : s.id === 'assignment-booklets'
                    ? 'per booklet'
                    : 'by binding option';
              const notes =
                s.id === 'assignment-papers'
                  ? ['Written front and back', '≈20 pages a day']
                  : s.id === 'assignment-booklets'
                    ? ['₹80 / ₹120 / ₹150', '1–3 working days']
                    : ['Thermal ₹399 · spiral ₹349', 'Print-only ₹299 · 5 days'];
              return (
                <article
                  key={s.id}
                  className="group grid gap-4 border-b border-line py-6 transition-colors hover:bg-paper-deep/30 sm:grid-cols-[44px_1.25fr_0.65fr_0.65fr_34px] sm:items-center sm:gap-6 sm:px-3"
                >
                  <p className="font-display text-[14px] text-muted/70">
                    0{i + 1}
                  </p>
                  <div>
                    <h3 className="font-display text-[23px] leading-tight text-ink">
                      {s.name}
                    </h3>
                    <p className="mt-1 max-w-[390px] text-[13.5px] leading-relaxed text-muted">
                      {s.blurb}
                    </p>
                  </div>
                  <div className="flex items-baseline gap-1.5 sm:block">
                    <p className="font-display text-[26px] text-forest">
                      ₹{price}
                    </p>
                    <p className="text-[11.5px] text-muted">{unit}</p>
                  </div>
                  <div className="text-[12.5px] leading-relaxed text-muted">
                    {notes.map((note) => (
                      <p key={note}>{note}</p>
                    ))}
                  </div>
                  <Link
                    href={`/book?service=${s.id}`}
                    aria-label={`Start an order for ${s.name}`}
                    className="hidden h-8 w-8 items-center justify-center border border-line text-forest transition-colors group-hover:border-forest group-hover:bg-forest group-hover:text-cream sm:flex"
                  >
                    <span aria-hidden="true">→</span>
                  </Link>
                  <Link
                    href={`/book?service=${s.id}`}
                    className="btn-outline w-full !py-2.5 text-[13px] sm:hidden"
                  >
                    Start this order
                  </Link>
                </article>
              );
            })}
          </div>

          <div className="mt-5 flex flex-col justify-between gap-3 text-[12.5px] leading-relaxed text-muted sm:flex-row sm:items-center">
            <p>
              Assignment booklets: ₹80 for 3 days, ₹120 for 2 days, ₹150 for 1
              day. Paper is written front and back; turnaround depends on page
              count.
            </p>
            <p className="sm:text-right">
              Project reports: thermal binding ₹399, spiral binding ₹349, or
              print-only ₹299, including the report text. Payment is at
              collection.
            </p>
          </div>

          <div className="mt-12 grid gap-8 border-t border-line pt-8 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <h3 className="font-display text-[24px] text-ink">
                What every order includes
              </h3>
              <p className="mt-2 max-w-sm text-[13.5px] leading-relaxed text-muted">
                Whether it is one booklet or a full project report, the same
                things come standard.
              </p>
            </div>
            <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {includes.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 border-b border-line/70 pb-2.5 text-[13.5px] text-ink/80"
                >
                  <span
                    className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-forest/70"
                    aria-hidden="true"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* PROCESS — dark band */}
        <section id="process" className="scroll-mt-20 bg-forest text-cream">
          <div className="shell py-16 lg:py-24">
            <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-end">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cream/55">
                  How an order moves
                </p>
                <h2 className="display mt-3 max-w-[440px] text-[34px] text-cream sm:text-[44px]">
                  A managed queue, run properly.
                </h2>
              </div>
              <p className="max-w-[440px] text-[14.5px] leading-relaxed text-cream/65 lg:justify-self-end">
                Every order is one slot on the desk. The queue closes at 50
                so the date you are given is a date we can keep. Slots reopen
                automatically as work is completed or cancelled.
              </p>
            </div>

            <ol className="mt-12 grid gap-px border-t border-cream/15 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step) => (
                <li
                  key={step.number}
                  className="border-b border-cream/15 py-7 lg:border-b-0 lg:border-r lg:px-6 lg:last:border-r-0 lg:first:pl-0"
                >
                  <div className="flex items-baseline justify-between">
                    <span className="font-display text-[15px] text-cream/40">
                      {step.number}
                    </span>
                    <span className="text-[10.5px] uppercase tracking-[0.12em] text-cream/40">
                      {step.meta}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-[24px] text-cream">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 max-w-[260px] text-[13px] leading-relaxed text-cream/65">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>

            <div className="mt-10 flex flex-col gap-4 border-t border-cream/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13px] text-cream/60">
                Not sure whether we can take your deadline? Call the desk
                before ordering.
              </p>
              <div className="flex gap-3">
                <Link
                  href="/book"
                  className="btn border-cream/25 bg-cream text-forest hover:bg-white"
                >
                  Check a slot
                </Link>
                <a
                  href={`tel:${STUDIO.phoneHref}`}
                  className="btn border-cream/25 text-cream hover:bg-cream/10"
                >
                  {STUDIO.phone}
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* WORK */}
        <section id="work" className="shell scroll-mt-24 py-16 lg:py-24">
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
            <div>
              <p className="eyebrow">On the desk</p>
              <h2 className="display mt-3 max-w-[430px] text-[34px] text-ink sm:text-[44px]">
                Ordinary tools.
                <br />
                Unhurried hands.
              </h2>
            </div>
            <p className="max-w-[430px] text-[14.5px] leading-relaxed text-ink/70 lg:justify-self-end">
              We write with familiar stationery, not a plotter. Pages are
              checked for margins, numbering and ink before an order leaves the
              desk. Here is what the work actually looks like.
            </p>
          </div>

          <div className="mt-10 grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
            <figure className="group relative overflow-hidden border border-line bg-paper-deep">
              <div className="relative aspect-[16/11] lg:aspect-[16/12]">
                <Image
                  src="/images/letter-writing.jpg"
                  alt="Pens, folders and stationery arranged in a studio drawer"
                  fill
                  sizes="(max-width: 1024px) 100vw, 700px"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.02]"
                />
              </div>
              <figcaption className="absolute bottom-0 left-0 right-0 flex items-end justify-between gap-4 bg-gradient-to-t from-ink/80 to-transparent p-5 text-cream">
                <div>
                  <p className="text-[10.5px] uppercase tracking-[0.16em] text-cream/60">
                    Fig. 02 — The tools
                  </p>
                  <p className="mt-1 font-display text-[20px]">
                    Pens that behave, on paper that takes ink.
                  </p>
                </div>
              </figcaption>
            </figure>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <figure className="group relative overflow-hidden border border-line bg-paper-deep">
                <div className="relative aspect-[16/10] lg:aspect-[16/8.7]">
                  <Image
                    src="/images/hero-writing.jpg"
                    alt="Close-up of a fountain pen writing in blue ink on ruled paper"
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </div>
                <figcaption className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-ink/75 to-transparent p-4 text-[12px] text-cream/85">
                  Blue-black ink, fine nib.
                </figcaption>
              </figure>

              <figure className="group relative overflow-hidden border border-line bg-paper-deep">
                <div className="relative aspect-[16/10] lg:aspect-[16/8.7]">
                  <Image
                    src="/images/desk-notes.jpg"
                    alt="A clean spiral notebook, pen and ruler on a writing desk"
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </div>
                <figcaption className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-ink/75 to-transparent p-4 text-[12px] text-cream/85">
                  Ruled sheets, ruled margins.
                </figcaption>
              </figure>
            </div>
          </div>
          <p className="mt-3 text-[11.5px] text-muted">
            Studio photography. Student work is never published without
            written permission.
          </p>
        </section>

        {/* COLLECTION */}
        <section id="collection" className="shell scroll-mt-24 py-16 lg:py-24">
          <div className="grid gap-8 lg:grid-cols-[0.7fr_1.3fr]">
            <div>
              <p className="eyebrow">Collection</p>
              <h2 className="display mt-3 max-w-[360px] text-[34px] text-ink sm:text-[42px]">
                Six pickup points across the city.
              </h2>
              <p className="mt-4 max-w-[340px] text-[14px] leading-relaxed text-muted">
                Your pages wait in a sealed folder with your order number.
                Pickup timings differ from stop to stop, so call us before you
                come and we will tell you the time for your location.
              </p>

              <div className="mt-7 border border-line bg-cream p-5">
                <p className="eyebrow">Doorstep</p>
                <p className="mt-2 text-[13.5px] leading-relaxed text-ink/75">
                  Within Hyderabad, we can collect from and return to your
                  address for ₹99. Choose it in the order form.
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2">
              {LOCATIONS.map((l, i) => (
                <div
                  key={l.id}
                  className={`border-t border-line py-5 sm:px-6 ${
                    i % 2 === 0 ? 'sm:pl-0' : ''
                  } ${i > 1 ? 'border-t' : ''}`}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-display text-[23px] leading-tight text-ink">
                      {l.area}
                    </h3>
                    <span className="text-[10.5px] uppercase tracking-[0.12em] text-muted">
                      0{i + 1}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-ink/70">
                    {l.landmark}
                  </p>
                  <p className="mt-2 text-[12px] text-forest">{l.hours}</p>
                  <p className="mt-1 text-[12px] text-muted">{l.note}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* REVIEWS */}
        <section id="reviews" className="border-t border-line bg-paper-deep/30">
          <div className="shell py-16 lg:py-24">
            <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-end">
              <div>
                <p className="eyebrow">Reviews</p>
                <h2 className="display mt-3 max-w-[430px] text-[34px] text-ink sm:text-[44px]">
                  From the people
                  <br />
                  who collected.
                </h2>
              </div>
              {reviews.length > 0 ? (
                <div className="flex items-center gap-4 lg:justify-self-end">
                  <p className="font-display text-[44px] leading-none text-forest">
                    {averageRating.toFixed(1)}
                  </p>
                  <div>
                    <Stars rating={averageRating} className="text-[18px]" />
                    <p className="mt-1 text-[12px] text-muted">
                      {reviews.length}{' '}
                      {reviews.length === 1 ? 'collected order' : 'collected orders'}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="max-w-[430px] text-[14px] leading-relaxed text-ink/70 lg:justify-self-end">
                  Reviews open automatically once an order is collected. Every
                  review is tied to a real order, so the stars here are earned.
                </p>
              )}
            </div>

            {reviews.length > 0 ? (
              <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {reviews.slice(0, 6).map((review) => (
                  <article
                    key={review.orderId}
                    className="flex flex-col border border-line bg-cream p-5"
                  >
                    <Stars rating={review.rating} className="text-[17px]" />
                    <p className="mt-3 flex-1 whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink/80">
                      “{review.message}”
                    </p>
                    <div className="mt-4 border-t border-line pt-3 text-[12px]">
                      <p className="font-medium text-ink">{review.customerName}</p>
                      <p className="mt-0.5 text-muted">
                        {review.serviceName} · {review.locationName}
                      </p>
                      <p className="mt-0.5 text-muted">
                        {formatDate(review.createdAt)}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="mt-10 border border-line bg-cream p-6 sm:p-8">
                <p className="font-display text-[22px] text-ink">
                  No reviews yet.
                </p>
                <p className="mt-2 max-w-[580px] text-[13.5px] leading-relaxed text-muted">
                  When an order is collected, a review form opens automatically
                  on its receipt. The customer can add stars and a short message,
                  which then appears here under their first name.
                </p>
                <Link href="/orders" className="btn-outline mt-4">
                  Find your receipt
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="border-t border-line bg-paper-deep/30">
          <div className="shell grid gap-10 py-16 lg:grid-cols-[0.72fr_1.28fr] lg:py-20">
            <div>
              <p className="eyebrow">Questions</p>
              <h2 className="display mt-3 max-w-[300px] text-[34px] text-ink sm:text-[42px]">
                The things people ask before ordering.
              </h2>
              <p className="mt-4 max-w-[300px] text-[13.5px] leading-relaxed text-muted">
                Still unsure? Call the desk on{' '}
                <a
                  href={`tel:${STUDIO.phoneHref}`}
                  className="text-forest underline decoration-forest/30 underline-offset-2"
                >
                  {STUDIO.phone}
                </a>{' '}
                and we will help.
              </p>
            </div>

            <div className="border-t border-line">
              {faqs.map((item) => (
                <details key={item.q} className="group border-b border-line">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-[18px] [&::-webkit-details-marker]:hidden">
                    <span className="font-display text-[18px] leading-snug text-ink">
                      {item.q}
                    </span>
                    <span
                      className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center border border-line text-[15px] leading-none text-forest transition-transform group-open:rotate-45"
                      aria-hidden="true"
                    >
                      +
                    </span>
                  </summary>
                  <p className="max-w-[600px] pb-5 pr-8 text-[13.5px] leading-relaxed text-ink/70">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="shell py-14 lg:py-20">
          <div className="relative overflow-hidden bg-forest px-6 py-10 text-cream sm:px-10 sm:py-12 lg:px-14">
            <div className="relative z-10 grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:items-end">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cream/55">
                  Ready when you are
                </p>
                <h2 className="display mt-3 max-w-[550px] text-[34px] text-cream sm:text-[42px]">
                  Send the brief.
                  <br />
                  We&apos;ll take it from the paper.
                </h2>
                <p className="mt-4 max-w-[440px] text-[13.5px] leading-relaxed text-cream/65">
                  The form takes about four minutes. You will see the full
                  price, collection point and delivery date before paying.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col lg:items-stretch">
                <Link
                  href="/book"
                  className="btn border-cream bg-cream !text-forest hover:bg-white"
                >
                  Start an order <span aria-hidden="true">→</span>
                </Link>
                <Link
                  href="/orders"
                  className="btn border-cream/30 text-cream hover:bg-cream/10"
                >
                  Track an order
                </Link>
              </div>
            </div>
            <div
              className="pointer-events-none absolute -right-14 -top-24 hidden h-64 w-64 rounded-full border border-cream/10 lg:block"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-32 right-16 hidden h-64 w-64 rounded-full border border-cream/10 lg:block"
              aria-hidden="true"
            />
          </div>
        </section>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'LocalBusiness',
              name: 'Kaagaz Handwriting Studio',
              description:
                'Handwritten assignments and project reports in Hyderabad.',
              areaServed: 'Hyderabad',
              telephone: STUDIO.phone,
              address: {
                '@type': 'PostalAddress',
                addressLocality: 'Hyderabad',
                addressRegion: 'Telangana',
                addressCountry: 'IN',
              },
              priceRange: '₹15 per sheet, ₹80–₹150 per booklet',
            }),
          }}
        />
      </main>
      <SiteFooter />
    </>
  );
}
