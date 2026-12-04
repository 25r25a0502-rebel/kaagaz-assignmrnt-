'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  SERVICES,
  LANGUAGES,
  STYLES,
  BOOKLET_RATES,
  BOOKLET_PLAN_LABELS,
  PAPER_SHEET_PRICE,
  PROJECT_BINDING_RATES,
  PROJECT_BINDING_LABELS,
  PROJECT_BINDING_NOTES,
  DEFAULT_PROJECT_BINDING,
  getService,
  quoteOrder,
  formatDate,
  formatMoney,
} from '@/lib/catalog';
import { LOCATIONS, getLocation } from '@/lib/locations';
import type {
  Availability,
  BookletPlan,
  CollectionMethod,
  Language,
  Order,
  ProjectBinding,
  ServiceId,
  ScriptStyle,
  Urgency,
} from '@/lib/types';

const initialForm = {
  customer: { name: '', phone: '', email: '', whatsapp: true },
  subject: '',
  topic: '',
  language: 'English' as Language,
  style: 'Neat print' as ScriptStyle,
  urgency: 'standard' as Urgency,
  notes: '',
  collectionMethod: 'studio' as CollectionMethod,
  locationId: 'secunderabad-rathefile',
  address: '',
  paymentMethod: 'at-collection' as 'online' | 'at-collection',
};

export default function BookingForm({
  initialService,
}: {
  initialService: ServiceId;
}) {
  const router = useRouter();
  const [serviceId, setServiceId] = useState<ServiceId>(initialService);
  const [pages, setPages] = useState(getService(initialService).minPages);
  const [bookletPlan, setBookletPlan] = useState<BookletPlan>('3-day');
  const [booklets, setBooklets] = useState(1);
  const [projectBinding, setProjectBinding] = useState<ProjectBinding>(
    DEFAULT_PROJECT_BINDING
  );
  const [form, setForm] = useState(initialForm);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState('');
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState<'idle' | 'submitting'>('idle');
  const [availability, setAvailability] = useState<Availability | null>(null);

  const service = getService(serviceId);
  const isPapers = serviceId === 'assignment-papers';
  const isBooklets = serviceId === 'assignment-booklets';
  const isAssignment = isPapers || isBooklets;
  const isProject = serviceId === 'project-reports';
  const location =
    form.collectionMethod === 'studio' ? getLocation(form.locationId) : undefined;

  const quote = useMemo(
    () =>
      quoteOrder({
        serviceId,
        pages,
        language: form.language,
        urgency: form.urgency,
        collectionMethod: form.collectionMethod,
        writingSurface: isPapers ? 'paper' : isBooklets ? 'booklet' : undefined,
        bookletPlan: isBooklets ? bookletPlan : undefined,
        booklets: isBooklets ? booklets : undefined,
        projectBinding: isProject ? projectBinding : undefined,
      }),
    [
      serviceId,
      pages,
      form.language,
      form.urgency,
      form.collectionMethod,
      isPapers,
      isBooklets,
      isProject,
      bookletPlan,
      booklets,
      projectBinding,
    ]
  );

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch('/api/availability', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as Availability;
        if (alive) setAvailability(data);
      } catch {
        /* the form still works; the server enforces the limit */
      }
    };
    load();
    const timer = setInterval(load, 60000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!alive || !data?.user) return;
        setForm((f) => ({
          ...f,
          customer: {
            ...f.customer,
            name: data.user.name ?? f.customer.name,
            phone: data.user.phone ?? f.customer.phone,
            email: data.user.email ?? f.customer.email,
          },
        }));
      })
      .catch(() => {
        /* the form still works without an account */
      });
    return () => {
      alive = false;
    };
  }, []);

  function clearError(key: string) {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (banner) setBanner('');
  }

  function setCustomer(
    key: 'name' | 'phone' | 'email' | 'whatsapp',
    value: string | boolean
  ) {
    setForm((f) => ({ ...f, customer: { ...f.customer, [key]: value } }));
    clearError(key);
  }

  function chooseService(id: ServiceId) {
    setServiceId(id);
    const next = getService(id);
    if (pages < next.minPages) setPages(next.minPages);
    clearError('serviceId');
    clearError('pages');
  }

  function chooseCollection(method: CollectionMethod) {
    setForm((f) => ({ ...f, collectionMethod: method }));
    clearError('collectionMethod');
    clearError('locationId');
    clearError('address');
  }

  function validate(): Record<string, string> {
    const e: Record<string, string> = {};
    if (form.customer.name.trim().length < 2)
      e.name = 'Enter your full name.';
    if (!/^[6-9]\d{9}$/.test(form.customer.phone.replace(/\D/g, '')))
      e.phone = 'Enter a valid 10-digit mobile number.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customer.email.trim()))
      e.email = 'Enter a valid email address.';
    if (form.subject.trim().length < (isProject ? 3 : 2))
      e.subject = isProject ? 'Enter the project title.' : 'Enter the subject.';
    if (form.topic.trim().length < (isProject ? 10 : 3))
      e.topic = isProject
        ? 'Describe what the project report should cover.'
        : 'Add the topic, unit or question reference.';
    if (isPapers && (!Number.isInteger(pages) || pages < 2)) {
      e.pages = 'Paper orders start at 2 pages (one sheet, front and back).';
    } else if (isPapers && pages > 500) {
      e.pages = 'For more than 500 pages, please call the studio.';
    }
    if (isBooklets && (!Number.isInteger(booklets) || booklets < 1)) {
      e.booklets = 'Enter at least one booklet.';
    } else if (isBooklets && booklets > 20) {
      e.booklets = 'For more than 20 booklets, please call the studio.';
    }
    if (form.collectionMethod === 'studio' && !form.locationId)
      e.locationId = 'Choose a collection point.';
    if (
      form.collectionMethod === 'doorstep' &&
      form.address.trim().length < 10
    )
      e.address = 'Enter a full address, including a landmark.';
    if (!consent)
      e.consent = isProject
        ? 'Please confirm you have the right to submit this project.'
        : 'Please confirm you are sending your own content.';
    return e;
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBanner('');
    const found = validate();
    if (Object.keys(found).length) {
      setErrors(found);
      const first = Object.keys(found)[0];
      setTimeout(() => {
        const el = document.querySelector<HTMLElement>(
          `[data-error-for="${first}"]`
        );
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el?.focus({ preventScroll: true });
      }, 30);
      return;
    }
    setErrors({});
    setLoading(true);
    setStage('submitting');

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer: form.customer,
          serviceId,
          subject: form.subject,
          topic: form.topic,
          pages: isProject ? 20 : isBooklets ? 0 : pages,
          language: form.language,
          style: form.style,
          urgency: form.urgency,
          notes: form.notes,
          collectionMethod: form.collectionMethod,
          locationId: form.locationId,
          address: form.address,
          paymentMethod: 'at-collection',
          writingSurface: isPapers ? 'paper' : isBooklets ? 'booklet' : undefined,
          bookletPlan: isBooklets ? bookletPlan : undefined,
          booklets: isBooklets ? booklets : undefined,
          projectBinding: isProject ? projectBinding : undefined,
        }),
      });
      const data = (await res.json()) as {
        order?: Order;
        error?: string;
        errors?: Record<string, string>;
      };

      if (!res.ok || !data.order) {
        if (data.errors) setErrors(data.errors);
        if (res.status === 409) {
          const fresh = await fetch('/api/availability', {
            cache: 'no-store',
          }).then((r) => r.json());
          setAvailability(fresh);
        }
        throw new Error(data.error || 'Could not place the order.');
      }

      router.push(`/orders/${data.order.id}?new=1`);
    } catch (err) {
      setBanner(
        err instanceof Error ? err.message : 'Something went wrong. Try again.'
      );
    } finally {
      setLoading(false);
      setStage('idle');
    }
  }

  const isFull = availability?.state === 'full';
  const nextSlot = availability?.nextSlotAt;
  const submitLabel = `Reserve slot · Pay ${formatMoney(
    quote.total
  )} at collection`;

  return (
    <div id="order-form">
      {banner && (
        <div
          role="alert"
          className="mb-6 border border-[#d8b4ab] bg-[#f7e8e4] px-4 py-3 text-[13.5px] text-[#7d2f24]"
        >
          {banner}
        </div>
      )}

      <form onSubmit={submit} noValidate>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_375px] lg:gap-12">
          <div className="space-y-10">
            {/* 1 — CUSTOMER */}
            <section aria-labelledby="customer-heading">
              <SectionHeading
                number="01"
                id="customer-heading"
                title="Customer details"
                note="So we can reach you about the pages, not to send marketing."
              />
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="name" className="field-label">
                    Full name
                  </label>
                  <input
                    id="name"
                    className="field"
                    autoComplete="name"
                    value={form.customer.name}
                    onChange={(e) => setCustomer('name', e.target.value)}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'name-error' : undefined}
                    data-error-for="name"
                    placeholder="e.g. Ayesha Rao"
                  />
                  {errors.name && (
                    <p id="name-error" className="field-error">
                      {errors.name}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="phone" className="field-label">
                    Mobile number
                  </label>
                  <input
                    id="phone"
                    className="field"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    maxLength={13}
                    value={form.customer.phone}
                    onChange={(e) => setCustomer('phone', e.target.value)}
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? 'phone-error' : 'phone-hint'}
                    data-error-for="phone"
                    placeholder="10-digit mobile"
                  />
                  {errors.phone ? (
                    <p id="phone-error" className="field-error">
                      {errors.phone}
                    </p>
                  ) : (
                    <p id="phone-hint" className="hint mt-1.5">
                      Used for pickup messages only.
                    </p>
                  )}
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="email" className="field-label">
                    Email
                  </label>
                  <input
                    id="email"
                    className="field"
                    type="email"
                    autoComplete="email"
                    value={form.customer.email}
                    onChange={(e) => setCustomer('email', e.target.value)}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'email-error' : 'email-hint'}
                    data-error-for="email"
                    placeholder="you@example.com"
                  />
                  {errors.email ? (
                    <p id="email-error" className="field-error">
                      {errors.email}
                    </p>
                  ) : (
                    <p id="email-hint" className="hint mt-1.5">
                      The receipt and pickup notice go here.
                    </p>
                  )}
                </div>
                <label className="flex cursor-pointer items-start gap-2.5 text-[13px] text-ink/75 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={form.customer.whatsapp}
                    onChange={(e) =>
                      setCustomer('whatsapp', e.target.checked)
                    }
                    className="mt-0.5 h-4 w-4 accent-[#173F35]"
                  />
                  Send pickup updates on WhatsApp
                </label>
              </div>
            </section>

            {/* 2 — ASSIGNMENT */}
            <section aria-labelledby="assignment-heading" className="rule pt-9">
              <SectionHeading
                number="02"
                id="assignment-heading"
                title={isProject ? 'Project details' : 'Assignment details'}
                note={
                  isProject
                    ? 'Tell us the project topic. We draft the report text and format the whole document.'
                    : 'Tell us what is being written. You supply the content.'
                }
              />

              <fieldset className="mt-5">
                <legend className="field-label">Service</legend>
                <div className="grid gap-2 sm:grid-cols-3">
                  {SERVICES.map((s) => {
                    const active = serviceId === s.id;
                    return (
                      <label
                        key={s.id}
                        className={`relative cursor-pointer border p-3.5 transition-colors ${
                          active
                            ? 'border-forest bg-forest/[0.045]'
                            : 'border-line bg-cream hover:border-ink/30'
                        }`}
                      >
                        <input
                          type="radio"
                          name="service"
                          value={s.id}
                          checked={active}
                          onChange={() => chooseService(s.id)}
                          className="sr-only"
                          data-error-for="serviceId"
                        />
                        <span className="flex items-start justify-between gap-3">
                          <span>
                            <span className="block text-[14px] font-medium text-ink">
                              {s.name}
                            </span>
                            <span className="mt-0.5 block text-[12px] leading-snug text-muted">
                              {s.id === 'assignment-papers'
                                ? 'Kaagaz paper · per sheet'
                                : s.id === 'assignment-booklets'
                                  ? 'Your booklet · 1–3 days'
                                  : 'Thermal, spiral or print · 5 days'}
                            </span>
                          </span>
                          <span className="shrink-0 font-display text-[19px] text-forest">
                            ₹
                            {s.id === 'assignment-papers'
                              ? PAPER_SHEET_PRICE
                              : s.id === 'project-reports'
                                ? '299–399'
                                : s.flatPrice ?? s.pricePerPage}
                          </span>
                        </span>
                        <span
                          className={`absolute right-0 top-0 h-0 w-0 border-l-[14px] border-t-[14px] ${
                            active
                              ? 'border-l-transparent border-t-forest'
                              : 'border-l-transparent border-t-transparent'
                          }`}
                          aria-hidden="true"
                        />
                      </label>
                    );
                  })}
                </div>
                {errors.serviceId && (
                  <p className="field-error">{errors.serviceId}</p>
                )}
              </fieldset>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="subject" className="field-label">
                    {isProject ? 'Project title' : 'Subject'}
                  </label>
                  <input
                    id="subject"
                    className="field"
                    value={form.subject}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, subject: e.target.value }));
                      clearError('subject');
                    }}
                    aria-invalid={Boolean(errors.subject)}
                    data-error-for="subject"
                    placeholder={
                      isProject
                        ? 'e.g. Consumer behaviour towards online grocery'
                        : 'e.g. Business Statistics'
                    }
                  />
                  {errors.subject && (
                    <p className="field-error">{errors.subject}</p>
                  )}
                </div>
                {!isProject && (
                <div>
                  {isBooklets ? (
                    <>
                      <label htmlFor="booklets" className="field-label">
                        Number of booklets
                      </label>
                      <div className="flex">
                        <button
                          type="button"
                          onClick={() => {
                            setBooklets((b) => Math.max(1, b - 1));
                            clearError('booklets');
                          }}
                          className="flex w-12 shrink-0 items-center justify-center border border-r-0 border-line bg-paper-deep/50 text-[20px] text-forest hover:bg-paper-deep"
                          aria-label="Remove one booklet"
                        >
                          −
                        </button>
                        <input
                          id="booklets"
                          className="field rounded-none border-x-0 text-center"
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={20}
                          value={booklets}
                          onChange={(e) => {
                            setBooklets(Number(e.target.value));
                            clearError('booklets');
                          }}
                          aria-invalid={Boolean(errors.booklets || errors.pages)}
                          aria-describedby="booklets-hint"
                          data-error-for="booklets"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setBooklets((b) => Math.min(20, b + 1));
                            clearError('booklets');
                          }}
                          className="flex w-12 shrink-0 items-center justify-center border border-l-0 border-line bg-paper-deep/50 text-[20px] text-forest hover:bg-paper-deep"
                          aria-label="Add one booklet"
                        >
                          +
                        </button>
                      </div>
                      {errors.booklets || errors.pages ? (
                        <p className="field-error">
                          {errors.booklets || errors.pages}
                        </p>
                      ) : (
                        <p id="booklets-hint" className="hint mt-1.5">
                          Up to 20 booklets. The flat rate applies to each one.
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      <label htmlFor="pages" className="field-label">
                        {isAssignment
                          ? 'Number of pages'
                          : `Number of ${service.unit}s`}
                      </label>
                      <div className="flex">
                        <button
                          type="button"
                          onClick={() => {
                            setPages((p) =>
                              Math.max(
                                isAssignment ? 2 : service.minPages,
                                p - 1
                              )
                            );
                            clearError('pages');
                          }}
                          className="flex w-12 shrink-0 items-center justify-center border border-r-0 border-line bg-paper-deep/50 text-[20px] text-forest hover:bg-paper-deep"
                          aria-label={`Remove one ${service.unit}`}
                        >
                          −
                        </button>
                        <input
                          id="pages"
                          className="field rounded-none border-x-0 text-center"
                          type="number"
                          inputMode="numeric"
                          min={isAssignment ? 2 : service.minPages}
                          max={500}
                          value={pages}
                          onChange={(e) => {
                            setPages(Number(e.target.value));
                            clearError('pages');
                          }}
                          aria-invalid={Boolean(errors.pages)}
                          aria-describedby="pages-hint"
                          data-error-for="pages"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setPages((p) => Math.min(500, p + 1));
                            clearError('pages');
                          }}
                          className="flex w-12 shrink-0 items-center justify-center border border-l-0 border-line bg-paper-deep/50 text-[20px] text-forest hover:bg-paper-deep"
                          aria-label={`Add one ${service.unit}`}
                        >
                          +
                        </button>
                      </div>
                      {errors.pages ? (
                        <p className="field-error">{errors.pages}</p>
                      ) : (
                        <p id="pages-hint" className="hint mt-1.5">
                          {isAssignment
                            ? 'Minimum 2 pages. Each sheet is written front and back.'
                            : `Minimum ${service.minPages}; up to 500.`}
                        </p>
                      )}
                    </>
                  )}
                </div>
                )}

                <div className="sm:col-span-2">
                  <label htmlFor="topic" className="field-label">
                    {isProject
                      ? 'What should the report cover?'
                      : 'Topic, unit or question reference'}
                  </label>
                  <textarea
                    id="topic"
                    className={`field resize-y ${
                      isProject ? 'min-h-[120px]' : 'min-h-[86px]'
                    }`}
                    value={form.topic}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, topic: e.target.value }));
                      clearError('topic');
                    }}
                    aria-invalid={Boolean(errors.topic)}
                    data-error-for="topic"
                    placeholder={
                      isProject
                        ? 'Course, university, chapters or sections needed, word count, citation style, and any format the college requires.'
                        : 'e.g. Unit 3 — all five questions from the question paper. Photo attached on WhatsApp.'
                    }
                  />
                  {errors.topic && (
                    <p className="field-error">{errors.topic}</p>
                  )}
                </div>

                {!isProject && (
                  <>
                <div>
                  <label htmlFor="language" className="field-label">
                    Language
                  </label>
                  <select
                    id="language"
                    className="field"
                    value={form.language}
                    onChange={(e) => {
                      setForm((f) => ({
                        ...f,
                        language: e.target.value as Language,
                      }));
                      clearError('language');
                    }}
                  >
                    {LANGUAGES.map((lang) => (
                      <option key={lang}>{lang}</option>
                    ))}
                  </select>
                  {form.language !== 'English' &&
                    (isAssignment ? (
                      <p className="hint mt-1.5">
                        No extra charge for assignments.
                      </p>
                    ) : (
                      <p className="hint mt-1.5">
                        +₹8 per page for this script.
                      </p>
                    ))}
                </div>

                <div>
                  <span className="field-label">Handwriting style</span>
                  <div className="flex gap-2">
                    {STYLES.map((style) => (
                      <label
                        key={style}
                        className={`flex-1 cursor-pointer border px-2 py-2.5 text-center text-[12.5px] transition-colors ${
                          form.style === style
                            ? 'border-forest bg-forest/[0.06] text-forest'
                            : 'border-line bg-cream text-ink/70 hover:border-ink/30'
                        }`}
                      >
                        <input
                          type="radio"
                          name="style"
                          value={style}
                          checked={form.style === style}
                          onChange={() => {
                            setForm((f) => ({ ...f, style }));
                            clearError('style');
                          }}
                          className="sr-only"
                        />
                        {style}
                      </label>
                    ))}
                  </div>
                </div>
                  </>
                )}

                {isProject && (
                  <div className="sm:col-span-2 border border-line bg-paper-deep/30 px-4 py-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="field-label !mb-0">Binding</span>
                      <span className="text-[12px] text-muted">
                        {quote.workingDays} working days · report text included
                      </span>
                    </div>
                    <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                      {(
                        [
                          'thermal',
                          'spiral',
                          'none',
                        ] as ProjectBinding[]
                      ).map((binding) => {
                        const active = projectBinding === binding;
                        return (
                          <label
                            key={binding}
                            className={`flex cursor-pointer flex-col gap-1 border p-3 ${
                              active
                                ? 'border-forest bg-forest/[0.045]'
                                : 'border-line bg-cream hover:border-ink/30'
                            }`}
                          >
                            <input
                              type="radio"
                              name="projectBinding"
                              value={binding}
                              checked={active}
                              onChange={() => {
                                setProjectBinding(binding);
                                clearError('projectBinding');
                              }}
                              className="sr-only"
                              data-error-for="projectBinding"
                            />
                            <span className="text-[13px] font-medium leading-snug">
                              {PROJECT_BINDING_LABELS[binding]}
                            </span>
                            <span className="flex items-baseline justify-between gap-2">
                              <span className="text-[11px] text-muted">
                                {PROJECT_BINDING_NOTES[binding]}
                              </span>
                              <span className="font-display text-[19px] text-forest">
                                ₹{PROJECT_BINDING_RATES[binding]}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    <p className="mt-2 text-[12px] leading-relaxed text-muted">
                      We write the report text from your topic and notes, then
                      format it with headings and sections. Payment is at
                      collection.
                    </p>
                    {errors.projectBinding && (
                      <p className="field-error">{errors.projectBinding}</p>
                    )}
                  </div>
                )}

                {!isProject && (
                <div className="sm:col-span-2">
                  {isBooklets ? (
                    <>
                      <span className="field-label">Turnaround</span>
                      <div className="grid gap-2 sm:grid-cols-3">
                        {(
                          [
                            { plan: '3-day' as BookletPlan, note: 'Most relaxed' },
                            { plan: '2-day' as BookletPlan, note: 'Quicker' },
                            { plan: '1-day' as BookletPlan, note: 'Next day' },
                          ]
                        ).map((option) => {
                          const active = bookletPlan === option.plan;
                          return (
                            <label
                              key={option.plan}
                              className={`flex cursor-pointer flex-col gap-1 border p-3.5 ${
                                active
                                  ? 'border-forest bg-forest/[0.045]'
                                  : 'border-line bg-cream hover:border-ink/30'
                              }`}
                            >
                              <input
                                type="radio"
                                name="bookletPlan"
                                value={option.plan}
                                checked={active}
                                onChange={() => {
                                  setBookletPlan(option.plan);
                                  clearError('bookletPlan');
                                }}
                                className="sr-only"
                                data-error-for="bookletPlan"
                              />
                              <span className="flex items-baseline justify-between gap-2">
                                <span className="text-[14px] font-medium">
                                  {BOOKLET_PLAN_LABELS[option.plan]}
                                </span>
                                <span className="font-display text-[19px] text-forest">
                                  ₹{BOOKLET_RATES[option.plan]}
                                </span>
                              </span>
                              <span className="text-[11.5px] text-muted">
                                {option.note} · per booklet
                              </span>
                            </label>
                          );
                        })}
                      </div>
                      <p className="hint mt-1.5">
                        The turnaround starts when we receive your booklets.
                      </p>
                      {errors.bookletPlan && (
                        <p className="field-error">{errors.bookletPlan}</p>
                      )}
                    </>
                  ) : isPapers ? (
                    <div className="border border-line bg-paper-deep/30 px-4 py-3">
                      <p className="text-[12.5px] text-muted">
                        Paper turnaround
                      </p>
                      <p className="mt-0.5 text-[13.5px] font-medium text-forest">
                        {quote.workingDays}{' '}
                        {quote.workingDays === 1 ? 'working day' : 'working days'}
                        <span className="ml-2 font-normal text-muted">
                          for {pages} pages · {quote.sheets}{' '}
                          {quote.sheets === 1 ? 'sheet' : 'sheets'}
                        </span>
                      </p>
                      <p className="mt-1 text-[12px] leading-relaxed text-muted">
                        We write about 20 pages a day. Each sheet is written
                        front and back.
                      </p>
                    </div>
                  ) : (
                    <>
                      <span className="field-label">Delivery speed</span>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <label
                          className={`flex cursor-pointer items-start gap-3 border p-3.5 ${
                            form.urgency === 'standard'
                              ? 'border-forest bg-forest/[0.045]'
                              : 'border-line bg-cream hover:border-ink/30'
                          }`}
                        >
                          <input
                            type="radio"
                            name="urgency"
                            checked={form.urgency === 'standard'}
                            onChange={() => {
                              setForm((f) => ({ ...f, urgency: 'standard' }));
                              clearError('urgency');
                            }}
                            className="mt-1 h-4 w-4 accent-[#173F35]"
                          />
                          <span>
                            <span className="flex flex-wrap items-baseline gap-2 text-[14px] font-medium">
                              Standard
                              <span className="text-[12px] font-normal text-muted">
                                {service.standardDays}–{service.standardDays + 1}{' '}
                                working days
                              </span>
                            </span>
                            <span className="mt-0.5 block text-[12px] text-muted">
                              Included in the per-page price.
                            </span>
                          </span>
                        </label>
                        <label
                          className={`flex cursor-pointer items-start gap-3 border p-3.5 ${
                            form.urgency === 'express'
                              ? 'border-forest bg-forest/[0.045]'
                              : 'border-line bg-cream hover:border-ink/30'
                          }`}
                        >
                          <input
                            type="radio"
                            name="urgency"
                            checked={form.urgency === 'express'}
                            onChange={() => {
                              setForm((f) => ({ ...f, urgency: 'express' }));
                              clearError('urgency');
                            }}
                            className="mt-1 h-4 w-4 accent-[#173F35]"
                          />
                          <span>
                            <span className="flex flex-wrap items-baseline gap-2 text-[14px] font-medium">
                              Express
                              <span className="text-[12px] font-normal text-muted">
                                {service.expressDays}–{service.expressDays + 1}{' '}
                                working days
                              </span>
                            </span>
                            <span className="mt-0.5 block text-[12px] text-muted">
                              +25% · subject to a free slot.
                            </span>
                          </span>
                        </label>
                      </div>
                    </>
                  )}
                </div>
                )}

                <div className="sm:col-span-2">
                  <label htmlFor="notes" className="field-label">
                    {isProject ? 'Additional project notes' : 'Format notes'}{' '}
                    <span className="normal-case tracking-normal text-muted">(optional)</span>
                  </label>
                  <textarea
                    id="notes"
                    className="field min-h-[74px] resize-y"
                    value={form.notes}
                    maxLength={1200}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, notes: e.target.value }))
                    }
                    placeholder={
                      isProject
                        ? 'Deadline, college format, sample report, or anything else we should know…'
                        : 'Margins, ink colour, diagram instructions, index format…'
                    }
                  />
                  <p className="hint mt-1.5">
                    {isProject
                      ? 'We will ask for your notes, sample report or reference material after the slot is confirmed.'
                      : 'Please do not paste the whole assignment here. We will ask for the source file after the slot is confirmed.'}
                  </p>
                </div>
              </div>
            </section>

            {/* 3 — COLLECTION */}
            <section aria-labelledby="collection-heading" className="rule pt-9">
              <SectionHeading
                number="03"
                id="collection-heading"
                title="Collection details"
                note="Pick up from a counter, or ask us to come to you."
              />

              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                <label
                  className={`flex cursor-pointer items-start gap-3 border p-4 ${
                    form.collectionMethod === 'studio'
                      ? 'border-forest bg-forest/[0.045]'
                      : 'border-line bg-cream hover:border-ink/30'
                  }`}
                >
                  <input
                    type="radio"
                    name="collection"
                    checked={form.collectionMethod === 'studio'}
                    onChange={() => chooseCollection('studio')}
                    className="mt-1 h-4 w-4 accent-[#173F35]"
                  />
                  <span>
                    <span className="flex items-baseline justify-between gap-2 text-[14px] font-medium">
                      Studio pickup <span className="text-[12px] text-forest">Free</span>
                    </span>
                    <span className="mt-0.5 block text-[12px] leading-relaxed text-muted">
                      Choose one of six pickup points across Hyderabad.
                    </span>
                  </span>
                </label>
                <label
                  className={`flex cursor-pointer items-start gap-3 border p-4 ${
                    form.collectionMethod === 'doorstep'
                      ? 'border-forest bg-forest/[0.045]'
                      : 'border-line bg-cream hover:border-ink/30'
                  }`}
                >
                  <input
                    type="radio"
                    name="collection"
                    checked={form.collectionMethod === 'doorstep'}
                    onChange={() => chooseCollection('doorstep')}
                    className="mt-1 h-4 w-4 accent-[#173F35]"
                  />
                  <span>
                    <span className="flex items-baseline justify-between gap-2 text-[14px] font-medium">
                      Doorstep <span className="text-[12px] text-forest">₹99</span>
                    </span>
                    <span className="mt-0.5 block text-[12px] leading-relaxed text-muted">
                      Pickup and return within Hyderabad.
                    </span>
                  </span>
                </label>
              </div>

              {form.collectionMethod === 'studio' ? (
                <div className="mt-4">
                  <label htmlFor="location" className="field-label">
                    Collection point
                  </label>
                  <select
                    id="location"
                    className="field"
                    value={form.locationId}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, locationId: e.target.value }));
                      clearError('locationId');
                    }}
                    aria-invalid={Boolean(errors.locationId)}
                    data-error-for="locationId"
                  >
                    {LOCATIONS.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.area} — {l.landmark}
                      </option>
                    ))}
                  </select>
                  {errors.locationId && (
                    <p className="field-error">{errors.locationId}</p>
                  )}
                  {location && (
                    <div className="mt-3 border-l-2 border-forest/25 pl-3">
                      <p className="text-[12.5px] text-forest">{location.hours}</p>
                      <p className="mt-0.5 text-[12px] text-muted">
                        {location.note}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-4">
                  <label htmlFor="address" className="field-label">
                    Pickup and return address
                  </label>
                  <textarea
                    id="address"
                    className="field min-h-[86px] resize-y"
                    value={form.address}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, address: e.target.value }));
                      clearError('address');
                    }}
                    aria-invalid={Boolean(errors.address)}
                    data-error-for="address"
                    placeholder="Flat, building, street, area, landmark, pin code"
                  />
                  {errors.address ? (
                    <p className="field-error">{errors.address}</p>
                  ) : (
                    <p className="hint mt-1.5">
                      We cover Hyderabad city. If you are outside the ORR, call
                      before ordering.
                    </p>
                  )}
                </div>
              )}

              <div className="mt-4 flex flex-col gap-1 border border-line bg-paper-deep/30 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[12.5px] text-muted">
                  Estimated ready date
                </p>
                <p className="text-[13.5px] font-medium text-forest">
                  {formatDate(quote.readyBy)}
                  <span className="ml-2 font-normal text-muted">
                    ({quote.workingDays} working days)
                  </span>
                </p>
              </div>
            </section>

            {/* 4 — PAYMENT */}
            <section aria-labelledby="payment-heading" className="rule pt-9">
              <SectionHeading
                number="04"
                id="payment-heading"
                title="Payment"
                note="Payment is collected at pickup only. Check the summary below, then reserve your slot."
              />

              <div className="mt-5 border border-line bg-paper-deep/25 p-4 lg:hidden">
                <MobileSummary
                  serviceName={service.name}
                  unit={service.unit}
                  pages={pages}
                  language={form.language}
                  urgency={form.urgency}
                  isProject={isProject}
                  collectionLabel={
                    form.collectionMethod === 'studio'
                      ? location?.area ?? 'Studio pickup'
                      : 'Doorstep pickup'
                  }
                  readyBy={quote.readyBy}
                  quote={quote}
                  paymentMethod={form.paymentMethod}
                />
              </div>

              <div className="mt-4 border border-forest/25 bg-forest/[0.045] p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-[14px] font-medium text-ink">
                    Pay at collection
                  </p>
                  <p className="text-[11px] uppercase tracking-[0.1em] text-forest">
                    No online payment
                  </p>
                </div>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                  Your slot is confirmed now. The amount is paid when you collect
                  the work. This keeps the process simple and lets you check the
                  pages before paying.
                </p>
                <p className="mt-2 text-[12px] text-ink/70">
                  More details: call{' '}
                  <a
                    href="tel:+919515593460"
                    className="font-medium text-forest underline decoration-forest/30 underline-offset-2"
                  >
                    +91 95155 93460
                  </a>
                  .
                </p>
              </div>

              <div className="mt-5">
                <label className="flex cursor-pointer items-start gap-2.5 text-[12.5px] leading-relaxed text-ink/75">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => {
                      setConsent(e.target.checked);
                      clearError('consent');
                    }}
                    aria-invalid={Boolean(errors.consent)}
                    data-error-for="consent"
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#173F35]"
                  />
                  <span>
                    {isProject ? (
                      <>
                        I confirm the topic and notes are mine to use, and I
                        will review the drafted report before submitting it.
                      </>
                    ) : (
                      <>
                        I am sending my own content to be written out. I
                        understand Kaagaz is a handwriting service and does not
                        write or invent academic answers.
                      </>
                    )}
                  </span>
                </label>
                {errors.consent && (
                  <p className="field-error">{errors.consent}</p>
                )}
              </div>

              {isFull ? (
                <div className="mt-5 border border-[#d8b4ab] bg-[#f7e8e4] p-4">
                  <p className="text-[13.5px] font-medium text-[#7d2f24]">
                    The writing desk is full — all slots are taken.
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[#7d2f24]/80">
                    {nextSlot
                      ? `The next slot is expected around ${formatDate(nextSlot)}. Orders open automatically when a current one is completed.`
                      : 'Call the studio and we will let you know when a slot opens.'}
                  </p>
                </div>
              ) : (
                <p className="mt-4 text-[12px] leading-relaxed text-muted">
                  {availability
                    ? `${availability.remaining} of ${availability.capacity} writing slots are open.`
                    : 'Checking the writing desk…'}{' '}
                  Your slot is confirmed immediately. Payment is due when you
                  collect the pages.
                </p>
              )}

              <button
                type="submit"
                disabled={loading || isFull}
                className="btn-primary mt-5 w-full !min-h-[52px]"
              >
                {stage === 'submitting'
                  ? 'Holding your slot…'
                  : isFull
                    ? 'The desk is full'
                    : submitLabel}
              </button>
              <p className="mt-2 text-center text-[11.5px] text-muted">
                You will see the order number and full receipt on the next
                screen.
              </p>
            </section>
          </div>

          {/* DESKTOP SUMMARY */}
          <aside className="hidden lg:block">
            <div className="sticky top-[94px] border border-line bg-cream">
              <div className="border-b border-line px-5 py-4">
                <div className="flex items-center justify-between">
                  <p className="eyebrow">Order summary</p>
                  <span className="text-[10.5px] uppercase tracking-[0.12em] text-muted">
                    No. assigned on payment
                  </span>
                </div>
              </div>
              <div className="p-5">
                <SummaryLines
                  serviceName={service.name}
                  unit={service.unit}
                  pages={pages}
                  language={form.language}
                  urgency={form.urgency}
                  isProject={isProject}
                  collectionLabel={
                    form.collectionMethod === 'studio'
                      ? location?.area ?? 'Studio pickup'
                      : 'Doorstep pickup'
                  }
                  readyBy={quote.readyBy}
                  paymentMethod={form.paymentMethod}
                  quote={quote}
                />
              </div>
            </div>
          </aside>
        </div>
      </form>
    </div>
  );
}

function SectionHeading({
  number,
  id,
  title,
  note,
}: {
  number: string;
  id: string;
  title: string;
  note: string;
}) {
  return (
    <div className="flex items-start gap-4">
      <span className="mt-1 font-display text-[13px] text-muted/75">
        {number}
      </span>
      <div>
        <h2 id={id} className="font-display text-[24px] leading-tight text-ink">
          {title}
        </h2>
        <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{note}</p>
      </div>
    </div>
  );
}

function SummaryLines({
  serviceName,
  unit,
  pages,
  language,
  urgency,
  isProject,
  collectionLabel,
  readyBy,
  paymentMethod,
  quote,
}: {
  serviceName: string;
  unit: string;
  pages: number;
  language: Language;
  urgency: Urgency;
  isProject: boolean;
  collectionLabel: string;
  readyBy: string;
  paymentMethod: 'online' | 'at-collection';
  quote: ReturnType<typeof quoteOrder>;
}) {
  return (
    <>
      <div>
        <p className="font-display text-[23px] leading-tight text-ink">
          {serviceName}
        </p>
        <p className="mt-1 text-[12.5px] text-muted">
          {isProject
            ? `${PROJECT_BINDING_LABELS[
                quote.projectBinding ?? DEFAULT_PROJECT_BINDING
              ]} · Report text & formatting`
            : quote.writingSurface === 'booklet'
              ? `${quote.booklets} ${quote.booklets === 1 ? 'booklet' : 'booklets'}`
              : `${pages} ${pages === 1 ? unit : `${unit}s`}`}{' '}
          {isProject
            ? null
            : `· ${language} · ${
                quote.writingSurface === 'booklet'
                  ? BOOKLET_PLAN_LABELS[quote.bookletPlan ?? '3-day']
                  : quote.writingSurface === 'paper'
                    ? 'Paper'
                    : urgency === 'express'
                      ? 'Express'
                      : 'Standard'
              }`}
        </p>
      </div>

      <dl className="mt-5 space-y-2.5 border-t border-line pt-4 text-[13px]">
        <div className="flex justify-between gap-3">
          {isProject ? (
            <dt className="text-ink/65">
              Project report —{' '}
              {
                PROJECT_BINDING_LABELS[
                  quote.projectBinding ?? DEFAULT_PROJECT_BINDING
                ]
              }
            </dt>
          ) : quote.writingSurface === 'booklet' ? (
            <dt className="text-ink/65">
              {quote.booklets} × ₹
              {Math.round(quote.base / Math.max(quote.booklets ?? 1, 1))} booklet
            </dt>
          ) : quote.writingSurface === 'paper' ? (
            <dt className="text-ink/65">
              {quote.sheets} × ₹{PAPER_SHEET_PRICE} sheet (front &amp; back)
            </dt>
          ) : (
            <dt className="text-ink/65">
              {pages} × ₹{quote.base / Math.max(pages, 1)}
            </dt>
          )}
          <dd>{formatMoney(quote.base)}</dd>
        </div>
        {quote.languageFee > 0 && (
          <div className="flex justify-between gap-3">
            <dt className="text-ink/65">Non-English script</dt>
            <dd>{formatMoney(quote.languageFee)}</dd>
          </div>
        )}
        {quote.rushFee > 0 && (
          <div className="flex justify-between gap-3">
            <dt className="text-ink/65">Express writing</dt>
            <dd>{formatMoney(quote.rushFee)}</dd>
          </div>
        )}
        {quote.pickupFee > 0 && (
          <div className="flex justify-between gap-3">
            <dt className="text-ink/65">Doorstep pickup</dt>
            <dd>{formatMoney(quote.pickupFee)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-3">
          <dt className="text-ink/65">
            {isProject
              ? 'Report text & formatting'
              : quote.writingSurface === 'booklet'
                ? 'Booklet'
                : 'Paper & stationery'}
          </dt>
          <dd className="text-muted">
            {isProject
              ? 'Included'
              : quote.writingSurface === 'booklet'
                ? 'Supplied by you'
                : 'Included'}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex items-baseline justify-between border-t border-ink/20 pt-4">
        <p className="text-[13px] font-medium">Total</p>
        <p className="font-display text-[29px] leading-none text-forest">
          {formatMoney(quote.total)}
        </p>
      </div>

      <dl className="mt-5 space-y-3 border-t border-line pt-4 text-[12.5px]">
        <div>
          <dt className="text-[10.5px] uppercase tracking-[0.13em] text-muted">
            Collection
          </dt>
          <dd className="mt-0.5 text-ink/80">{collectionLabel}</dd>
        </div>
        <div>
          <dt className="text-[10.5px] uppercase tracking-[0.13em] text-muted">
            Ready by
          </dt>
          <dd className="mt-0.5 text-forest">{formatDate(readyBy)}</dd>
          <dd className="text-[11px] text-muted">
            {quote.workingDays} working days
          </dd>
        </div>
        <div>
          <dt className="text-[10.5px] uppercase tracking-[0.13em] text-muted">
            Payment
          </dt>
          <dd className="mt-0.5 text-ink/80">
            {paymentMethod === 'online' ? 'Pay online' : 'Pay at collection'}
          </dd>
        </div>
      </dl>

      <p className="mt-4 border-t border-line pt-3 text-[11px] leading-relaxed text-muted">
        {isProject
          ? `The ${formatMoney(
              PROJECT_BINDING_RATES[
                quote.projectBinding ?? DEFAULT_PROJECT_BINDING
              ]
            )} fee includes the report text, formatting and ${
              quote.projectBinding === 'none'
                ? 'printed pages'
                : 'binding'
            }. Payment is at collection.`
          : quote.writingSurface === 'booklet'
            ? 'The booklet is supplied by you. Tax is included. Payment is at collection.'
            : 'Prices include paper and basic stationery. Tax is included. Payment is at collection.'}
      </p>
    </>
  );
}

function MobileSummary({
  serviceName,
  unit,
  pages,
  language,
  urgency,
  isProject,
  collectionLabel,
  readyBy,
  quote,
  paymentMethod,
}: {
  serviceName: string;
  unit: string;
  pages: number;
  language: Language;
  urgency: Urgency;
  isProject: boolean;
  collectionLabel: string;
  readyBy: string;
  quote: ReturnType<typeof quoteOrder>;
  paymentMethod: 'online' | 'at-collection';
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <p className="text-[13.5px] font-medium text-ink">{serviceName}</p>
          <p className="mt-0.5 text-[12px] text-muted">
            {isProject
              ? `${PROJECT_BINDING_LABELS[
                  quote.projectBinding ?? DEFAULT_PROJECT_BINDING
                ]} · Report text & formatting`
              : `${quote.writingSurface === 'booklet'
                  ? `${quote.booklets} ${quote.booklets === 1 ? 'booklet' : 'booklets'}`
                  : `${pages} ${pages === 1 ? unit : `${unit}s`}`} · ${language} · ${
                  quote.writingSurface === 'booklet'
                    ? BOOKLET_PLAN_LABELS[quote.bookletPlan ?? '3-day']
                    : quote.writingSurface === 'paper'
                      ? 'Paper'
                      : urgency === 'express'
                        ? 'Express'
                        : 'Standard'
                }`}
          </p>
        </div>
        <p className="shrink-0 font-display text-[24px] text-forest">
          {formatMoney(quote.total)}
        </p>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-3 text-[12px]">
        <div>
          <dt className="text-[10px] uppercase tracking-[0.12em] text-muted">
            Collection
          </dt>
          <dd className="text-ink/75">{collectionLabel}</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-[0.12em] text-muted">
            Ready by
          </dt>
          <dd className="text-forest">{formatDate(readyBy)}</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-[0.12em] text-muted">
            Payment
          </dt>
          <dd className="text-ink/75">
            {paymentMethod === 'online' ? 'Pay online' : 'At collection'}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-[0.12em] text-muted">
            Includes
          </dt>
          <dd className="text-ink/75">
            {isProject
              ? 'Report text & formatting'
              : quote.writingSurface === 'booklet'
                ? 'Your booklet'
                : 'Paper & stationery'}
          </dd>
        </div>
      </dl>
    </div>
  );
}
