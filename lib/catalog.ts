import type {
  BookletPlan,
  CollectionMethod,
  Language,
  OrderInput,
  ProjectBinding,
  Quote,
  Service,
  ServiceId,
  Urgency,
  WritingSurface,
} from './types';

export const ACTIVE_ORDER_LIMIT = 50;
export const HOLD_MINUTES = 30;
export const DOORSTEP_FEE = 99;

/** Assignment writing: flat fee per booklet, depending on turnaround. */
export const BOOKLET_RATES: Record<BookletPlan, number> = {
  '3-day': 80,
  '2-day': 120,
  '1-day': 150,
};

export const BOOKLET_PLAN_DAYS: Record<BookletPlan, number> = {
  '3-day': 3,
  '2-day': 2,
  '1-day': 1,
};

export const BOOKLET_PLAN_LABELS: Record<BookletPlan, string> = {
  '3-day': '3 days',
  '2-day': '2 days',
  '1-day': '1 day',
};

/** Kaagaz paper: one sheet, written front and back (2 pages). */
export const PAPER_SHEET_PRICE = 15;
export const PAPER_PAGES_PER_SHEET = 2;
/** Roughly one working day of writing per 20 pages. */
export const PAPER_PAGES_PER_DAY = 20;

/** Project reports are priced by the binding chosen for the whole document. */
export const PROJECT_BINDING_RATES: Record<ProjectBinding, number> = {
  thermal: 399,
  spiral: 349,
  none: 299,
};

export const PROJECT_BINDING_LABELS: Record<ProjectBinding, string> = {
  thermal: 'Thermal binding',
  spiral: 'Spiral binding',
  none: 'Without binding (print-only)',
};

export const PROJECT_BINDING_NOTES: Record<ProjectBinding, string> = {
  thermal: 'Hard thermal cover',
  spiral: 'Spiral-bound pages',
  none: 'Printed pages only',
};

export const DEFAULT_PROJECT_BINDING: ProjectBinding = 'thermal';
export const PROJECT_REPORT_DAYS = 5;

export const SERVICES: Service[] = [
  {
    id: 'assignment-papers',
    name: 'Assignment papers',
    unit: 'page',
    pricePerPage: PAPER_SHEET_PRICE,
    minPages: 2,
    standardDays: 1,
    expressDays: 1,
    blurb: 'Neat handwriting on Kaagaz paper, written front and back.',
    detail:
      'We follow your question paper, rubric and preferred format. Each sheet is written on both sides, at roughly 20 pages per working day.',
  },
  {
    id: 'assignment-booklets',
    name: 'Assignment booklets',
    unit: 'booklet',
    pricePerPage: BOOKLET_RATES['3-day'],
    flatPrice: BOOKLET_RATES['3-day'],
    minPages: 1,
    standardDays: 3,
    expressDays: 1,
    blurb: 'Your own assignment booklet, written to the format you need.',
    detail:
      'Bring your college booklet and we write it in the turnaround you choose: 3 days, 2 days or next day.',
  },
  {
    id: 'project-reports',
    name: 'Project reports',
    unit: 'page',
    pricePerPage: PROJECT_BINDING_RATES.none,
    flatPrice: PROJECT_BINDING_RATES.none,
    minPages: 20,
    standardDays: PROJECT_REPORT_DAYS,
    expressDays: PROJECT_REPORT_DAYS,
    blurb:
      'The full report written, structured and formatted from your project topic.',
    detail:
      'We develop the report text from the topic and notes you give us, then lay it out with proper headings and sections. Choose thermal binding, spiral binding or print-only pages.',
  },
];

export const LANGUAGES: Language[] = ['English', 'Hindi', 'Telugu', 'Urdu'];
export const STYLES = ['Neat print', 'Cursive', 'Exam style'] as const;

export function getService(id: ServiceId): Service {
  const found = SERVICES.find((s) => s.id === id);
  if (!found) throw new Error('Unknown service');
  return found;
}

/** Adds working days, skipping Sundays. */
export function addWorkingDays(from: Date, days: number): Date {
  const date = new Date(from.getTime());
  let added = 0;
  while (added < days) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() !== 0) added += 1;
  }
  return date;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatMoney(value: number): string {
  return '₹' + value.toLocaleString('en-IN');
}

export function sheetsForPages(pages: number): number {
  return Math.max(1, Math.ceil(Math.max(1, pages) / PAPER_PAGES_PER_SHEET));
}

export function paperWorkingDays(pages: number): number {
  return Math.max(1, Math.ceil(Math.max(1, pages) / PAPER_PAGES_PER_DAY));
}

export function quoteOrder(input: {
  serviceId: ServiceId;
  pages: number;
  language: Language;
  urgency: Urgency;
  collectionMethod: CollectionMethod;
  writingSurface?: WritingSurface;
  bookletPlan?: BookletPlan;
  booklets?: number;
  projectBinding?: ProjectBinding;
  from?: Date;
}): Quote {
  const service = getService(input.serviceId);
  const pages = Math.max(0, Math.floor(input.pages || 0));
  const pickupFee = input.collectionMethod === 'doorstep' ? DOORSTEP_FEE : 0;
  const from = input.from ?? new Date();

  if (input.serviceId === 'assignment-papers') {
    const sheets = sheetsForPages(pages);
    const base = sheets * PAPER_SHEET_PRICE;
    const workingDays = paperWorkingDays(pages);
    return {
      base,
      languageFee: 0,
      rushFee: 0,
      pickupFee,
      total: base + pickupFee,
      workingDays,
      readyBy: addWorkingDays(from, workingDays).toISOString(),
      writingSurface: 'paper',
      sheets,
    };
  }

  if (input.serviceId === 'assignment-booklets') {
    const plan = BOOKLET_RATES[input.bookletPlan as BookletPlan]
      ? (input.bookletPlan as BookletPlan)
      : '3-day';
    const booklets = Math.min(
      20,
      Math.max(1, Math.floor(input.booklets || 1))
    );
    const base = BOOKLET_RATES[plan] * booklets;
    const workingDays = BOOKLET_PLAN_DAYS[plan];
    return {
      base,
      languageFee: 0,
      rushFee: 0,
      pickupFee,
      total: base + pickupFee,
      workingDays,
      readyBy: addWorkingDays(from, workingDays).toISOString(),
      writingSurface: 'booklet',
      bookletPlan: plan,
      booklets,
    };
  }

  if (input.serviceId === 'project-reports') {
    const projectBinding: ProjectBinding =
      input.projectBinding && PROJECT_BINDING_RATES[input.projectBinding]
        ? input.projectBinding
        : DEFAULT_PROJECT_BINDING;
    const base = PROJECT_BINDING_RATES[projectBinding];
    return {
      base,
      languageFee: 0,
      rushFee: 0,
      pickupFee,
      total: base + pickupFee,
      workingDays: PROJECT_REPORT_DAYS,
      readyBy: addWorkingDays(from, PROJECT_REPORT_DAYS).toISOString(),
      projectBinding,
    };
  }

  const base = pages * service.pricePerPage;
  return {
    base,
    languageFee: 0,
    rushFee: 0,
    pickupFee,
    total: base + pickupFee,
    workingDays: service.standardDays,
    readyBy: addWorkingDays(from, service.standardDays).toISOString(),
  };
}

export function validateOrderInput(
  input: Partial<OrderInput>
): { ok: true; value: OrderInput } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const customer = input.customer || ({} as OrderInput['customer']);

  const name = (customer.name || '').trim();
  const phone = (customer.phone || '').replace(/\D/g, '');
  const email = (customer.email || '').trim();

  if (name.length < 2) errors.name = 'Enter your full name.';
  else if (name.length > 100) errors.name = 'Keep your name under 100 characters.';
  if (!/^[6-9]\d{9}$/.test(phone))
    errors.phone = 'Enter a valid 10-digit mobile number.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    errors.email = 'Enter a valid email address.';
  else if (email.length > 254) errors.email = 'Keep your email under 254 characters.';

  let service: Service | null = null;
  try {
    service = getService(input.serviceId as ServiceId);
  } catch {
    errors.serviceId = 'Choose a service.';
  }

  const isProject = input.serviceId === 'project-reports';
  const isPapers = input.serviceId === 'assignment-papers';
  const isBooklets = input.serviceId === 'assignment-booklets';

  let pages = Number(input.pages);
  if (isProject) {
    pages = 20;
  } else if (isBooklets) {
    pages = 0;
  } else if (!Number.isInteger(pages) || pages <= 0) {
    errors.pages = 'Enter the number of pages.';
  } else if (pages < 2) {
    errors.pages = 'Paper orders start at 2 pages (one sheet, front and back).';
  } else if (pages > 500) {
    errors.pages = 'For more than 500 pages, please call the studio.';
  }

  let writingSurface: WritingSurface | undefined;
  let bookletPlan: BookletPlan | undefined;
  let booklets: number | undefined;
  let projectBinding: ProjectBinding | undefined;

  if (isPapers) writingSurface = 'paper';

  if (isProject) {
    if (
      input.projectBinding !== 'thermal' &&
      input.projectBinding !== 'spiral' &&
      input.projectBinding !== 'none'
    ) {
      errors.projectBinding = 'Choose a project binding option.';
    } else {
      projectBinding = input.projectBinding;
    }
  }

  if (isBooklets) {
    writingSurface = 'booklet';

    if (
      input.bookletPlan !== '3-day' &&
      input.bookletPlan !== '2-day' &&
      input.bookletPlan !== '1-day'
    ) {
      errors.bookletPlan = 'Choose a booklet turnaround.';
    } else {
      bookletPlan = input.bookletPlan;
    }

    const count = Number(input.booklets ?? 1);
    if (!Number.isInteger(count) || count < 1) {
      errors.booklets = 'Enter at least one booklet.';
    } else if (count > 20) {
      errors.booklets = 'For more than 20 booklets, please call the studio.';
    } else {
      booklets = count;
    }
  }

  const subject = (input.subject || '').trim();
  if (subject.length < (isProject ? 3 : 2)) {
    errors.subject = isProject
      ? 'Enter the project title.'
      : 'Enter the subject.';
  } else if (subject.length > 200) {
    errors.subject = 'Keep the subject under 200 characters.';
  }

  const topic = (input.topic || '').trim();
  if (topic.length < (isProject ? 10 : 3)) {
    errors.topic = isProject
      ? 'Describe what the project report should cover.'
      : 'Add the topic, unit or question reference.';
  } else if (topic.length > 2000) {
    errors.topic = 'Keep the topic under 2000 characters.';
  }

  const language = LANGUAGES.includes(input.language as Language)
    ? (input.language as Language)
    : 'English';
  if (!isProject && !LANGUAGES.includes(input.language as Language))
    errors.language = 'Choose a language.';

  const style = STYLES.includes(input.style as (typeof STYLES)[number])
    ? (input.style as (typeof STYLES)[number])
    : 'Neat print';
  if (!isProject && !STYLES.includes(input.style as (typeof STYLES)[number]))
    errors.style = 'Choose a handwriting style.';

  const urgency: Urgency =
    input.urgency === 'express' ? 'express' : 'standard';
  if (!isProject && input.urgency !== 'standard' && input.urgency !== 'express')
    errors.urgency = 'Choose a delivery speed.';

  if (
    input.collectionMethod !== 'studio' &&
    input.collectionMethod !== 'doorstep'
  )
    errors.collectionMethod = 'Choose how you will collect the work.';

  if (input.collectionMethod === 'studio' && !input.locationId)
    errors.locationId = 'Choose a collection point.';

  if (input.collectionMethod === 'doorstep') {
    const address = (input.address || '').trim();
    if (address.length < 10)
      errors.address = 'Enter a full address for doorstep pickup.';
    else if (address.length > 500)
      errors.address = 'Keep the address under 500 characters.';
  }

  if (input.paymentMethod !== 'at-collection')
    errors.paymentMethod = 'Payment is collected at pickup only.';

  if (Object.keys(errors).length) return { ok: false, errors };

  return {
    ok: true,
    value: {
      customer: {
        name: name.slice(0, 100),
        phone,
        email: email.slice(0, 254),
        whatsapp: Boolean(customer.whatsapp),
      },
      serviceId: input.serviceId as ServiceId,
      subject: subject.slice(0, 200),
      topic: topic.slice(0, 2000),
      pages,
      language,
      style,
      urgency,
      notes: (input.notes || '').trim().slice(0, 1200),
      collectionMethod: input.collectionMethod as CollectionMethod,
      locationId: input.locationId || 'doorstep',
      address: (input.address || '').trim().slice(0, 500),
      paymentMethod: 'at-collection',
      writingSurface,
      bookletPlan,
      booklets,
      projectBinding,
    },
  };
}
