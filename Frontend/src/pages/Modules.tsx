// src/pages/Modules.tsx
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import './Modules.scss';
import LeadsCollector from './LeadsCollector';
import Results from './Results';
import Settings from './Settings';
import LeadsBase from './LeadsBase';
import { placeTypes } from '../constants/placeTypes';
import { useDashboard } from '../hooks/useDashboard';
import { useDashboardStream } from '../hooks/useDashboardStream';
import type { RecentRunItem, TimeRangeKey } from '../types/dashboard';
import type { GenerateLeadsResponse } from '../api/leadsApi';

export type AppView = 'dashboard' | 'leads' | 'results' | 'settings' | 'catalog';

const DARK_MODE_KEY = 'suprema:darkMode';

type ServerStatus = 'online' | 'offline';

type MenuItem = {
  label: string;
  icon: ReactNode;
  action?: () => void;
  active?: boolean;
};

type ActivityItem = {
  runId: string;
  at: string;
  title: string;
  status: string;
  tone: 'running' | 'finished' | 'error';
};

const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2
});

const numberFormatter = new Intl.NumberFormat('pt-BR');

const chartColors = ['#3b82f6', '#60a5fa', '#818cf8', '#38bdf8', '#22c55e', '#f97316', '#f59e0b'];

function formatUsd(value?: number | null) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return usdFormatter.format(value);
}

function formatNumber(value?: number | null) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return numberFormatter.format(value);
}

function getTypeLabel(type?: string | null) {
  if (!type) return '—';
  return placeTypes.find((item) => item.value === type)?.label ?? type;
}

function formatRelativeTime(iso: string) {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes <= 0) return 'Agora';
  if (diffMinutes < 60) return `Há ${diffMinutes} min`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `Há ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  return `Há ${diffDays} dias`;
}

function formatBucketLabel(value: string) {
  if (value.includes('T')) {
    return value.slice(11, 16);
  }
  return value.slice(5);
}

function buildActivityFromRun(run: RecentRunItem): ActivityItem {
  const title = `Busca “${getTypeLabel(run.type)}”${run.city ? ` em ${run.city}` : ''}`;
  const isError = run.status === 'error';
  const isRunning = run.status === 'running';
  const status = isRunning
    ? 'Em andamento'
    : isError
      ? 'Erro na execução'
      : `Finalizada com ${formatNumber(run.leadsSaved)} leads • ${formatUsd(run.costUsd)}`;
  return {
    runId: run.runId,
    at: run.at,
    title,
    status,
    tone: isError ? 'error' : isRunning ? 'running' : 'finished'
  };
}

function mergeActivities(previous: ActivityItem[], runs: RecentRunItem[]) {
  const map = new Map(previous.map((item) => [item.runId, item]));
  const next = runs.map((run) => {
    const existing = map.get(run.runId);
    if (!existing) return buildActivityFromRun(run);
    const updated = buildActivityFromRun(run);
    if (existing.tone === 'running' && updated.tone === 'finished') {
      return updated;
    }
    return {
      ...updated,
      status: existing.tone === 'running' ? existing.status : updated.status,
      tone: existing.tone === 'running' ? existing.tone : updated.tone
    };
  });
  return next;
}

const DashboardIcon = (
  <svg className="modules-dashboard__svg-icon" fill="none" viewBox="0 0 24 24">
    <path d="M3 13h8V3H3zm10 8h8v-8h-8zM3 21h8v-6H3zm10-10h8V3h-8z" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const SearchIcon = (
  <svg className="modules-dashboard__svg-icon" fill="none" viewBox="0 0 24 24">
    <path d="m21 21-4.35-4.35M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ResultsIcon = (
  <svg className="modules-dashboard__svg-icon" fill="none" viewBox="0 0 24 24">
    <path d="M4 21v-8m8 8V11m8 10V3" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const SettingsIcon = (
  <svg className="modules-dashboard__svg-icon" fill="none" viewBox="0 0 24 24">
    <path d="M10.5 4.5h3m5.25 8.25a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-5.182 8.25H9.432a1.5 1.5 0 0 1-1.44-1.08l-.33-1.188a1.5 1.5 0 0 0-.948-1.02l-1.152-.414a1.5 1.5 0 0 1-.924-1.932l.45-1.2a1.5 1.5 0 0 0 0-1.08l-.45-1.2a1.5 1.5 0 0 1 .924-1.932l1.152-.414a1.5 1.5 0 0 0 .948-1.02l.33-1.188A1.5 1.5 0 0 1 9.432 3h3.136a1.5 1.5 0 0 1 1.44 1.08l.33 1.188a1.5 1.5 0 0 0 .948 1.02l1.152.414a1.5 1.5 0 0 1 .924 1.932l-.45 1.2a1.5 1.5 0 0 0 0 1.08l.45 1.2a1.5 1.5 0 0 1-.924 1.932l-1.152.414a1.5 1.5 0 0 0-.948 1.02l-.33 1.188a1.5 1.5 0 0 1-1.44 1.08Z" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M10.5 12a1.5 1.5 0 1 0 3 0 1.5 1.5 0 0 0-3 0Z" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const LogoutIcon = (
  <svg className="modules-dashboard__svg-icon" fill="none" viewBox="0 0 24 24">
    <path d="M15.75 3v2.25H8.25A2.25 2.25 0 0 0 6 7.5v9a2.25 2.25 0 0 0 2.25 2.25h7.5V21h3V3h-3Zm-10.5 9h6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="m9.75 9 2.25 3-2.25 3" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CollapseIcon = ({ collapsed }: { collapsed: boolean }) => (
  <svg className="modules-dashboard__svg-icon" fill="none" viewBox="0 0 24 24">
    <path
      d={collapsed ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

type ModulesProps = {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
};

export default function Modules({ currentView, onNavigate }: ModulesProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [range, setRange] = useState<TimeRangeKey>('7d');
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [lastResult, setLastResult] = useState<GenerateLeadsResponse | null>(null);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem(DARK_MODE_KEY) === 'true');
  const {
    summaries,
    timeseries,
    topTypes,
    recentRuns,
    loading,
    error,
    refetch,
    refetchSummaries,
    refreshRecentRuns,
    applySummaryUpdate,
    setRecentRuns
  } = useDashboard(range);

  const { status: streamStatus } = useDashboardStream({
    onRunStarted: (payload) => {
      const title = `Busca “${getTypeLabel(payload.filters?.type)}”${payload.filters?.city ? ` em ${payload.filters.city}` : ''}`;
      setActivities((prev) =>
        [
          {
            runId: payload.runId,
            at: payload.startedAt,
            title,
            status: 'Em andamento',
            tone: 'running' as const
          },
          ...prev.filter((item) => item.runId !== payload.runId)
        ].slice(0, 10)
      );
      setRecentRuns((prev) => {
        const next = [
          {
            runId: payload.runId,
            at: payload.startedAt,
            type: payload.filters?.type ?? '',
            city: payload.filters?.city ?? '',
            status: 'running',
            leadsSaved: 0,
            costUsd: 0,
            durationSec: null
          },
          ...prev.filter((item) => item.runId !== payload.runId)
        ];
        return next.slice(0, 10);
      });
    },
    onRunProgress: (payload) => {
      setActivities((prev) =>
        prev.map((item) => {
          if (item.runId !== payload.runId) return item;
          let status = item.status;
          if (payload.stage === 'search') {
            status = payload.found ? `Busca com ${formatNumber(payload.found)} resultados` : 'Buscando resultados';
          }
          if (payload.stage === 'details') {
            if (payload.detailsDone && payload.detailsTotal) {
              status = `Detalhes ${payload.detailsDone}/${payload.detailsTotal}`;
            } else {
              status = 'Buscando detalhes';
            }
          }
          if (payload.stage === 'saving') {
            status = 'Salvando leads...';
          }
          return { ...item, status, tone: 'running' };
        })
      );
    },
    onRunFinished: (payload) => {
      setActivities((prev) =>
        prev.map((item) => {
          if (item.runId !== payload.runId) return item;
          const status =
            payload.status === 'error'
              ? 'Erro na execução'
              : `Finalizada com ${formatNumber(payload.leadsSaved)} leads • ${formatUsd(payload.costUsd)}`;
          return { ...item, status, tone: payload.status === 'error' ? 'error' : 'finished' };
        })
      );
      setRecentRuns((prev) =>
        prev.map((item) => {
          if (item.runId !== payload.runId) return item;
          return {
            ...item,
            status: payload.status,
            leadsSaved: payload.leadsSaved,
            costUsd: payload.costUsd,
            durationSec: payload.durationSec
          };
        })
      );
      refetchSummaries(['24h', '7d']);
      refreshRecentRuns();
    },
    onDashboardUpdated: (payload) => {
      if (payload?.summary) {
        applySummaryUpdate(payload.range, payload.summary);
      }
    }
  });

  const serverStatus: ServerStatus = streamStatus === 'online' ? 'online' : 'offline';
  const summary24h = summaries['24h'];
  const summary7d = summaries['7d'];
  const summary30d = summaries['30d'];
  const activeRuns = activities.filter((item) => item.tone === 'running').length;

  const menuItems: MenuItem[] = useMemo(
    () => [
      { label: 'Dashboard', icon: DashboardIcon, active: currentView === 'dashboard', action: () => onNavigate('dashboard') },
      { label: 'Nova Busca', icon: SearchIcon, active: currentView === 'leads', action: () => onNavigate('leads') },
      { label: 'Resultados', icon: ResultsIcon, active: currentView === 'results', action: () => onNavigate('results') },
      { label: 'Base de Leads', icon: ResultsIcon, active: currentView === 'catalog', action: () => onNavigate('catalog') },
      { label: 'Configurações', icon: SettingsIcon, active: currentView === 'settings', action: () => onNavigate('settings') },
      { label: 'Sair', icon: LogoutIcon, action: () => { localStorage.removeItem('token'); window.location.reload(); } },
    ],
    [currentView, onNavigate]
  );

  const metrics = useMemo(
    () => [
      {
        title: 'Leads hoje',
        value: formatNumber(summary24h?.kpis.totalLeadsSaved),
        trend: '24h',
        descriptor: 'leads salvos',
        accent: 'emerald'
      },
      {
        title: 'Custo hoje',
        value: formatUsd(summary24h?.kpis.totalCostUsd),
        trend: '24h',
        descriptor: 'estimado',
        accent: 'blue'
      },
      {
        title: 'Buscas no mês',
        value: formatNumber(summary30d?.kpis.totalRuns),
        trend: '30d',
        descriptor: 'execuções',
        accent: 'amber'
      },
      {
        title: 'Custo médio por lead',
        value: formatUsd(summary7d?.kpis.avgCostPerLeadUsd),
        trend: '7d',
        descriptor: 'últimos 7 dias',
        accent: 'purple'
      }
    ],
    [summary24h?.kpis.totalCostUsd, summary24h?.kpis.totalLeadsSaved, summary30d?.kpis.totalRuns, summary7d?.kpis.avgCostPerLeadUsd]
  );

  useEffect(() => {
    if (recentRuns.length === 0) return;
    setActivities((prev) => mergeActivities(prev, recentRuns));
  }, [recentRuns]);

  useEffect(() => {
    document.documentElement.classList.toggle('theme-dark', darkMode);
    localStorage.setItem(DARK_MODE_KEY, String(darkMode));
  }, [darkMode]);

  const topTypesMax = Math.max(1, ...topTypes.map((item) => item.count));
  const topTypesChart = topTypes.map((item, index) => ({
    name: getTypeLabel(item.type),
    value: item.count,
    color: chartColors[index % chartColors.length]
  }));

  const chartSeries = timeseries?.series ?? [];

  return (
    <div className={`modules-dashboard ${sidebarCollapsed ? 'modules-dashboard--sidebar-collapsed' : ''}`}>
      <aside className={`modules-dashboard__sidebar ${sidebarCollapsed ? 'modules-dashboard__sidebar--collapsed' : ''}`}>
        <div className="modules-dashboard__sidebar-head">
          <div className="modules-dashboard__sidebar-logo">SL</div>
          {!sidebarCollapsed && (
            <div className="modules-dashboard__sidebar-text">
              <div className="modules-dashboard__sidebar-title">SupremaLeeds</div>
              <div className="modules-dashboard__sidebar-subtitle">Automação de inteligência</div>
            </div>
          )}
        </div>

        <nav className="modules-dashboard__sidebar-nav">
          {menuItems.map((item) => (
            <button
              key={item.label}
              onClick={item.action}
              className={`modules-dashboard__menu-item ${item.active ? 'is-active' : ''}`}
            >
              <span className={`modules-dashboard__menu-icon ${item.active ? 'is-active' : ''}`}>{item.icon}</span>
              {!sidebarCollapsed && <span className="modules-dashboard__menu-label">{item.label}</span>}
            </button>
          ))}
        </nav>

        <div className="modules-dashboard__sidebar-footer">
          <button
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            className={`modules-dashboard__collapse-btn ${sidebarCollapsed ? 'is-collapsed' : ''}`}
          >
            <CollapseIcon collapsed={sidebarCollapsed} />
            {!sidebarCollapsed && <span>Fechar menu</span>}
          </button>
        </div>
      </aside>

      <div className="modules-dashboard__content">
        <header className="modules-dashboard__header">
          <div className="modules-dashboard__header-brand">
            <div className="modules-dashboard__header-icon">
              <svg className="modules-dashboard__header-icon-svg" fill="none" viewBox="0 0 24 24">
                <path d="M12 2a5 5 0 0 0-5 5c0 1.34.52 2.55 1.37 3.44a9.01 9.01 0 0 0-4.08 4.56 1 1 0 0 0 .92 1.37h13.58a1 1 0 0 0 .92-1.37 9.01 9.01 0 0 0-4.08-4.56A5 5 0 0 0 17 7a5 5 0 0 0-5-5Z" stroke="#fff" strokeWidth="1.5" />
                <path d="M9 19a3 3 0 0 0 6 0" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
            <div className="modules-dashboard__header-text">
              <div className="modules-dashboard__header-title">SupremaLeeds</div>
              <div className="modules-dashboard__header-subtitle">Plataforma de Coleta Inteligente de Leads</div>
            </div>
          </div>

          <div className="modules-dashboard__header-actions">
            <button
              type="button"
              className={`modules-dashboard__theme-toggle ${darkMode ? 'is-active' : ''}`}
              aria-pressed={darkMode}
              onClick={() => setDarkMode((prev) => !prev)}
            >
              <span className="modules-dashboard__theme-dot" />
              {darkMode ? 'Modo Claro' : 'Modo Noturno'}
            </button>
            <div className={`modules-dashboard__status-badge ${serverStatus === 'online' ? 'is-online' : 'is-offline'}`}>
              <span className="modules-dashboard__status-indicator" />
              {serverStatus === 'online' ? 'Servidor Online' : 'Servidor Offline'}
            </div>
            <div className="modules-dashboard__range">
              {(['24h', '7d', '30d'] as TimeRangeKey[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setRange(item)}
                  className={`modules-dashboard__range-btn ${range === item ? 'is-active' : ''}`}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="modules-dashboard__active-runs">
              Consultas ativas: <strong>{activeRuns}</strong>
            </div>
            <div className="modules-dashboard__user">
              <div className="modules-dashboard__user-avatar">VC</div>
              <div className="modules-dashboard__user-text">
                <div className="modules-dashboard__user-name">Vinícius Chagas</div>
                <div className="modules-dashboard__user-role">Administrador</div>
              </div>
            </div>
          </div>
        </header>

        <main className="modules-dashboard__main">
          {currentView === 'dashboard' && (
            <>
          <section className="metrics-grid">
            {metrics.map((metric) => (
              <article key={metric.title} className="metric-card">
                <div className="metric-card__top">
                  <div className="metric-card__label">{metric.title}</div>
                  <span className={`metric-card__trend metric-card__trend--${metric.accent}`}>
                    {metric.trend}
                  </span>
                </div>
                <div className="metric-card__value">
                  {loading ? <span className="metric-card__skeleton" /> : metric.value}
                </div>
                <div className="metric-card__descriptor">{metric.descriptor}</div>
              </article>
            ))}
          </section>

          {error && (
            <section className="modules-dashboard__panel modules-dashboard__panel--error">
              <div className="dashboard-error">
                <div>
                  <strong>Não foi possível carregar o dashboard.</strong>
                  <span>{error}</span>
                </div>
                <button type="button" onClick={refetch} className="dashboard-error__retry">
                  Tentar novamente
                </button>
              </div>
            </section>
          )}

          <section className="modules-dashboard__panel modules-dashboard__panel--charts">
            <article className="chart-card">
              <div className="chart-card__header">
                <div>
                  <h2 className="chart-card__title">Custo ao longo do tempo</h2>
                  <p className="chart-card__subtitle">Últimos {range === '24h' ? '24h' : range}</p>
                </div>
              </div>
              <div className="chart-card__body">
                {chartSeries.length === 0 ? (
                  <div className="chart-card__empty">Sem dados no período.</div>
                ) : (
                  <ResponsiveContainer width="100%" height={240}>
                    <LineChart data={chartSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.3)" />
                      <XAxis dataKey="t" tick={{ fontSize: 12 }} tickFormatter={formatBucketLabel} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(value) => formatUsd(Number(value))} />
                      <Line type="monotone" dataKey="costUsd" stroke="#3b82f6" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </article>

            <article className="chart-card">
              <div className="chart-card__header">
                <div>
                  <h2 className="chart-card__title">Leads ao longo do tempo</h2>
                  <p className="chart-card__subtitle">Últimos {range === '24h' ? '24h' : range}</p>
                </div>
              </div>
              <div className="chart-card__body">
                {chartSeries.length === 0 ? (
                  <div className="chart-card__empty">Sem dados no período.</div>
                ) : (
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={chartSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.3)" />
                      <XAxis dataKey="t" tick={{ fontSize: 12 }} tickFormatter={formatBucketLabel} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(value) => formatNumber(Number(value))} />
                      <Bar dataKey="leadsSaved" fill="#22c55e" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </article>

            <article className="chart-card chart-card--donut">
              <div className="chart-card__header">
                <div>
                  <h2 className="chart-card__title">Profissões mais buscadas</h2>
                  <p className="chart-card__subtitle">Top 10 • últimos 30 dias</p>
                </div>
              </div>
              <div className="chart-card__body">
                {topTypesChart.length === 0 ? (
                  <div className="chart-card__empty">Sem dados no período.</div>
                ) : (
                  <ResponsiveContainer width="100%" height={240}>
                    <PieChart>
                      <Pie data={topTypesChart} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                        {topTypesChart.map((entry, index) => (
                          <Cell key={`${entry.name}-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </article>
          </section>

          <section className="modules-dashboard__panel modules-dashboard__panel--columns">
            <article className="activity-card">
              <div className="activity-card__header">
                <div>
                  <h2 className="activity-card__title">Monitoramento em tempo real</h2>
                  <p className="activity-card__subtitle">Acompanhe as buscas e coletas mais recentes</p>
                </div>
                <button onClick={() => onNavigate('leads')} className="activity-card__cta">
                  <svg className="modules-dashboard__svg-icon" fill="none" viewBox="0 0 24 24">
                    <path d="M12 5v14m7-7H5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Nova busca
                </button>
              </div>
              <div className="activity-card__list">
                {activities.length === 0 ? (
                  <div className="activity-card__empty">Sem execuções recentes.</div>
                ) : (
                  activities.map((activity) => (
                    <div key={activity.runId} className="activity-card__item">
                      <div className="activity-card__item-text">
                        <div className="activity-card__item-title">{activity.title}</div>
                        <div className="activity-card__item-time">{formatRelativeTime(activity.at)}</div>
                      </div>
                      <div className={`activity-card__item-status is-${activity.tone}`}>{activity.status}</div>
                    </div>
                  ))
                )}
              </div>
            </article>

            <article className="sources-card">
              <h2 className="sources-card__title">Top profissões</h2>
              <p className="sources-card__subtitle">Últimos 30 dias</p>
              <div className="sources-card__list">
                {topTypes.length === 0 ? (
                  <div className="sources-card__empty">Sem dados de profissões.</div>
                ) : (
                  topTypes.map((item) => (
                    <div key={item.type} className="sources-card__row">
                      <div className="sources-card__progress">
                        <div className="sources-card__progress-head">
                          <span className="sources-card__progress-label">{getTypeLabel(item.type)}</span>
                          <span className="sources-card__progress-value">{item.count} buscas</span>
                        </div>
                        <div className="sources-card__progress-bar">
                          <div
                            className="sources-card__progress-fill"
                            style={{ width: `${Math.round((item.count / topTypesMax) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </article>
          </section>
            </>
          )}

          {currentView === 'leads' && (
            <div className="modules-dashboard__view modules-dashboard__view--leads">
              <LeadsCollector
                onBack={() => onNavigate('dashboard')}
                onResult={(result) => {
                  setLastResult(result);
                }}
              />
            </div>
          )}

          {currentView === 'results' && (
            <Results result={lastResult} />
          )}

          {currentView === 'settings' && (
            <Settings />
          )}

          {currentView === 'catalog' && (
            <LeadsBase />
          )}
        </main>
      </div>
    </div>
  );
}