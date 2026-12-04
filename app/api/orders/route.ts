import { NextRequest } from 'next/server';
import {
  findOrdersByPhone,
  createOrder,
  SlotUnavailableError,
} from '@/lib/store';
import {
  quoteOrder,
  validateOrderInput,
  getService,
} from '@/lib/catalog';
import { getLocation } from '@/lib/locations';
import { notifyCustomerStatus, notifyStudioNewOrder } from '@/lib/whatsapp';
import { getSessionUser } from '@/lib/auth';
import { canSeeFullOrder, maskOrder } from '@/lib/privacy';
import {
  bodyTooLarge,
  checkRateLimit,
  clientIp,
  tooManyRequests,
} from '@/lib/rate-limit';
import type { OrderInput } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const limit = checkRateLimit({
    key: `orders-lookup:${clientIp(req)}`,
    limit: 30,
    windowMs: 60 * 1000,
  });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  const phone = req.nextUrl.searchParams.get('phone') || '';
  const digits = phone.replace(/\D/g, '');
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return Response.json(
      { error: 'Enter the 10-digit mobile number used for the order.' },
      { status: 400 }
    );
  }
  const orders = await findOrdersByPhone(digits);
  const viewer = await getSessionUser();
  return Response.json(
    {
      orders: orders.map((order) =>
        canSeeFullOrder(order, viewer) ? order : maskOrder(order)
      ),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(req: NextRequest) {
  if (bodyTooLarge(req, 32_000)) {
    return Response.json({ error: 'Invalid request.' }, { status: 413 });
  }

  const limit = checkRateLimit({
    key: `orders-create:${clientIp(req)}`,
    limit: 10,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  let body: Partial<OrderInput>;
  try {
    body = (await req.json()) as Partial<OrderInput>;
  } catch {
    return Response.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const checked = validateOrderInput(body);
  if (!checked.ok) {
    return Response.json(
      { error: 'Please check the highlighted fields.', errors: checked.errors },
      { status: 422 }
    );
  }
  const input = checked.value;
  const service = getService(input.serviceId);
  const location =
    input.collectionMethod === 'studio'
      ? getLocation(input.locationId)
      : undefined;

  if (input.collectionMethod === 'studio' && !location) {
    return Response.json(
      { error: 'That collection point is not available.' },
      { status: 422 }
    );
  }

  const quote = quoteOrder({
    serviceId: input.serviceId,
    pages: input.pages,
    language: input.language,
    urgency: input.urgency,
    collectionMethod: input.collectionMethod,
    writingSurface: input.writingSurface,
    bookletPlan: input.bookletPlan,
    booklets: input.booklets,
    projectBinding: input.projectBinding,
  });

  try {
    const order = await createOrder(input, {
      serviceName: service.name,
      pricing: {
        base: quote.base,
        languageFee: quote.languageFee,
        rushFee: quote.rushFee,
        pickupFee: quote.pickupFee,
        total: quote.total,
        writingSurface: quote.writingSurface,
        bookletPlan: quote.bookletPlan,
        booklets: quote.booklets,
        sheets: quote.sheets,
        projectBinding: quote.projectBinding,
      },
      workingDays: quote.workingDays,
      estimatedReady: quote.readyBy,
      status: 'confirmed',
      payment: {
        method: 'at-collection',
        status: 'due',
        amount: quote.total,
      },
    });

    await Promise.allSettled([
      notifyStudioNewOrder(order),
      notifyCustomerStatus(order, 'confirmed'),
    ]);

    return Response.json({ order });
  } catch (err) {
    if (err instanceof SlotUnavailableError) {
      return Response.json({ error: err.message }, { status: 409 });
    }
    return Response.json(
      { error: 'Could not create the order. Please try again.' },
      { status: 500 }
    );
  }
}
