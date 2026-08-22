export function formatCurrency(amount: number, symbol: string = '$'): string {
  const formattedNumber = new Intl.NumberFormat('es-CL', {
    maximumFractionDigits: 0
  }).format(Math.round(amount || 0));

  return `${symbol}${formattedNumber}`;
}

export function formatNumber(amount: number): string {
  return new Intl.NumberFormat('es-CL').format(amount || 0);
}

export function formatDate(dateString?: string): string {
  if (!dateString) return '-';
  try {
    const date = new Date(dateString.replace(' ', 'T'));
    if (isNaN(date.getTime())) return dateString;
    return new Intl.DateTimeFormat('es-CL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  } catch (e) {
    return dateString;
  }
}

export function formatShortDate(dateString?: string): string {
  if (!dateString) return '-';
  try {
    const parts = dateString.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}`;
    }
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('es-CL', {
      day: '2-digit',
      month: 'short'
    }).format(date);
  } catch (e) {
    return dateString;
  }
}
