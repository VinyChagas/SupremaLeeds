import { useMemo, useState } from 'react';
import type { GenerateLeadsRequest } from '../../api/leadsApi';

type PlaceType = { label: string; value: string };

type Props = {
  filters: GenerateLeadsRequest;
  placeTypes: PlaceType[];
  disabled?: boolean;
  onChange: (filters: GenerateLeadsRequest) => void;
  onSubmit: () => void;
};

export default function FiltersForm({ filters, placeTypes, disabled, onChange, onSubmit }: Props) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredTypes = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return placeTypes;
    const filtered = placeTypes.filter((type) => type.label.toLowerCase().includes(term));
    const selected = placeTypes.find((type) => type.value === filters.type);
    if (selected && !filtered.some((type) => type.value === selected.value)) {
      return [selected, ...filtered];
    }
    return filtered;
  }, [placeTypes, searchTerm, filters.type]);

  function update<K extends keyof GenerateLeadsRequest>(key: K, value: GenerateLeadsRequest[K]) {
    onChange({ ...filters, [key]: value });
  }

  return (
    <div className="lead-form">
      <div className="lead-form__group">
        <label>Cidade</label>
        <input
          value={filters.city}
          onChange={(e) => update('city', e.target.value)}
          placeholder="Curitiba, PR"
          disabled={disabled}
        />
      </div>

      <div className="lead-form__group">
        <label>Raio (km)</label>
        <input
          type="number"
          min={1}
          max={50}
          value={filters.radiusKm}
          onChange={(e) => update('radiusKm', Number(e.target.value))}
          disabled={disabled}
        />
      </div>

      <div className="lead-form__group">
        <label>Tipo / Categoria</label>
        <input
          className="lead-form__search"
          placeholder="Buscar tipo..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          disabled={disabled}
        />
        <select
          value={filters.type}
          onChange={(e) => update('type', e.target.value)}
          disabled={disabled}
        >
          {filteredTypes.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
      </div>

      <div className="lead-form__group">
        <label>Termo (opcional)</label>
        <input
          value={filters.query ?? ''}
          onChange={(e) => update('query', e.target.value)}
          placeholder="Ex.: 24 horas, clínica"
          disabled={disabled}
        />
      </div>

      <div className="lead-form__group">
        <label>Quantidade desejada (1 a 60)</label>
        <input
          type="number"
          min={1}
          max={60}
          value={filters.maxResults}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (!Number.isNaN(v)) update('maxResults', Math.min(60, Math.max(1, v)));
          }}
          disabled={disabled}
        />
      </div>

      <div className="lead-form__group">
        <label>Modo</label>
        <div className="lead-form__radio">
          <label>
            <input
              type="radio"
              name="mode"
              value="nearby"
              checked={filters.mode === 'nearby'}
              onChange={() => update('mode', 'nearby')}
              disabled={disabled}
            />
            Proximidade
          </label>
          <label>
            <input
              type="radio"
              name="mode"
              value="text"
              checked={filters.mode === 'text'}
              onChange={() => update('mode', 'text')}
              disabled={disabled}
            />
            Texto
          </label>
        </div>
        {filters.mode === 'text' && (
          <span className="lead-form__hint">No modo Texto, o termo é obrigatório.</span>
        )}
      </div>

      <div className="lead-form__group">
        <label>Somente novos Place IDs</label>
        <div className="lead-form__toggle">
          <label>
            <input
              type="checkbox"
              checked={Boolean(filters.onlyNewPlaceIds)}
              onChange={(e) => update('onlyNewPlaceIds', e.target.checked)}
              disabled={disabled}
            />
            Retornar apenas locais que ainda nao existem no catalogo
          </label>
        </div>
      </div>

      <div className="lead-form__actions">
        <button type="button" onClick={onSubmit} disabled={disabled}>
          {disabled ? 'Gerando...' : 'Gerar Leads'}
        </button>
      </div>
    </div>
  );
}
