import { buildWhatsappUrl, isValidWhatsappPhone } from './whatsapp';

const DEFAULT_CONTACT_EMAIL = 'christophershadrack69@gmail.com';
const DEFAULT_CONTACT_WHATSAPP = '+254700743298';

const envEmail = import.meta.env.VITE_CONTACT_EMAIL as string | undefined;
const envWhatsapp = import.meta.env.VITE_CONTACT_WHATSAPP as string | undefined;

const resolvedEmailCandidate =
  envEmail === undefined ? DEFAULT_CONTACT_EMAIL : envEmail.trim();
const resolvedWhatsappCandidate =
  envWhatsapp === undefined ? DEFAULT_CONTACT_WHATSAPP : envWhatsapp.trim();

const isPlaceholderValue = (value: string): boolean =>
  value.includes('[') || value.includes(']');

export const CONTACT_EMAIL: string | null =
  resolvedEmailCandidate &&
  !isPlaceholderValue(resolvedEmailCandidate) &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resolvedEmailCandidate)
    ? resolvedEmailCandidate
    : null;

export const CONTACT_WHATSAPP: string | null =
  resolvedWhatsappCandidate &&
  !isPlaceholderValue(resolvedWhatsappCandidate) &&
  isValidWhatsappPhone(resolvedWhatsappCandidate)
    ? resolvedWhatsappCandidate
    : null;

export function getContactWhatsappHref(message: string): string | null {
  if (!CONTACT_WHATSAPP) return null;
  return buildWhatsappUrl(CONTACT_WHATSAPP, message);
}
