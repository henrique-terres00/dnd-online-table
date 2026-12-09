import { useState } from 'react';
import { api, type User } from '../api';
import { titleArt } from '../art';
import { audio } from '../audio';
import { LangToggle, useT } from '../i18n';

export default function Login({ onAuth }: { onAuth: (token: string, user: User) => void }) {
  const { t } = useT();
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
      setErr(ex instanceof Error ? ex.message : t('Erro desconhecido', 'Unknown error'));
    } finally { setBusy(false); }
  };

  return (
    <div className="screen login-screen" style={{ backgroundImage: `url("${titleArt()}")` }}>
      <div className="login-veil" />
      <LangToggle className="login-lang" />
      <div className="login-card">
        <h1 className="game-title">{t('Masmorras', 'Dungeons')} <em>&</em> {t('Dragões', 'Tables')}</h1>
        <div className="game-sub">{t('As Profundezas de Khar-Morath · mesa virtual', 'The Depths of Khar-Morath · virtual tabletop')}</div>
        <form onSubmit={submit}>
          <label>{t('Nome de aventureiro', 'Adventurer name')}</label>
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus maxLength={20} placeholder={t('ex: larry_o_mago', 'e.g.: larry_the_wizard')} autoComplete="username" />
          <label>{t('Senha', 'Password')}</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} maxLength={100} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
          {err && <div className="form-err">{err}</div>}
          <button className="btn primary big" disabled={busy || !username.trim() || !password}>
            {busy ? '…' : mode === 'login' ? t('Entrar na Taverna', 'Enter the Tavern') : t('Forjar Conta', 'Forge Account')}
          </button>
        </form>
        <button className="btn link" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); }}>
          {mode === 'login' ? t('Novo por aqui? Crie sua conta', 'New here? Create your account') : t('Já tem conta? Entre', 'Have an account? Sign in')}
        </button>
      </div>
    </div>
  );
}
