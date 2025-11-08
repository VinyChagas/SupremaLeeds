import { useState } from 'react';
import { login } from '../api';
import './Login.scss';

type Props = { onLoggedIn: () => void };

export default function Login({ onLoggedIn }: Props) {
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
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
      onLoggedIn();
    } catch (e: any) {
      setErr(e.message || 'Falha no login');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={submit}>
        <h1>SupremaLeeds</h1>
        <p className="subtitle">Acesso</p>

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
          {loading ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  );
}