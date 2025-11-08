// src/pages/Modules.tsx
import { useMemo, useState } from 'react';
import './Modules.scss';

type ServerStatus = 'online' | 'offline';

type MenuItem = {
  label: string;
  icon: JSX.Element;
  action?: () => void;
  active?: boolean;
};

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

export default function Modules({ onOpenLeads }: { onOpenLeads: () => void }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [serverStatus] = useState<ServerStatus>('online');

  const menuItems: MenuItem[] = useMemo(
    () => [
      { label: 'Dashboard', icon: DashboardIcon, active: true },
      { label: 'Nova Busca', icon: SearchIcon, action: onOpenLeads },
      { label: 'Resultados', icon: ResultsIcon },
      { label: 'Configurações', icon: SettingsIcon },
      { label: 'Sair', icon: LogoutIcon },
    ],
    [onOpenLeads]
  );

  const metrics = useMemo(
    () => [
      {
        title: 'Leads hoje',
        value: '128',
        trend: '+12%',
        descriptor: 'vs. ontem',
        accent: 'emerald',
      },
      {
        title: 'Taxa de conversão',
        value: '32,4%',
        trend: '+3,1%',
        descriptor: 'últimos 7 dias',
        accent: 'blue',
      },
      {
        title: 'Consultas ativas',
        value: '5',
        trend: '+2',
        descriptor: 'em paralelo',
        accent: 'amber',
      },
      {
        title: 'Tempo médio',
        value: '2m 37s',
        trend: '-15s',
        descriptor: 'por captura',
        accent: 'purple',
      },
    ],
    []
  );

  const activities = useMemo(
    () => [
      { id: 1, title: 'Busca “Ecommerce Brasil”', time: 'Há 12 minutos', status: 'Finalizada com 48 leads' },
      { id: 2, title: 'Busca “Logística RJ”', time: 'Há 35 minutos', status: 'Coleta em andamento' },
      { id: 3, title: 'Integração CRM', time: 'Há 1 hora', status: 'Sincronização concluída' },
    ],
    []
  );

  const leadPerformance = useMemo(
    () => [
      { source: 'LinkedIn', leads: 64, growth: '+18%' },
      { source: 'Google Maps', leads: 39, growth: '+7%' },
      { source: 'Instagram', leads: 21, growth: '-4%' },
      { source: 'Web Scraper', leads: 17, growth: '+11%' },
    ],
    []
  );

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
            <div className={`modules-dashboard__status-badge ${serverStatus === 'online' ? 'is-online' : 'is-offline'}`}>
              <span className="modules-dashboard__status-indicator" />
              {serverStatus === 'online' ? 'Servidor Online' : 'Servidor Offline'}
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
          <section className="metrics-grid">
            {metrics.map((metric) => (
              <article key={metric.title} className="metric-card">
                <div className="metric-card__top">
                  <div className="metric-card__label">{metric.title}</div>
                  <span className={`metric-card__trend metric-card__trend--${metric.accent}`}>
                    {metric.trend}
                  </span>
                </div>
                <div className="metric-card__value">{metric.value}</div>
                <div className="metric-card__descriptor">{metric.descriptor}</div>
              </article>
            ))}
          </section>

          <section className="modules-dashboard__panel modules-dashboard__panel--columns">
            <article className="activity-card">
              <div className="activity-card__header">
                <div>
                  <h2 className="activity-card__title">Monitoramento em tempo real</h2>
                  <p className="activity-card__subtitle">Acompanhe as buscas e coletas mais recentes</p>
                </div>
                <button onClick={onOpenLeads} className="activity-card__cta">
                  <svg className="modules-dashboard__svg-icon" fill="none" viewBox="0 0 24 24">
                    <path d="M12 5v14m7-7H5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Nova busca
                </button>
              </div>
              <div className="activity-card__list">
                {activities.map((activity) => (
                  <div key={activity.id} className="activity-card__item">
                    <div className="activity-card__item-text">
                      <div className="activity-card__item-title">{activity.title}</div>
                      <div className="activity-card__item-time">{activity.time}</div>
                    </div>
                    <div className="activity-card__item-status">{activity.status}</div>
                  </div>
                ))}
              </div>
            </article>

            <article className="sources-card">
              <h2 className="sources-card__title">Distribuição por fonte</h2>
              <p className="sources-card__subtitle">Comparativo das últimas 24 horas</p>
              <div className="sources-card__list">
                {leadPerformance.map((item) => (
                  <div key={item.source} className="sources-card__row">
                    <div className="sources-card__progress">
                      <div className="sources-card__progress-head">
                        <span className="sources-card__progress-label">{item.source}</span>
                        <span className="sources-card__progress-value">{item.leads} leads</span>
                      </div>
                      <div className="sources-card__progress-bar">
                        <div
                          className="sources-card__progress-fill"
                          style={{ width: `${Math.min(100, item.leads)}%` }}
                        />
                      </div>
                    </div>
                    <span
                      className={`sources-card__growth ${item.growth.startsWith('+') ? 'is-positive' : 'is-negative'}`}
                    >
                      {item.growth}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          </section>

          <section className="modules-dashboard__panel modules-dashboard__panel--schedule">
            <article className="schedule-card">
              <div className="schedule-card__head">
                <h2 className="schedule-card__title">Próximos agendamentos</h2>
                <button className="schedule-card__link">Ver agenda completa</button>
              </div>
              <div className="schedule-card__list">
                {['10:30 • Inbound B2B', '14:00 • Leads imobiliários', '16:15 • Prospects SaaS'].map((item) => (
                  <div key={item} className="schedule-card__item">
                    <span className="schedule-card__item-text">{item}</span>
                    <button className="schedule-card__item-link">Detalhes</button>
                  </div>
                ))}
              </div>
            </article>

            <article className="checklist-card">
              <h2 className="checklist-card__title">Checklist de qualidade</h2>
              <p className="checklist-card__subtitle">Indicadores essenciais da operação</p>
              <div className="checklist-card__list">
                {[
                  { label: 'Integridade das dados capturados', score: 92 },
                  { label: 'Taxa de enriquecimento', score: 88 },
                  { label: 'Cobertura de segmentos', score: 76 },
                ].map((item) => (
                  <div key={item.label} className="checklist-card__item">
                    <div className="checklist-card__item-head">
                      <span className="checklist-card__item-label">{item.label}</span>
                      <span className="checklist-card__item-score">{item.score}%</span>
                    </div>
                    <div className="checklist-card__progress">
                      <div
                        className={`checklist-card__progress-fill ${item.score > 80 ? 'is-success' : 'is-warning'}`}
                        style={{ width: `${item.score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </section>
        </main>
      </div>
    </div>
  );
}