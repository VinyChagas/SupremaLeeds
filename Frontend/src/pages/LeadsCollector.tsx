// src/pages/LeadsCollector.tsx
import { useEffect, useMemo, useRef, useState } from 'react';
import { API_URL, authHeaders } from '../api';

// Lista UFs
const UFS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];

type EventMsg = {
  status: 'running' | 'done' | 'error';
  found: number;
  inserted: number;
  elapsedMs: number;
  message?: string;
}

export default function LeadsCollector() {
  const [segment, setSegment] = useState('Arquitetura');
  const [uf, setUf] = useState('PR');
  const [maxResults, setMaxResults] = useState(50);
  const [runId, setRunId] = useState<string | null>(null);
  const [progress, setProgress] = useState<EventMsg | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState<string>('00:00');

  // timer local
  useEffect(() => {
    const id = setInterval(() => {
      if (startedAt) {
        const sec = Math.floor((Date.now() - startedAt) / 1000);
        const mm = String(Math.floor(sec / 60)).padStart(2, '0');
        const ss = String(sec % 60).padStart(2, '0');
        setElapsed(`${mm}:${ss}`);
      }
    }, 300);
    return () => clearInterval(id);
  }, [startedAt]);

  // iniciar busca
  async function startSearch() {
    setProgress(null);
    setRunId(null);
    setStartedAt(Date.now());
    const r = await fetch(`${API_URL}/search/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ segment, uf, maxResults })
    });
    if (!r.ok) {
      alert('Erro ao iniciar busca'); 
      return;
    }
    const { runId } = await r.json();
    setRunId(runId);

    // conectar SSE
    const ev = new EventSource(`${API_URL.replace('http', 'http')}/events/${runId}`, { withCredentials: false });
    ev.onmessage = (msg) => {
      const data: EventMsg = JSON.parse(msg.data);
      setProgress(data);
      if (data.status === 'done' || data.status === 'error') {
        ev.close();
      }
    };
    ev.onerror = () => {
      // pode reconectar se quiser
      ev.close();
    };
  }

  const percent = useMemo(() => {
    if (!progress) return 0;
    return Math.min(100, Math.round((progress.inserted / maxResults) * 100));
  }, [progress, maxResults]);

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-bold">Coletor de Leads</h1>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="md:col-span-2">
          <label className="text-sm">Segmento</label>
          <input className="border p-2 w-full" value={segment} onChange={e=>setSegment(e.target.value)} placeholder="Ex.: Arquitetura" />
        </div>
        <div>
          <label className="text-sm">UF</label>
          <select className="border p-2 w-full" value={uf} onChange={e=>setUf(e.target.value)}>
            {UFS.map(u => <option key={u} value={u}>{u}</option>)}
          </select>
        </div>
        <div>
          <label className="text-sm">Máx. resultados</label>
          <input type="number" min={1} max={180} className="border p-2 w-full" value={maxResults} onChange={e=>setMaxResults(Number(e.target.value))} />
        </div>
      </div>

      <div className="flex gap-3">
        <button onClick={startSearch} className="bg-black text-white px-4 py-2 rounded">Iniciar busca</button>
        {runId && <a className="px-4 py-2 rounded border" href={`${API_URL}/runs/${runId}/export`} target="_blank">Exportar CSV</a>}
      </div>

      {progress && (
        <div className="space-y-2">
          <div className="text-sm text-gray-600">Tempo decorrido: <b>{elapsed}</b></div>
          <div className="w-full h-3 bg-gray-200 rounded">
            <div className="h-3 bg-green-600 rounded" style={{ width: `${percent}%` }} />
          </div>
          <div className="text-sm">
            <b>Status:</b> {progress.status} • <b>Encontrados:</b> {progress.found} • <b>Inseridos:</b> {progress.inserted} / {maxResults}
          </div>
          {progress.status === 'error' && <div className="text-red-600 text-sm">{progress.message}</div>}
        </div>
      )}
    </div>
  );
}