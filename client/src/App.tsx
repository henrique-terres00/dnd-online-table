import { useEffect, useState } from 'react';
import { api, clearSession, getStoredUser, getToken, setSession, type User } from './api';
import Login from './screens/Login';
import Home from './screens/Home';
import Create from './screens/Create';
import Table from './screens/Table';
import { titleArt } from './art';

export type Screen =
  | { name: 'login' }
  | { name: 'home' }
  | { name: 'create'; edit?: string }
  | { name: 'table'; campaignId: string; roomId: string; isGm: boolean; title: string };

export default function App() {
  const [user, setUser] = useState<User | null>(getStoredUser());
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    (async () => {
      if (getToken()) {
        try {
          const me = await api.me();
          setUser(me.user);
        } catch {
          clearSession();
          setUser(null);
        }
      }
      setBooting(false);
    })();
  }, []);

  const onAuth = (token: string, u: User) => {
    setSession(token, u);
    setUser(u);
    setScreen({ name: 'home' });
  };

  if (booting) {
    return (
      <div className="boot" style={{ backgroundImage: `url("${titleArt()}")` }}>
        <div className="boot-title">Masmorras <span>&</span> Dragões</div>
        <div className="boot-sub">despertando os dados…</div>
      </div>
    );
  }

  if (!user) return <Login onAuth={onAuth} />;

  switch (screen.name) {
    case 'home':
      return <Home user={user} go={setScreen} onLogout={async () => { await api.logout().catch(() => undefined); clearSession(); setUser(null); }} />;
    case 'create':
      return <Create editId={screen.edit} go={setScreen} />;
    case 'table':
      return <Table user={user} campaignId={screen.campaignId} roomId={screen.roomId} isGm={screen.isGm} campaignName={screen.title} go={setScreen} />;
    default:
      return <Home user={user} go={setScreen} onLogout={async () => { clearSession(); setUser(null); }} />;
  }
}
