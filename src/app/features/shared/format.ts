import type { CurrencyCode, LocalDateTime, TransactionType } from '../../core/models/model';

const numberFr = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/** « 185 000 USD », « 450 USD / mois ». */
export function formatPrice(price: number, currency: CurrencyCode, transaction?: TransactionType): string {
  const amount = `${numberFr.format(price)} ${currency}`;
  return transaction === 'RENT' ? `${amount} / mois` : amount;
}

/** L'API renvoie des LocalDateTime sans fuseau : on les lit comme des heures locales. */
export function parseLocal(value: LocalDateTime | null | undefined): Date | null {
  return value ? new Date(value.length === 16 ? value + ':00' : value) : null;
}

export function formatDate(value: LocalDateTime | null | undefined, withTime = false): string {
  const date = parseLocal(value);
  if (!date) {
    return '';
  }
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date);
}

/** « il y a 3 h », « il y a 2 j ». */
export function formatRelative(value: LocalDateTime | null | undefined): string {
  const date = parseLocal(value);
  if (!date) {
    return '';
  }
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) {
    return "à l'instant";
  }
  if (minutes < 60) {
    return `il y a ${minutes} min`;
  }
  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    return `il y a ${hours} h`;
  }
  const days = Math.round(hours / 24);
  return days < 30 ? `il y a ${days} j` : formatDate(value);
}

/** Valeur pour <input type="datetime-local"> et pour l'API (LocalDateTime). */
export function toLocalDateTime(date: Date): LocalDateTime {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
}
