import { formatDate, formatMoney } from './catalog';
import { STUDIO } from './locations';
import { whatsappNumber } from './whatsapp-chat';
import type { Order, OrderStatus } from './types';

const API_VERSION = process.env.WHATSAPP_API_VERSION || 'v21.0';

const STATUS_TEXT: Record<OrderStatus, string> = {
  pending_payment: 'waiting for payment',
  confirmed: 'confirmed and added to the writing queue',
  writing: 'being written by hand',
  ready: 'ready for collection',
  collected: 'collected',
  cancelled: 'cancelled',
};

/** Digits only, in international format. */
export function toWhatsAppNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
}

export function isWhatsAppConfigured(): boolean {
  return Boolean(
    process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_ACCESS_TOKEN
  );
}

export function whatsappNotificationsEnabled(): boolean {
  return (
    isWhatsAppConfigured() &&
    (process.env.WHATSAPP_NOTIFICATIONS || 'true').toLowerCase() !== 'false'
  );
}

async function postMessage(payload: Record<string, unknown>): Promise<boolean> {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  if (!phoneNumberId || !token) return false;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(
      `https://graph.facebook.com/${API_VERSION}/${phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      }
    );
    const data = (await res.json().catch(() => ({}))) as {
      error?: { message?: string };
    };
    if (!res.ok) {
      console.error(
        '[whatsapp] Send failed:',
        data?.error?.message || res.statusText
      );
      return false;
    }
    return true;
  } catch (err) {
    console.error('[whatsapp] Send failed:', err);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

function sendText(to: string, body: string): Promise<boolean> {
  return postMessage({
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'text',
    text: { preview_url: false, body },
  });
}

function sendTemplate(
  to: string,
  name: string,
  language: string,
  parameters: string[]
): Promise<boolean> {
  return postMessage({
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'template',
    template: {
      name,
      language: { code: language },
      components: [
        {
          type: 'body',
          parameters: parameters.map((text) => ({ type: 'text', text })),
        },
      ],
    },
  });
}

function orderSummary(order: Order): string {
  return [
    `${order.serviceName} · ${formatMoney(order.payment.amount)}`,
    `Ready by ${formatDate(order.estimatedReady)}`,
    `${order.collection.locationName}`,
  ].join('\n');
}

/** Alert the studio WhatsApp when a new order is placed. */
export async function notifyStudioNewOrder(order: Order): Promise<boolean> {
  if (!whatsappNotificationsEnabled()) return false;

  const to = toWhatsAppNumber(
    process.env.WHATSAPP_STUDIO_NUMBER || whatsappNumber()
  );
  const template = process.env.WHATSAPP_ORDER_TEMPLATE?.trim();

  if (template) {
    return sendTemplate(
      to,
      template,
      process.env.WHATSAPP_ORDER_TEMPLATE_LANG || 'en',
      [
        order.id,
        order.serviceName,
        order.customer.name,
        order.customer.phone,
        formatMoney(order.payment.amount),
        formatDate(order.estimatedReady),
        order.collection.locationName,
      ]
    );
  }

  return sendText(
    to,
    [
      `New Kaagaz order ${order.id}`,
      `${order.customer.name} · ${order.customer.phone}`,
      orderSummary(order),
      order.subject,
    ].join('\n')
  );
}

/** Send a status update to the customer, if they opted in to WhatsApp. */
export async function notifyCustomerStatus(
  order: Order,
  status: OrderStatus
): Promise<boolean> {
  if (!whatsappNotificationsEnabled() || !order.customer.whatsapp) return false;
  if (status === 'pending_payment') return false;

  const to = toWhatsAppNumber(order.customer.phone);
  if (!to) return false;

  const firstName = order.customer.name.split(/\s+/)[0] || 'there';
  const template = process.env.WHATSAPP_STATUS_TEMPLATE?.trim();

  if (template) {
    return sendTemplate(
      to,
      template,
      process.env.WHATSAPP_STATUS_TEMPLATE_LANG || 'en',
      [
        firstName,
        order.id,
        STATUS_TEXT[status],
        order.collection.locationName,
      ]
    );
  }

  const detail =
    status === 'ready'
      ? `Collect it from ${order.collection.locationName}. Pickup timings differ by location, so call ${STUDIO.phone} before you come.`
      : status === 'writing'
        ? `It will be ready by ${formatDate(order.estimatedReady)}.`
        : status === 'confirmed'
          ? `We will message you when it is ready. Expected date: ${formatDate(order.estimatedReady)}.`
          : 'Thank you for choosing Kaagaz.';

  return sendText(
    to,
    [
      `Hi ${firstName}, your Kaagaz order ${order.id} is ${STATUS_TEXT[status]}.`,
      detail,
      orderSummary(order),
    ].join('\n\n')
  );
}
