export function avatarUrl(value) {
  if (!value) return '';
  if (/^(https?:|data:|blob:)/i.test(value)) return value;
  if (value.startsWith('/images/') || value.startsWith('/logos/')) return value;
  const configured = import.meta.env.VITE_API_URL || '/api';
  const base = configured.replace(/\/api\/?$/, '') || '';
  return `${base}${value.startsWith('/') ? '' : '/'}${value}`;
}
