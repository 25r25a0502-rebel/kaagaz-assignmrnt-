import { NextRequest } from 'next/server';
import { addOrderReview } from '@/lib/store';
import {
  bodyTooLarge,
  checkRateLimit,
  clientIp,
  tooManyRequests,
} from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (bodyTooLarge(req, 8_000)) {
    return Response.json({ error: 'Invalid request.' }, { status: 413 });
  }

  const limit = checkRateLimit({
    key: `reviews:${clientIp(req)}`,
    limit: 10,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  let body: {
    orderId?: unknown;
    rating?: unknown;
    message?: unknown;
    phoneLast4?: unknown;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
  const rating = Number(body.rating);
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  const phoneLast4 =
    typeof body.phoneLast4 === 'string'
      ? body.phoneLast4.replace(/\D/g, '').slice(-4)
      : '';

  if (!orderId) {
    return Response.json({ error: 'Order number is missing.' }, { status: 422 });
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return Response.json(
      { error: 'Choose a rating from 1 to 5 stars.' },
      { status: 422 }
    );
  }
  if (message.length < 5) {
    return Response.json(
      { error: 'Write a short review of at least 5 characters.' },
      { status: 422 }
    );
  }
  if (message.length > 500) {
    return Response.json(
      { error: 'Keep the review under 500 characters.' },
      { status: 422 }
    );
  }

  const result = await addOrderReview(orderId, {
    rating,
    message,
    phoneLast4,
  });

  if (!result.order) {
    return Response.json(
      { error: result.error || 'Could not add the review.' },
      { status: 422 }
    );
  }

  return Response.json(
    { ok: true, review: result.order.review },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
