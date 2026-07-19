// FUNCTION: RELATIVE TIME
const relativeTime = (iso) => {

  // RETURN FALLBACK, IF NO DATE IS AVAILABLE
  if (!iso) {
    return '-';
  }

  // SETUP DATE VALUES
  const now = Date.now();
  const then = new Date(iso).getTime();
  const diff = now - then;

  // RETURN FALLBACK, IF DATE IS INVALID
  if (Number.isNaN(diff)) {
    return '-';
  }

  // RETURN EARLY, IF DATE IS IN THE FUTURE
  if (diff < 0) {
    return 'just now';
  }

  // CALCULATE RELATIVE TIME UNITS
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);

  // RETURN MINUTES
  if (minutes < 1) {
    return 'just now';
  }

  // RETURN HOURS
  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  // RETURN DAYS
  if (hours < 24) {
    return `${hours}h ago`;
  }

  // RETURN WEEKS
  if (days < 7) {
    return `${days}d ago`;
  }

  // RETURN MONTHS
  if (weeks < 5) {
    return `${weeks}w ago`;
  }

  // RETURN LOCAL DATE
  if (months < 12) {
    return `${months}mo ago`;
  }

  return new Date(iso).toLocaleDateString();
};

// FUNCTION: ESCAPE HTML
const escapeHtml = (value) => {

  // RETURN EMPTY STRING, IF VALUE IS EMPTY
  if (!value) {
    return '';
  }

  // RETURN ESCAPED STRING
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

// EXPORTS
export {
  relativeTime,
  escapeHtml,
};
