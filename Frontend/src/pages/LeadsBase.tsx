import { useEffect, useMemo, useState } from 'react';
import { downloadCatalogExport, fetchCatalogSummary, type CatalogSummaryItem } from '../api/catalogApi';
import { saveBlobAsFile } from '../utils/download';
import { placeTypes } from '../constants/placeTypes';

const RANGE_OPTIONS = [7, 30, 90];

export default function LeadsBase() {
  const [rangeDays, setRangeDays] = useState(7);
  const [items, setItems] = useState<CatalogSummaryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [primaryType, setPrimaryType] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [firstSeenFrom, setFirstSeenFrom] = useState('');
  const [firstSeenTo, setFirstSeenTo] = useState('');

  useEffect(() => {
    setLoading(true);
    fetchCatalogSummary(rangeDays)
      .then((data) => setItems(data.items))
      .catch((err) => setMessage((err as Error)?.message || 'Erro ao carregar catalogo'))
      .finally(() => setLoading(false));
  }, [rangeDays]);

  const typeLabel = useMemo(() => {
    const map = new Map(placeTypes.map((item) => [item.value, item.label]));
    return (value: string | null) => (value ? map.get(value) ?? value : '—');
  }, []);

  async function handleExport() {
    setMessage(null);
    setLoading(true);
    try {
      const blob = await downloadCatalogExport({
        primaryType: primaryType || undefined,
        city: city || undefined,
        state: state || undefined,
        firstSeenFrom: firstSeenFrom || undefined,
        firstSeenTo: firstSeenTo || undefined
      });
      saveBlobAsFile(blob, 'catalogo-leads.csv');
    } catch (err) {
      setMessage((err as Error)?.message || 'Erro ao gerar relatorio');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modules-dashboard__view modules-dashboard__view--catalog">
      <div className="catalog-header">
        <div>
          <h2>Base de Leads</h2>
          <p>Catalogo permanente de Place IDs. Gere relatorios consolidados sob demanda.</p>
        </div>
        <div className="catalog-header__range">
          {RANGE_OPTIONS.map((days) => (
            <button key={days} type="button" onClick={() => setRangeDays(days)} className={days === rangeDays ? 'is-active' : ''}>
              Ultimos {days} dias
            </button>
          ))}
        </div>
      </div>

      {message && <div className="catalog-message">{message}</div>}

      <div className="catalog-panel">
        <div className="catalog-filters">
          <label>
            Tipo
            <select value={primaryType} onChange={(e) => setPrimaryType(e.target.value)}>
              <option value="">Todos</option>
              {placeTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Cidade
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Curitiba" />
          </label>
          <label>
            Estado
            <input value={state} onChange={(e) => setState(e.target.value)} placeholder="PR" />
          </label>
          <label>
            Primeiro visto (de)
            <input type="date" value={firstSeenFrom} onChange={(e) => setFirstSeenFrom(e.target.value)} />
          </label>
          <label>
            Primeiro visto (ate)
            <input type="date" value={firstSeenTo} onChange={(e) => setFirstSeenTo(e.target.value)} />
          </label>
          <button type="button" onClick={handleExport} disabled={loading}>
            {loading ? 'Gerando...' : 'Baixar Excel'}
          </button>
        </div>

        <div className="catalog-table">
          <table>
            <thead>
              <tr>
                <th>Tipo</th>
                <th>Total</th>
                <th>Novos ({rangeDays}d)</th>
                <th>Ultima aparicao</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={4}>{loading ? 'Carregando...' : 'Nenhum dado encontrado.'}</td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.primaryType ?? 'unknown'}>
                    <td>{typeLabel(item.primaryType)}</td>
                    <td>{item.total}</td>
                    <td>{item.newCount}</td>
                    <td>{item.lastSeenAt ? new Date(item.lastSeenAt).toLocaleDateString('pt-BR') : '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
