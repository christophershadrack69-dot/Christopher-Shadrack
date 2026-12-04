import {
  formatCurrencyAmount,
  formatTaskStatusLabel,
  type Appointment,
  type Business,
  type PaymentRecord,
  type Task,
} from '../types';

/**
 * Normalizes a phone number into digits suitable for https://wa.me/<number> links.
 * Strips spaces, dashes, parentheses, and leading '+' or '00' international prefixes.
 */
export function normalizeWhatsappDigits(phone?: string | null): string {
  if (!phone) return '';
  const trimmed = phone.trim();
  let digits = trimmed.replace(/[^\d]/g, '');
  if (trimmed.startsWith('00') && digits.startsWith('00')) {
    digits = digits.slice(2);
  } else if (/^0[17]\d{8}$/.test(digits)) {
    digits = `254${digits.slice(1)}`;
  }
  return digits;
}

export function isValidWhatsappPhone(phone?: string | null): boolean {
  const digits = normalizeWhatsappDigits(phone);
  return digits.length >= 7 && digits.length <= 15;
}

export function buildWhatsappUrl(
  phone?: string | null,
  message?: string
): string | null {
  const digits = normalizeWhatsappDigits(phone);
  if (digits.length < 7 || digits.length > 15) return null;
  const base = `https://wa.me/${digits}`;
  const trimmed = message?.trim();
  return trimmed ? `${base}?text=${encodeURIComponent(trimmed)}` : base;
}

export function buildWhatsappCheckInMessage(
  business: Business,
  openTasksCount: number,
  senderName: string
): string {
  const taskLine =
    openTasksCount > 0
      ? `We currently have ${openTasksCount} active ${openTasksCount === 1 ? 'task' : 'tasks'} moving forward for ${business.name}.`
      : `Everything for ${business.name} is up to date on our desk.`;
  return [
    `Hi ${business.clientName},`,
    '',
    `Quick check-in from ${senderName}. ${taskLine}`,
    'Let me know if you have any new priorities or questions for today.',
  ].join('\n');
}

export function buildWhatsappTaskUpdateMessage(
  business: Business,
  task: Task,
  senderName: string
): string {
  const statusLabel = formatTaskStatusLabel(task.status);
  const lines = [
    `Hi ${business.clientName},`,
    '',
    `Update on "${task.title}" for ${business.name}: status is now ${statusLabel}.`,
  ];
  if (task.dueDate) {
    lines.push(`Target date: ${task.dueDate}`);
  }
  if (task.deliverableUrl && /^https?:\/\//i.test(task.deliverableUrl)) {
    lines.push(`Deliverable link: ${task.deliverableUrl}`);
  }
  lines.push('', `— ${senderName}`);
  return lines.join('\n');
}

export function buildWhatsappDeliverableMessage(
  business: Business,
  taskTitle: string,
  note: string,
  attachmentUrl: string,
  senderName: string
): string {
  const lines = [
    `Hi ${business.clientName},`,
    '',
    `Deliverable update for ${business.name} (${taskTitle}):`,
    note.trim(),
  ];
  if (attachmentUrl.trim() && /^https?:\/\//i.test(attachmentUrl.trim())) {
    lines.push('', `Link: ${attachmentUrl.trim()}`);
  }
  lines.push('', `— ${senderName}`);
  return lines.join('\n');
}

export function buildWhatsappAppointmentMessage(
  business: Business,
  appointment: Appointment,
  senderName: string
): string {
  const lines = [
    `Hi ${business.clientName},`,
    '',
    `Reminder for your ${appointment.meetingType.toLowerCase()} "${appointment.title}" (${business.name}):`,
    `Date: ${appointment.scheduledDate} at ${appointment.scheduledTime} (${appointment.durationMinutes} min)`,
  ];
  if (appointment.meetingLink && /^https?:\/\//i.test(appointment.meetingLink)) {
    lines.push(`Meeting link: ${appointment.meetingLink}`);
  }
  lines.push('', `Please reply here if you need any adjustment. — ${senderName}`);
  return lines.join('\n');
}

export function buildWhatsappPaymentReminderMessage(
  business: Business,
  payment: PaymentRecord | null,
  senderName: string
): string {
  if (!payment) {
    return [
      `Hi ${business.clientName},`,
      '',
      `Friendly billing follow-up for ${business.name}${business.selectedServiceName ? ` (${business.selectedServiceName})` : ''}.`,
      'You can submit your payment reference anytime in your Deskline Client Portal via M-Pesa, Card, or Bank Transfer.',
      '',
      `— ${senderName}`,
    ].join('\n');
  }

  return [
    `Hi ${business.clientName},`,
    '',
    `Invoice follow-up for ${business.name}: ${formatCurrencyAmount(payment.amount, payment.currency)} (${payment.serviceName} · ${payment.billingPeriod}).`,
    `Reference: ${payment.referenceCode} · Status: ${payment.status}.`,
    'Let me know once settled or if you need any billing details.',
    '',
    `— ${senderName}`,
  ].join('\n');
}
