import { NextRequest } from 'next/server';
import { getOrder } from '@/lib/store';
import { getSessionUser } from '@/lib/auth';
import { canSeeFullOrder, maskOrder } from '@/lib/privacy';
import { checkRateLimit, clientIp, tooManyRequests } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const limit = checkRateLimit({
    key: `order-detail:${clientIp(req)}`,
    limit: 60,
    windowMs: 60 * 1000,
  });
  if (!limit.ok) return tooManyRequests(limit.retryAfter);

  const { id } = await params;
  const order = await getOrder(id);
  if (!order) {
    return Response.json({ error: 'Order not found.' }, { status: 404 });
  }

  const viewer = await getSessionUser();
  return Response.json(
    {
      order: canSeeFullOrder(order, viewer) ? order : maskOrder(order),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
