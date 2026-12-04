import { promises as fs } from 'fs';
import path from 'path';
import crypto from 'crypto';
import { ACTIVE_ORDER_LIMIT, HOLD_MINUTES } from './catalog';
import type {
  Availability,
  Order,
  OrderInput,
  OrderStatus,
  PaymentInfo,
  PublicReview,
} from './types';
import { getLocation } from './locations';
import { getSupabase, ORDERS_TABLE } from './supabase';

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'orders.json');

interface Database {
  orders: Order[];
}

let writeQueue: Promise<unknown> = Promise.resolve();

/**
 * Serialises every read-modify-write so two simultaneous bookings cannot
 * both take the last slot.
 */
function exclusive<T>(task: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(task, task);
  writeQueue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

let memoryDb: Database | null = null;

async function readDb(): Promise<Database> {
  if (memoryDb) return memoryDb;

  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase.from(ORDERS_TABLE).select('data');
    if (!error) {
      const orders = (data ?? [])
        .map((row) => row.data as Order)
        .filter((order): order is Order => Boolean(order?.id));
      const remote: Database = { orders };
      memoryDb = remote;
      return remote;
    }
    console.error('[supabase] Could not load orders:', error.message);
  }

  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Database;
    if (!Array.isArray(parsed.orders)) return { orders: [] };
    return parsed;
  } catch {
    return { orders: [] };
  }
}

async function writeDb(db: Database): Promise<void> {
  memoryDb = db;

  const supabase = getSupabase();
  if (supabase) {
    const rows = db.orders.map((order) => ({
      id: order.id,
      customer_name: order.customer.name,
      customer_phone: order.customer.phone,
      service_id: order.serviceId,
      status: order.status,
      data: order,
      updated_at: order.updatedAt,
    }));
    const { error } = rows.length
      ? await supabase.from(ORDERS_TABLE).upsert(rows, { onConflict: 'id' })
      : { error: null };
    if (error) {
      console.error('[supabase] Could not save orders:', error.message);
    }
  }

  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch {
    // Read-only hosts (for example a serverless preview) still work in
    // memory for the lifetime of the process.
  }
}

function nowIso(): string {
  return new Date().toISOString();
}

export function isSlotConsuming(status: OrderStatus): boolean {
  return (
    status === 'pending_payment' ||
    status === 'confirmed' ||
    status === 'writing'
  );
}

function makeId(existing: Set<string>): string {
  const d = new Date();
  const yymm = `${String(d.getFullYear()).slice(2)}${String(
    d.getMonth() + 1
  ).padStart(2, '0')}`;
  for (let i = 0; i < 40; i += 1) {
    const suffix = crypto
      .randomBytes(5)
      .toString('hex')
      .toUpperCase();
    const id = `KZ-${yymm}-${suffix}`;
    if (!existing.has(id)) return id;
  }
  return `KZ-${yymm}-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
}

/** Releases abandoned online-payment holds automatically. */
async function expireStaleHolds(db: Database): Promise<boolean> {
  const cutoff = Date.now() - HOLD_MINUTES * 60 * 1000;
  let changed = false;
  for (const order of db.orders) {
    if (
      order.status === 'pending_payment' &&
      new Date(order.createdAt).getTime() < cutoff
    ) {
      order.status = 'cancelled';
      order.payment.status = 'failed';
      order.updatedAt = nowIso();
      order.history.push({
        status: 'cancelled',
        at: order.updatedAt,
        note: `Payment was not completed within ${HOLD_MINUTES} minutes, so the slot was released automatically.`,
      });
      changed = true;
    }
  }
  return changed;
}

export async function listOrders(): Promise<Order[]> {
  return exclusive(async () => {
    const db = await readDb();
    if (await expireStaleHolds(db)) await writeDb(db);
    return [...db.orders].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  });
}

export async function getOrder(id: string): Promise<Order | null> {
  return exclusive(async () => {
    const db = await readDb();
    if (await expireStaleHolds(db)) await writeDb(db);
    return db.orders.find((o) => o.id === id.toUpperCase()) ?? null;
  });
}

export async function findOrdersByPhone(phone: string): Promise<Order[]> {
  const digits = phone.replace(/\D/g, '').slice(-10);
  return exclusive(async () => {
    const db = await readDb();
    if (await expireStaleHolds(db)) await writeDb(db);
    return db.orders
      .filter((o) => o.customer.phone === digits)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  });
}

export async function getAvailability(): Promise<Availability> {
  return exclusive(async () => {
    const db = await readDb();
    if (await expireStaleHolds(db)) await writeDb(db);
    const active = db.orders
      .filter((o) => isSlotConsuming(o.status))
      .sort(
        (a, b) =>
          new Date(a.estimatedReady).getTime() -
          new Date(b.estimatedReady).getTime()
      );
    const remaining = Math.max(0, ACTIVE_ORDER_LIMIT - active.length);
    return {
      capacity: ACTIVE_ORDER_LIMIT,
      active: active.length,
      remaining,
      state: remaining > 0 ? 'open' : 'full',
      nextSlotAt:
        remaining > 0 ? null : active[0]?.estimatedReady ?? null,
      activeOrders: active.map((o) => ({
        id: o.id,
        serviceName: o.serviceName,
        estimatedReady: o.estimatedReady,
        status: o.status,
      })),
    };
  });
}

export async function createOrder(
  input: OrderInput,
  details: {
    serviceName: string;
    pricing: {
      base: number;
      languageFee: number;
      rushFee: number;
      pickupFee: number;
      total: number;
      writingSurface?: 'booklet' | 'paper';
      bookletPlan?: '3-day' | '2-day' | '1-day';
      booklets?: number;
      sheets?: number;
      projectBinding?: 'thermal' | 'spiral' | 'none';
    };
    workingDays: number;
    estimatedReady: string;
    status: OrderStatus;
    payment: PaymentInfo;
  }
): Promise<Order> {
  return exclusive(async () => {
    const db = await readDb();
    await expireStaleHolds(db);

    const activeCount = db.orders.filter((o) =>
      isSlotConsuming(o.status)
    ).length;
    if (activeCount >= ACTIVE_ORDER_LIMIT) {
      throw new SlotUnavailableError();
    }

    const ids = new Set(db.orders.map((o) => o.id));
    const id = makeId(ids);
    const location =
      input.collectionMethod === 'studio'
        ? getLocation(input.locationId)
        : undefined;
    const createdAt = nowIso();
    const order: Order = {
      id,
      createdAt,
      updatedAt: createdAt,
      customer: input.customer,
      serviceId: input.serviceId,
      serviceName: details.serviceName,
      subject: input.subject,
      topic: input.topic,
      pages: input.pages,
      language: input.language,
      style: input.style,
      urgency: input.urgency,
      notes: input.notes,
      collection: {
        method: input.collectionMethod,
        locationId: input.collectionMethod === 'studio' ? input.locationId : 'doorstep',
        locationName:
          input.collectionMethod === 'studio'
            ? location?.area ?? 'Studio pickup'
            : 'Doorstep pickup',
        address:
          input.collectionMethod === 'doorstep' ? input.address : undefined,
      },
      payment: details.payment,
      pricing: details.pricing,
      workingDays: details.workingDays,
      estimatedReady: details.estimatedReady,
      status: details.status,
      history: [
        {
          status: details.status,
          at: createdAt,
          note:
            details.status === 'pending_payment'
              ? 'Slot held while payment is completed.'
              : 'Order confirmed and added to the writing queue.',
        },
      ],
    };

    db.orders.unshift(order);
    await writeDb(db);
    return order;
  });
}

export class SlotUnavailableError extends Error {
  constructor() {
    super(
      `All ${ACTIVE_ORDER_LIMIT} writing slots are currently taken. The next one opens as soon as a current order is completed.`
    );
    this.name = 'SlotUnavailableError';
  }
}

export async function setPayment(
  id: string,
  payment: Partial<PaymentInfo>
): Promise<Order | null> {
  return exclusive(async () => {
    const db = await readDb();
    const order = db.orders.find((o) => o.id === id.toUpperCase());
    if (!order) return null;
    order.payment = { ...order.payment, ...payment };
    order.updatedAt = nowIso();
    if (payment.status === 'paid' && order.status === 'pending_payment') {
      order.status = 'confirmed';
      order.history.push({
        status: 'confirmed',
        at: order.updatedAt,
        note: 'Payment received. Your slot is confirmed.',
      });
    }
    await writeDb(db);
    return order;
  });
}

const ALLOWED: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ['cancelled'],
  confirmed: ['writing', 'ready', 'collected', 'cancelled'],
  writing: ['ready', 'collected', 'cancelled'],
  ready: ['collected', 'cancelled'],
  collected: [],
  cancelled: [],
};

export async function setOrderStatus(
  id: string,
  status: OrderStatus,
  note?: string
): Promise<{ order: Order | null; error?: string }> {
  return exclusive(async () => {
    const db = await readDb();
    const order = db.orders.find((o) => o.id === id.toUpperCase());
    if (!order) return { order: null, error: 'Order not found.' };
    if (order.status === status) return { order };
    if (!ALLOWED[order.status].includes(status)) {
      return {
        order: null,
        error: `Cannot move an order from ${order.status} to ${status}.`,
      };
    }
    order.status = status;
    order.updatedAt = nowIso();
    order.history.push({
      status,
      at: order.updatedAt,
      note:
        note ||
        {
          pending_payment: 'Awaiting payment.',
          confirmed: 'Order confirmed.',
          writing: 'Your writer has started working on this order.',
          ready: 'Ready for collection.',
          collected: 'Collected. Thank you.',
          cancelled: 'Order cancelled.',
        }[status],
    });
    if (status === 'collected' && order.payment.method === 'at-collection') {
      order.payment.status = 'paid';
      order.payment.paidAt = order.payment.paidAt ?? nowIso();
    }
    await writeDb(db);
    return { order };
  });
}

/** Adds the one review allowed per completed order. */
export async function addOrderReview(
  id: string,
  input: { rating: number; message: string; phoneLast4: string }
): Promise<{ order: Order | null; error?: string }> {
  return exclusive(async () => {
    const db = await readDb();
    const order = db.orders.find((o) => o.id === id.toUpperCase());
    if (!order) return { order: null, error: 'Order not found.' };
    if (order.status !== 'collected') {
      return {
        order: null,
        error: 'Reviews open after the order has been collected.',
      };
    }
    if (order.review) {
      return {
        order: null,
        error: 'A review has already been added for this order.',
      };
    }
    if (
      !/^\d{4}$/.test(input.phoneLast4) ||
      !order.customer.phone.endsWith(input.phoneLast4)
    ) {
      return {
        order: null,
        error: 'The last 4 digits do not match the mobile number on this order.',
      };
    }

    order.review = {
      rating: input.rating,
      message: input.message,
      createdAt: nowIso(),
    };
    order.updatedAt = order.review.createdAt;
    await writeDb(db);
    return { order };
  });
}

/** Returns only what can be shown publicly, with the customer's surname masked. */
export async function listReviews(): Promise<PublicReview[]> {
  const orders = await listOrders();
  const reviews = orders.flatMap((order) => {
    if (!order.review) return [];
    const name = order.customer.name.trim().split(/\s+/).filter(Boolean);
    const customerName =
      name.length <= 1
        ? name[0] || 'Kaagaz customer'
        : `${name[0]} ${name[name.length - 1].charAt(0).toUpperCase()}.`;
    return [
      {
        orderId: order.id,
        customerName,
        serviceName: order.serviceName,
        locationName: order.collection.locationName,
        rating: order.review.rating,
        message: order.review.message,
        createdAt: order.review.createdAt,
      },
    ];
  });

  return reviews.sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function adminStats() {
  const orders = await listOrders();
  const active = orders.filter((o) => isSlotConsuming(o.status)).length;
  const collected = orders.filter((o) => o.status === 'collected');
  const revenue = orders
    .filter((o) => o.payment.status === 'paid')
    .reduce((sum, o) => sum + o.payment.amount, 0);
  const due = orders
    .filter(
      (o) => o.payment.status === 'due' && o.status !== 'cancelled'
    )
    .reduce((sum, o) => sum + o.payment.amount, 0);
  const ready = orders.filter((o) => o.status === 'ready').length;
  const pending = orders.filter(
    (o) => o.payment.status === 'due' && o.status !== 'cancelled'
  ).length;
  return {
    total: orders.length,
    active,
    capacity: ACTIVE_ORDER_LIMIT,
    remaining: Math.max(0, ACTIVE_ORDER_LIMIT - active),
    ready,
    pending,
    collected: collected.length,
    revenue,
    due,
  };
}
