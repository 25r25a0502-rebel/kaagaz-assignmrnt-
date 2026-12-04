import { NextRequest } from 'next/server';
import { adminUnauthorized, isAdminRequest } from '@/lib/admin-auth';
import {
  adminStats,
  getOrder,
  listOrders,
  setOrderStatus,
  setPayment,
} from '@/lib/store';
import { notifyCustomerStatus } from '@/lib/whatsapp';
import type { OrderStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) return adminUnauthorized();
  const [orders, stats] = await Promise.all([listOrders(), adminStats()]);
  return Response.json({ orders, stats });
}

const ACTIONS: Record<string, OrderStatus> = {
  start: 'writing',
  ready: 'ready',
  collected: 'collected',
  cancel: 'cancelled',
};

export async function PATCH(req: NextRequest) {
  if (!isAdminRequest(req)) return adminUnauthorized();
  let body: { id?: string; action?: string; note?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid request.' }, { status: 400 });
  }
  const id = (body.id || '').toUpperCase();
  if (!id) return Response.json({ error: 'Missing order.' }, { status: 400 });

  if (body.action === 'mark-paid') {
    const order = await setPayment(id, {
      status: 'paid',
      paidAt: new Date().toISOString(),
      paymentId: 'marked-by-studio',
    });
    if (!order) {
      return Response.json({ error: 'Order not found.' }, { status: 404 });
    }
    return Response.json({ order, stats: await adminStats() });
  }

  const status = ACTIONS[body.action || ''];
  if (!status) {
    return Response.json({ error: 'Unknown action.' }, { status: 400 });
  }

  const previous = await getOrder(id);
  const result = await setOrderStatus(id, status, body.note);
  if (result.error) {
    return Response.json({ error: result.error }, { status: 400 });
  }
  if (
    result.order &&
    previous?.status !== result.order.status &&
    (result.order.status === 'writing' ||
      result.order.status === 'ready' ||
      result.order.status === 'collected' ||
      result.order.status === 'cancelled')
  ) {
    await notifyCustomerStatus(result.order, result.order.status);
  }
  return Response.json({
    order: result.order,
    stats: await adminStats(),
  });
}
