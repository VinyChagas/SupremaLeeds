import { useState } from 'react';
import { login } from '../api';
import './Login.scss';

type Props = { onLoggedIn: () => void };

export default function Login({ onLoggedIn }: Props) {
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !pass) {
      setErr('Preencha usuário e senha.');
      return;
    }
    setLoading(true);
    setErr(null);
    try {
      const { token } = await login(user.trim(), pass);
      localStorage.setItem('token', token);
      setSuccess(true);
      setTimeout(onLoggedIn, 1400);
    } catch (e: any) {
      setErr(e.message || 'Falha no login');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrap">
      {success && (
        <div className="login-success" aria-live="polite">
          <div className="success-burst" />
          <div className="success-ring" />
          <div className="success-ring delay" />
          <div className="success-particles">
            {Array.from({ length: 12 }).map((_, idx) => (
              <span key={idx} style={{ ['--i' as any]: idx }} />
            ))}
          </div>
          <div className="success-text">Acesso liberado</div>
        </div>
      )}
      <div className="login-bg" aria-hidden="true">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
        <div className="grid" />
      </div>

      <div className="login-panel">
        <div className="login-card">
          <div className="login-left">
            <div className="login-brand">
              <div className="brand-mark">SL</div>
              <div className="brand-text">
                <h1>SupremaLeeds</h1>
                <p className="brand-subtitle">Acesso seguro ao painel</p>
              </div>
            </div>

            <form className="login-form" onSubmit={submit}>
              <div className="card-header">
                <h2>Entrar</h2>
                <span className="status-dot" aria-hidden="true" />
                <p className="subtitle">Conecte-se para continuar</p>
              </div>

              <label>
                <span>Usuário</span>
                <input
                  autoFocus
                  type="text"
                  value={user}
                  onChange={(e) => setUser(e.target.value)}
                  placeholder="admin"
                />
              </label>

              <label>
                <span>Senha</span>
                <div className="password">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={pass}
                    onChange={(e) => setPass(e.target.value)}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    className="toggle"
                    onClick={() => setShowPass((s) => !s)}
                    aria-label={showPass ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showPass ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>
              </label>

              {err && <div className="error">{err}</div>}

              <button className="submit" type="submit" disabled={loading}>
                <span>{loading ? 'Entrando…' : 'Entrar'}</span>
                <i className="btn-glow" aria-hidden="true" />
              </button>
            </form>
          </div>

          <div className="login-right">
            <div className="right-orb" aria-hidden="true" />
            <div className="right-content">
              <h2>Bem-vindo.</h2>
              <p>
                Acesse insights avançados e monitore seus processos com segurança e
                velocidade.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}