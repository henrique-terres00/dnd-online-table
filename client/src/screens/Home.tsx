import { useCallback, useEffect, useState } from 'react';
import { api, type CampaignSummary, type User } from '../api';
import type { CharacterSheet } from '@dnd/shared';
import { CLASSES, RACES, hpStatus } from '@dnd/shared';
import { portraitUri, titleArt } from '../art';
import { audio } from '../audio';
import { LangToggle, useT } from '../i18n';
import type { Screen } from '../App';

export default function Home({ user, go, onLogout }: { user: User; go: (s: Screen) => void; onLogout: () => void }) {
  const { t, n } = useT();
  const [chars, setChars] = useState<CharacterSheet[]>([]);
  const [camps, setCamps] = useState<CampaignSummary[]>([]);
  const [joinCode, setJoinCode] = useState('');
  const [campName, setCampName] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [pickFor, setPickFor] = useState<CampaignSummary | null>(null);

  const load = useCallback(async () => {
    try {
      const [c, p] = await Promise.all([api.characters(), api.campaigns()]);
      setChars(c.characters);
      setCamps(p.campaigns);
    } catch (e) { setErr(e instanceof Error ? e.message : t('Erro ao carregar', 'Failed to load')); }
  }, [t]);

  useEffect(() => { void load(); }, [load]);

  const openTable = async (c: CampaignSummary) => {
    setBusy(true); setErr('');
    try {
      const r = await api.room(c.id);
      go({ name: 'table', campaignId: c.id, roomId: r.roomId, isGm: r.isGm, title: c.name });
    } catch (e) { setErr(e instanceof Error ? e.message : t('Erro', 'Error')); } finally { setBusy(false); }
  };

  const enter = async (c: CampaignSummary) => {
    if (c.isGm) {
      if (chars.length || c.character_id) { setPickFor(c); return; }
      await openTable(c);
      return;
    }
    if (!c.character_id) {
      if (!chars.length) { go({ name: 'create' }); return; }
      setPickFor(c);
      return;
    }
    await openTable(c);
  };

  const createCampaign = async () => {
    if (campName.trim().length < 3 || busy) return;
    setBusy(true);
    try {
      await api.createCampaign(campName.trim());
      setCampName('');
      audio.play('nivel');
      await load();
    } catch (e) { setErr(e instanceof Error ? e.message : t('Erro', 'Error')); } finally { setBusy(false); }
  };

  const joinCampaign = async () => {
    if (joinCode.trim().length < 4 || busy) return;
    setBusy(true);
    try {
      const r = await api.joinCampaign(joinCode.trim());
      setJoinCode('');
      await load();
      setPickFor(r.campaign);
    } catch (e) { setErr(e instanceof Error ? e.message : t('Erro', 'Error')); } finally { setBusy(false); }
  };

  return (
    <div className="screen home-screen" style={{ backgroundImage: `url("${titleArt()}")` }}>
      <div className="home-veil" />
      <header className="home-header">
        <div className="brand">{t('Masmorras', 'Dungeons')} <em>&</em> {t('Dragões', 'Tables')}</div>
        <div className="home-user">
          <LangToggle />
          <span className="who">{user.username}</span>
          <button className="btn ghost sm" onClick={onLogout}>{t('Sair', 'Log out')}</button>
        </div>
      </header>

      {err && <div className="home-err">{err} <button onClick={() => setErr('')}>✕</button></div>}

      <div className="home-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>{t('Seus Heróis', 'Your Heroes')}</h2>
            <button className="btn primary sm" onClick={() => go({ name: 'create' })}>{t('+ Novo Personagem', '+ New Character')}</button>
          </div>
          {chars.length === 0 && <p className="muted">{t('Nenhum herói forjado ainda. Crie o primeiro!', 'No heroes forged yet. Create the first!')}</p>}
          <div className="char-list">
            {chars.map((c) => (
              <div key={c.id} className="char-card">
                <img src={portraitUri(c.race, c.cls, c.appearance)} alt="" />
                <div className="cc-info">
                  <div className="cc-name">{c.name}</div>
                  <div className="cc-sub">{n(RACES[c.race].name)} · {n(CLASSES[c.cls].name)} · {t('Nv', 'Lv')} {c.level}</div>
                  <div className="cc-sub small">{n(hpStatus(c.hp, c.maxHp))} · {c.xp} XP</div>
                </div>
                <div className="cc-actions">
                  <button className="btn ghost sm" onClick={() => go({ name: 'create', edit: c.id })}>{t('Editar', 'Edit')}</button>
                  <button className="btn danger sm" onClick={async () => { if (confirm(t(`Excluir ${c.name}?`, `Delete ${c.name}?`))) { await api.deleteCharacter(c.id); await load(); } }}>✕</button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel-head"><h2>{t('Suas Mesas', 'Your Tables')}</h2></div>
          <div className="join-row">
            <input className="code-input" placeholder={t('Código de convite', 'Invite code')} value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} maxLength={8} />
            <button className="btn primary" disabled={busy || joinCode.trim().length < 4} onClick={joinCampaign}>{t('Entrar', 'Join')}</button>
          </div>
          <div className="join-row">
            <input placeholder={t('Nome da nova campanha', 'New campaign name')} value={campName} onChange={(e) => setCampName(e.target.value)} maxLength={60} />
            <button className="btn gold" disabled={busy || campName.trim().length < 3} onClick={createCampaign}>{t('Criar como Mestre', 'Create as GM')}</button>
          </div>
          <div className="camp-list">
            {camps.map((c) => (
              <div key={c.id} className="camp-card">
                <div className="cc-info">
                  <div className="cc-name">{c.name} {c.isGm && <span className="gm-tag">{t('MESTRE', 'GM')}</span>}</div>
                  <div className="cc-sub small">{t('Código', 'Code')}: <b className="code">{c.invite_code}</b> · {c.members} {t('na mesa', 'at the table')}{c.char_name ? ` · ${t('jogando como', 'playing as')} ${c.char_name}` : ''}</div>
                </div>
                <div className="cc-actions">
                  {c.isGm
                    ? <button className="btn danger sm" onClick={async () => { if (confirm(t('Excluir a campanha e todo o progresso?', 'Delete the campaign and all progress?'))) { await api.deleteCampaign(c.id); await load(); } }}>✕</button>
                    : <button className="btn ghost sm" onClick={async () => { if (confirm(t('Sair desta mesa?', 'Leave this table?'))) { await api.leaveCampaign(c.id); await load(); } }}>{t('Sair', 'Leave')}</button>}
                  <button className="btn primary" disabled={busy} onClick={() => void enter(c)}>{c.isGm ? t('Abrir Mesa', 'Open Table') : c.character_id ? t('Jogar', 'Play') : t('Escolher Herói', 'Pick Hero')}</button>
                </div>
              </div>
            ))}
            {camps.length === 0 && <p className="muted">{t('Crie uma campanha como Mestre ou entre com um código.', 'Create a campaign as GM or join with a code.')}</p>}
          </div>
        </section>
      </div>

      {pickFor && (
        <div className="modal-veil" onClick={() => setPickFor(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{pickFor.isGm ? t(`Entrar com um herói em "${pickFor.name}"?`, `Enter with a hero in "${pickFor.name}"?`) : t(`Escolha seu herói para "${pickFor.name}"`, `Choose your hero for "${pickFor.name}"`)}</h3>
            <div className="char-list">
              {chars.map((c) => (
                <div key={c.id} className="char-card clickable" onClick={async () => {
                  await api.setCharacter(pickFor.id, c.id);
                  setPickFor(null);
                  await openTable({ ...pickFor, character_id: c.id });
                }}>
                  <img src={portraitUri(c.race, c.cls, c.appearance)} alt="" />
                  <div className="cc-info">
                    <div className="cc-name">{c.name}</div>
                    <div className="cc-sub">{n(RACES[c.race].name)} · {n(CLASSES[c.cls].name)} · {t('Nv', 'Lv')} {c.level}</div>
                  </div>
                </div>
              ))}
            </div>
            {pickFor.isGm && (
              <button className="btn ghost" onClick={async () => {
                if (pickFor.character_id) await api.setCharacter(pickFor.id, null);
                setPickFor(null);
                await openTable({ ...pickFor, character_id: null });
              }}>{t('Entrar só como Mestre (sem herói)', 'Enter as GM only (no hero)')}</button>
            )}
            <button className="btn ghost" onClick={() => { setPickFor(null); go({ name: 'create' }); }}>{t('+ Criar novo herói', '+ Create new hero')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
