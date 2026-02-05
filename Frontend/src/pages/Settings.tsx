import { useEffect, useState } from 'react';
import { fetchSettings, updateSettings, type AppSettings } from '../api/settingsApi';

const RETENTION_OPTIONS = [1, 3, 5, 7, 15];

export default function Settings() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [googleApiKey, setGoogleApiKey] = useState('');
  const [maxLeadsPerRun, setMaxLeadsPerRun] = useState(200);
  const [retentionDays, setRetentionDays] = useState(3);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchSettings()
      .then((data) => {
        setSettings(data);
        setMaxLeadsPerRun(data.maxLeadsPerRun);
        setRetentionDays(data.retentionDays);
      })
      .catch((err) => setMessage((err as Error)?.message || 'Erro ao carregar configuracoes'));
  }, []);

  async function handleSave() {
    setLoading(true);
    setMessage(null);
    try {
      const updated = await updateSettings({
        googleApiKey: googleApiKey.trim() ? googleApiKey.trim() : undefined,
        maxLeadsPerRun,
        retentionDays
      });
      setSettings(updated);
      setGoogleApiKey('');
      setMessage('Configuracoes salvas com sucesso.');
    } catch (err) {
      setMessage((err as Error)?.message || 'Erro ao salvar configuracoes');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modules-dashboard__view modules-dashboard__view--settings">
      <div className="settings-card">
        <div>
          <h2>Configuracoes</h2>
          <p>Controle de custo, chave Google e retencao dos relatorios.</p>
        </div>

        {message && <div className="settings-card__message">{message}</div>}

        <div className="settings-form">
          <label>
            Chave Google Places API
            <input
              type="password"
              placeholder={settings?.googleApiKeyMask ? `Atual: ${settings.googleApiKeyMask}` : 'Informe a chave'}
              value={googleApiKey}
              onChange={(e) => setGoogleApiKey(e.target.value)}
            />
          </label>

          <label>
            Maximo de leads por execucao
            <input
              type="number"
              min={1}
              max={1000}
              value={maxLeadsPerRun}
              onChange={(e) => setMaxLeadsPerRun(Number(e.target.value))}
            />
          </label>

          <label>
            Retencao de relatorios
            <select value={retentionDays} onChange={(e) => setRetentionDays(Number(e.target.value))}>
              {RETENTION_OPTIONS.map((days) => (
                <option key={days} value={days}>
                  {days} dia(s)
                </option>
              ))}
            </select>
          </label>

          <button type="button" onClick={handleSave} disabled={loading}>
            {loading ? 'Salvando...' : 'Salvar'}
          </button>
        </div>

        <div className="settings-card__note">
          Dados sensiveis nao sao armazenados no banco. Somente Place IDs e metadados ficam persistidos.
        </div>
      </div>
    </div>
  );
}
