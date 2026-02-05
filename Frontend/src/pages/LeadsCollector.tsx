// src/pages/LeadsCollector.tsx
import { useMemo, useState } from 'react';
import './LeadsCollector.scss';
import { ApiError, downloadRunExport, generateLeads } from '../api/leadsApi';
import type { GenerateLeadsRequest, GenerateLeadsResponse } from '../api/leadsApi';
import { placeTypes } from '../constants/placeTypes';
import { estimateCostLocal, formatUsd } from '../constants/pricing';
import { saveBlobAsFile } from '../utils/download';
import FiltersForm from '../components/leads/FiltersForm';
import CostSummary from '../components/leads/CostSummary';
import LeadsTable from '../components/leads/LeadsTable';
import ExportButtons from '../components/leads/ExportButtons';

type Props = { onBack?: () => void; onResult?: (result: GenerateLeadsResponse) => void };

const DEFAULT_FILTERS: GenerateLeadsRequest = {
  mode: 'nearby',
  city: 'Curitiba, PR',
  radiusKm: 10,
  type: 'accounting',
  query: '',
  maxResults: 25,
  onlyNewPlaceIds: false
};

type ProgressState = {
  percent: number;
  phase: 'search' | 'details' | 'done';
};

function mapErrorMessage(error: unknown): { message: string; detail?: string } {
  const raw = (error as Error)?.message || 'Erro desconhecido';
  const status = (error as ApiError)?.status;
  if (status === 429 || raw.includes('429')) {
    return { message: 'Limite atingido (429) — tente novamente em alguns minutos.' };
  }
  if (raw.toLowerCase().includes('entrada invalida') || raw.toLowerCase().includes('validation')) {
    return { message: 'Erro de validação no formulário.', detail: raw };
  }
  return { message: raw, detail: status != null ? `Código HTTP: ${status}` : undefined };
}

export default function LeadsCollector({ onBack, onResult }: Props) {
  const [filters, setFilters] = useState<GenerateLeadsRequest>(DEFAULT_FILTERS);
  const [result, setResult] = useState<GenerateLeadsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<ProgressState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const estimatePre = useMemo(() => estimateCostLocal(filters), [filters]);

  async function handleGenerate() {
    setError(null);
    setErrorDetail(null);
    setValidationError(null);
    setResult(null);

    if (filters.mode === 'text' && !filters.query?.trim()) {
      setValidationError('No modo Texto, o termo é obrigatório.');
      return;
    }

    setLoading(true);
    setProgress({ percent: 0, phase: 'search' });

    const startTime = Date.now();
    const phase1Duration = 2500;
    const phase2Duration = Math.min(20000, Math.max(8000, filters.maxResults * 120));
    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      if (elapsed <= phase1Duration) {
        const pct = Math.min(30, Math.round((elapsed / phase1Duration) * 30));
        setProgress({ percent: pct, phase: 'search' });
        return;
      }
      const phase2Elapsed = elapsed - phase1Duration;
      const pct = Math.min(95, 30 + Math.round((phase2Elapsed / phase2Duration) * 65));
      setProgress({ percent: pct, phase: 'details' });
    }, 250);

    try {
      const response = await generateLeads({
        ...filters,
        maxResults: filters.maxResults
      });
      setResult(response);
      onResult?.(response);
      setProgress({ percent: 100, phase: 'done' });
    } catch (err) {
      const { message, detail } = mapErrorMessage(err);
      setError(message);
      setErrorDetail(detail ?? null);
    } finally {
      clearInterval(timer);
      setLoading(false);
    }
  }

  const leads = result?.leads ?? [];
  const lastCost = result?.cost ?? null;
  const expiresAt = result?.expiresAt ? new Date(result.expiresAt) : null;
  const daysToExpire = expiresAt ? Math.max(0, Math.ceil((expiresAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000))) : null;

  async function handleDownload() {
    if (!result?.runId) return;
    try {
      const blob = await downloadRunExport(result.runId);
      saveBlobAsFile(blob, `leads-run-${result.runId}.csv`);
    } catch (err) {
      setError((err as Error)?.message || 'Erro ao gerar arquivo');
      setErrorDetail(null);
    }
  }

  return (
    <div className="lead-generator">
      <header className="lead-generator__header">
        <div>
          <h1>Gerador de Leads</h1>
          <p>Defina filtros precisos e gere listas prontas para prospecção.</p>
        </div>
        {onBack && (
          <button className="lead-generator__back" onClick={onBack} type="button">
            ← Voltar
          </button>
        )}
      </header>

      {(error || validationError) && (
        <div className="lead-generator__alert" role="alert">
          <div className="lead-generator__alert-message">{validationError || error}</div>
          {errorDetail && (
            <div className="lead-generator__alert-detail" title={errorDetail}>
              {errorDetail}
            </div>
          )}
        </div>
      )}

      <section className="lead-generator__panel">
        <FiltersForm
          filters={filters}
          placeTypes={placeTypes}
          disabled={loading}
          onChange={setFilters}
          onSubmit={handleGenerate}
        />
        <CostSummary
          estimatePre={estimatePre}
          isLoading={loading}
          progress={progress}
          postCost={lastCost?.estimated_usd ?? null}
        />
      </section>

      {result && (
        <section className="lead-generator__summary">
          <div className="lead-generator__cards">
            <div className="lead-card">
              <span>Encontrados</span>
              <strong>{result.counts.found}</strong>
            </div>
            <div className="lead-card">
              <span>Apos dedupe</span>
              <strong>{result.counts.afterDedupe}</strong>
            </div>
            <div className="lead-card">
              <span>Novos IDs</span>
              <strong>{result.counts.newPlaceIds}</strong>
            </div>
            <div className="lead-card">
              <span>Reaproveitados</span>
              <strong>{result.counts.reusedPlaceIds}</strong>
            </div>
            <div className="lead-card">
              <span>Requisicoes</span>
              <strong>{result.requests.search} / {result.requests.details}</strong>
            </div>
            <div className="lead-card">
              <span>Estimativa pre</span>
              <strong>{formatUsd(estimatePre)}</strong>
            </div>
            <div className="lead-card">
              <span>Estimativa final</span>
              <strong>{formatUsd(result.cost.estimated_usd)}</strong>
            </div>
          </div>
          <div className="lead-generator__notes">
            {daysToExpire !== null && (
              <span>• Expira em {daysToExpire} dia(s). Após isso, os relatórios são removidos.</span>
            )}
            <span>• Dados sensíveis ficam apenas nesta sessão e no Excel gerado.</span>
          </div>
        </section>
      )}

      <section className="lead-generator__table">
        <div className="lead-generator__table-head">
          <h2>Leads coletados</h2>
          <ExportButtons
            leads={leads}
            onExport={handleDownload}
            disabled={leads.length === 0}
          />
        </div>
        <LeadsTable leads={leads} />
      </section>
    </div>
  );
}