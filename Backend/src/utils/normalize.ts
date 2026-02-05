export function normalizePhone(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D+/g, '');
  return digits.length > 0 ? digits : null;
}

export function normalizeWebsite(website?: string | null): string | null {
  if (!website) return null;
  let value = website.trim().toLowerCase();
  value = value.replace(/^https?:\/\//, '');
  value = value.replace(/^www\./, '');
  value = value.replace(/\/$/, '');
  return value.length > 0 ? value : null;
}

export function scoreLead(candidate: Record<string, unknown>): number {
  const fields = [
    'name',
    'website',
    'phoneNational',
    'phoneInternational',
    'formattedAddress',
    'street',
    'streetNumber',
    'neighborhood',
    'city',
    'state',
    'postalCode',
    'lat',
    'lng'
  ];
  return fields.reduce((score, key) => {
    const value = candidate[key];
    if (value === null || value === undefined || value === '') return score;
    return score + 1;
  }, 0);
}
