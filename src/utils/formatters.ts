/**
 * Shared formatting utilities used across screens.
 */

/**
 * Format a number as Indian Rupee currency string.
 * e.g. 12500 -> "₹12,500"
 */
export function formatCurrency(amount: number | undefined): string {
  if (amount === undefined || amount === null) return '₹0';
  return '₹' + amount.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

/**
 * Format an ISO date string to a readable format.
 * e.g. "2026-07-31T..." -> "31 Jul 2026"
 */
export function formatDate(dateString: string | undefined): string {
  if (!dateString) return '—';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Extract the first character of a name as an uppercase initial.
 * e.g. "John Doe" -> "J"
 */
export function formatInitial(name: string | undefined): string {
  if (!name) return '?';
  return name.charAt(0).toUpperCase();
}

/**
 * Format a date string to DD/MM/YYYY format.
 */
export function formatDateShort(dateString: string | undefined): string {
  if (!dateString) return '—';
  const date = new Date(dateString);
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}
