import { useMemo, useState } from 'react';
import type { GenerateLeadsResponse } from '../api/leadsApi';
import { downloadRunExport } from '../api/leadsApi';
import { saveBlobAsFile } from '../utils/download';
import LeadsTable from '../components/leads/LeadsTable';

type Props = {
  result: GenerateLeadsResponse | null;
};

export default function Results({ result }: Props) {
  const [loading, setLoading] = useState(false);
  const expiresAt = useMemo(() => (result?.expiresAt ? new Date(result.expiresAt) : null), [result?.expiresAt]);
  const daysToExpire = expiresAt ? Math.max(0, Math.ceil((expiresAt.getTime() - Date.now()) / (24 * 60 * 60 * 1000))) : null;

  async function handleDownload() {
    if (!result?.runId) return;
    setLoading(true);
    try {
      const blob = await downloadRunExport(result.runId);
      saveBlobAsFile(blob, `leads-run-${result.runId}.csv`);
    } finally {
      setLoading(false);
    }
  }

  if (!result) {
    return (
      <div className="modules-dashboard__view modules-dashboard__view--placeholder">
        <h2 className="modules-dashboard__placeholder-title">Resultados</h2>
        <p className="modules-dashboard__placeholder-text">Nenhuma execucao recente para exibir.</p>
      </div>
    );
  }

  return (
    <div className="modules-dashboard__view modules-dashboard__view--results">
      <div className="results-panel">
        <div>
          <h2>Resultados da execucao</h2>
          <p>Run ID: {result.runId}</p>
          {daysToExpire !== null && (
            <div className="results-expiration">
              Expira em {daysToExpire} dia(s). O download sera bloqueado apos esse prazo.
            </div>
          )}
        </div>
        <button type="button" onClick={handleDownload} disabled={loading}>
          {loading ? 'Gerando Excel...' : 'Baixar Excel'}
        </button>
      </div>

      <LeadsTable leads={result.leads} />
    </div>
  );
}
