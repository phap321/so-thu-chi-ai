const WEEKDAY_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export function formatCurrency(amount: number, withSymbol = true): string {
  const abs = Math.round(Math.abs(amount));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sign = amount < 0 ? '-' : '';
  return withSymbol ? `${sign}${formatted}₫` : `${sign}${formatted}`;
}

export function formatSignedCurrency(amount: number, type: 'income' | 'expense' | 'net'): string {
  const abs = formatCurrency(Math.abs(amount));
  if (type === 'income') return `+${abs}`;
  if (type === 'expense') return amount === 0 ? '0₫' : `-${abs}`;
  if (amount > 0) return `+${abs}`;
  if (amount < 0) return `-${formatCurrency(Math.abs(amount))}`;
  return '0₫';
}

export function formatCompactCurrency(amount: number): string {
  if (amount >= 1_000_000_000) {
    return `${(amount / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}tỷ`;
  }
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1).replace(/\.0$/, '')}tr`;
  }
  return formatCurrency(amount, false);
}

export function getTodayISO(): string {
  const now = new Date();
  return toISODate(now);
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) {
    return new Date();
  }
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function formatDateViWithWeekday(iso: string): string {
  const d = parseISODate(iso);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const wd = WEEKDAY_VI[d.getDay()];
  return `${dd}/${mm}/${yyyy} (${wd})`;
}

export function sanitizeAmountInput(text: string): number {
  const digits = text.replace(/[^\d]/g, '');
  if (!digits) return 0;
  return parseInt(digits, 10) || 0;
}