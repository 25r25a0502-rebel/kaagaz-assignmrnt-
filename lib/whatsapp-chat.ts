import { STUDIO } from './locations';

/** Digits only, in international format, for wa.me and the Cloud API. */
export function whatsappNumber(): string {
  const configured = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, '');
  return configured || STUDIO.phoneHref.replace(/\D/g, '');
}

export function whatsappChatUrl(message: string): string {
  return `https://wa.me/${whatsappNumber()}?text=${encodeURIComponent(message)}`;
}
