import { useMemo, useState } from 'react';
import type { LeadDTO } from '../../api/leadsApi';

type Props = {
  leads: LeadDTO[];
};

export default function LeadsTable({ leads }: Props) {
  const [search, setSearch] = useState('');
  const [sortAsc, setSortAsc] = useState(true);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const data = term
      ? leads.filter((lead) => {
          const target = `${lead.name ?? ''} ${lead.formattedAddress ?? ''}`.toLowerCase();
          return target.includes(term);
        })
      : leads;

    return [...data].sort((a, b) => {
      const nameA = (a.name ?? '').toLowerCase();
      const nameB = (b.name ?? '').toLowerCase();
      if (nameA === nameB) return 0;
      return sortAsc ? (nameA > nameB ? 1 : -1) : nameA > nameB ? -1 : 1;
    });
  }, [leads, search, sortAsc]);

  return (
    <div className="lead-table">
      <div className="lead-table__controls">
        <input
          placeholder="Buscar por nome ou endereco..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="button" onClick={() => setSortAsc((prev) => !prev)}>
          Ordenar por nome {sortAsc ? 'A-Z' : 'Z-A'}
        </button>
      </div>

      <div className="lead-table__scroll">
        <table>
          <thead>
            <tr>
              <th>Nome</th>
              <th>Telefone</th>
              <th>Site</th>
              <th>Rua</th>
              <th>Bairro</th>
              <th>Cidade/UF</th>
              <th>Endereco completo</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="lead-table__empty">
                  Nenhum lead para exibir.
                </td>
              </tr>
            ) : (
              filtered.map((lead) => (
                <tr key={lead.placeId}>
                  <td>{lead.name ?? '-'}</td>
                  <td>{lead.phoneNational ?? lead.phoneInternational ?? '-'}</td>
                  <td>
                    {lead.website ? (
                      <a href={`https://${lead.website.replace(/^https?:\/\//, '')}`} target="_blank" rel="noreferrer">
                        {lead.website}
                      </a>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td>
                    {lead.street ? `${lead.street}${lead.streetNumber ? `, ${lead.streetNumber}` : ''}` : '-'}
                  </td>
                  <td>{lead.neighborhood ?? '-'}</td>
                  <td>{[lead.city, lead.state].filter(Boolean).join(' / ') || '-'}</td>
                  <td title={lead.formattedAddress ?? ''}>
                    {lead.formattedAddress ? `${lead.formattedAddress.slice(0, 48)}${lead.formattedAddress.length > 48 ? '…' : ''}` : '-'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
