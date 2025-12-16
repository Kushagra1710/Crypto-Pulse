export function formatNumber(num: number | null, decimals: number = 2): string {
  if (num === null || num === undefined) return '0.00';
  return parseFloat(num.toString()).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

export function formatLargeNumber(num: number | null): string {
  if (num === null || num === undefined) return '0';
  
  if (num >= 1e12) {
    return (num / 1e12).toFixed(2) + 'T';
  } else if (num >= 1e9) {
    return (num / 1e9).toFixed(2) + 'B';
  } else if (num >= 1e6) {
    return (num / 1e6).toFixed(2) + 'M';
  } else if (num >= 1e3) {
    return (num / 1e3).toFixed(2) + 'K';
  }
  
  return num.toFixed(2);
}

export function formatDate(dateString: string | null): string {
  if (!dateString) return 'Unknown';
  
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffHours < 1) {
    return 'Just now';
  } else if (diffHours < 24) {
    return `${diffHours}h ago`;
  } else if (diffDays < 7) {
    return `${diffDays}d ago`;
  } else {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
}

const getRate = (rates: Record<string, number>, code: string) => {
  const rate = Number(rates?.[code]);
  return Number.isFinite(rate) && rate > 0 ? rate : 1;
};

export function formatCurrency(
  valueUsd: number | null,
  currencyCode: string,
  rates: Record<string, number>,
  decimals: number = 12
): string {
  if (valueUsd === null || valueUsd === undefined || Number.isNaN(valueUsd)) return '—';
  const amount = valueUsd * getRate(rates, currencyCode);
  const maxFractionDigits = amount > 10 ? 2 : decimals;
  const minFractionDigits = amount > 10 ? 2 : Math.min(decimals, 8);

  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: minFractionDigits,
      maximumFractionDigits: maxFractionDigits
    }).format(amount);
  } catch {
    return `$${formatNumber(amount, decimals)}`;
  }
}

export function formatCompactCurrency(
  valueUsd: number | null,
  currencyCode: string,
  rates: Record<string, number>
): string {
  if (valueUsd === null || valueUsd === undefined || Number.isNaN(valueUsd)) return '—';
  const amount = valueUsd * getRate(rates, currencyCode);

  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currencyCode,
      notation: 'compact',
      maximumFractionDigits: 2
    }).format(amount);
  } catch {
    return `$${formatLargeNumber(amount)}`;
  }
}
