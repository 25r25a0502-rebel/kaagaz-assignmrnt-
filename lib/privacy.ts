import type { Order } from './types';

/**
 * Order receipts are reachable by order number, and order numbers can be found
 * by phone lookup. Mask personal contact details unless the signed-in customer
 * owns the order. The studio desk always sees the full record through the
 * protected admin API.
 */

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '••••';
  return `${local.slice(0, 1)}***@${domain}`;
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 3) return '••••';
  return `${'•'.repeat(digits.length - 2)}${digits.slice(-2)}`;
}

function maskName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Kaagaz customer';
  if (parts.length === 1) return `${parts[0].slice(0, 1)}•••`;
  return `${parts[0]} ${parts[parts.length - 1].charAt(0).toUpperCase()}.`;
}

export interface OrderViewer {
  phone?: string;
  email?: string;
}

export function canSeeFullOrder(
  order: Order,
  viewer: OrderViewer | null
): boolean {
  if (!viewer) return false;
  if (viewer.phone && viewer.phone === order.customer.phone) return true;
  if (
    viewer.email &&
    viewer.email.toLowerCase() === order.customer.email.toLowerCase()
  ) {
    return true;
  }
  return false;
}

export function maskOrder(order: Order): Order {
  return {
    ...order,
    adminNote: undefined,
    customer: {
      ...order.customer,
      name: maskName(order.customer.name),
      phone: maskPhone(order.customer.phone),
      email: maskEmail(order.customer.email),
    },
    collection: {
      ...order.collection,
      address: order.collection.address
        ? 'Hidden for privacy — call the studio if you need the full address.'
        : order.collection.address,
    },
  };
}
