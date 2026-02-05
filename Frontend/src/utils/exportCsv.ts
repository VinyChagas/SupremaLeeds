import type { LeadDTO } from '../api/leadsApi';

type ExportType = 'all' | 'phone' | 'website';

const CSV_HEADERS = [
  'name',
  'phone',
  'website',
  'street',
  'number',
  'neighborhood',
  'city',
  'state',
  'postalCode',
  'formattedAddress',
  'placeId',
  'lat',
  'lng'
];

function escapeCsv(value: string) {
  if (value.includes('"')) value = value.replace(/"/g, '""');
  if (value.includes(',') || value.includes('\n')) {
    return `"${value}"`;
  }
  return value;
}

function filterLeads(type: ExportType, leads: LeadDTO[]) {
  if (type === 'phone') {
    return leads.filter((lead) => lead.phoneNational || lead.phoneInternational);
  }
  if (type === 'website') {
    return leads.filter((lead) => lead.website);
  }
  return leads;
}

function buildRow(lead: LeadDTO) {
  const phone = lead.phoneNational ?? lead.phoneInternational ?? '';
  const street = lead.street ?? '';
  const number = lead.streetNumber ?? '';
  return [
    lead.name ?? '',
    phone,
    lead.website ?? '',
    street,
    number,
    lead.neighborhood ?? '',
    lead.city ?? '',
    lead.state ?? '',
    lead.postalCode ?? '',
    lead.formattedAddress ?? '',
    lead.placeId ?? '',
    lead.lat?.toString() ?? '',
    lead.lng?.toString() ?? ''
  ].map((value) => escapeCsv(String(value)));
}

export function exportLeadsCsv(type: ExportType, leads: LeadDTO[]) {
  const filtered = filterLeads(type, leads);
  const lines = [CSV_HEADERS.join(',')];
  filtered.forEach((lead) => {
    lines.push(buildRow(lead).join(','));
  });

  const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `leads_${type}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
