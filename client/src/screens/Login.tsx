import { useState } from 'react';
import { api, type User } from '../api';
import { titleArt } from '../art';
import { audio } from '../audio';

export default function Login({ onAuth }: { onAuth: (token: string, user: User) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const r = mode === 'login' ? await api.login(username.trim(), password) : await api.register(username.trim(), password);
      audio.play('nivel');
      onAuth(r.token, r.user);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Erro desconhecido');
    } finally { setBusy(false); }
  };

  return (
    <div className="screen login-screen" style={{ backgroundImage: `url("${titleArt()}")` }}>
      <div className="login-veil" />
      <div className="login-card">
        <h1 className="game-title">Masmorras <em>&</em> Dragões</h1>
        <div className="game-sub">As Profundezas de Khar-Morath · mesa virtual</div>
        <form onSubmit={submit}>
          <label>Nome de aventureiro</label>
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus maxLength={20} placeholder="ex: larry_o_mago" autoComplete="username" />
          <label>Senha</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} maxLength={100} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
          {err && <div className="form-err">{err}</div>}
          <button className="btn primary big" disabled={busy || !username.trim() || !password}>
            {busy ? '…' : mode === 'login' ? 'Entrar na Taverna' : 'Forjar Conta'}
          </button>
        </form>
        <button className="btn link" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); }}>
          {mode === 'login' ? 'Novo por aqui? Crie sua conta' : 'Já tem conta? Entre'}
        </button>
      </div>
    </div>
  );
}
