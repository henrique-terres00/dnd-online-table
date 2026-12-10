import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  ABILITY_NAMES, CLASSES, RACES, SKILLS, TRACKS, attacksOf, fmtMod, hpStatus,
  type Adv, type CheckRequest, type LogEntry, type RollEvent, type TokenView,
} from '@dnd/shared';
import type { User } from '../api';
import { NetSession } from '../net';
import { MapRenderer, type GmTool } from '../renderer';
import { DiceAnimator } from '../diceAnim';
import { audio } from '../audio';
import { monsterUri, portraitUri } from '../art';
import Sheet, { type RollReq } from './Sheet';
import { LangToggle, useT } from '../i18n';
import GmPanel from './GmPanel';
import type { Screen } from '../App';

export default function Table({ user, campaignId, roomId, isGm, campaignName, go }: {
  user: User; campaignId: string; roomId: string; isGm: boolean; campaignName: string; go: (s: Screen) => void;
}) {
  const { t, n } = useT();
  const [net] = useState(() => new NetSession());
  const version = useSyncExternalStore(net.subscribe, () => net.version);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<MapRenderer | null>(null);
  const diceRef = useRef<DiceAnimator | null>(null);
  const [rightTab, setRightTab] = useState<'chat' | 'ficha' | 'mestre'>('chat');
  const [sheetChar, setSheetChar] = useState<string | null>(null);
  const [toasts, setToasts] = useState<{ id: number; text: string; tone: string }[]>([]);
  const [banner, setBanner] = useState<{ title: string; subtitle: string; sprite: string } | null>(null);
  const [narrate, setNarrate] = useState<{ text: string; title?: string } | null>(null);
  const [chatText, setChatText] = useState('');
  const [adv, setAdv] = useState<Adv>('normal');
  const [targetTok, setTargetTok] = useState<string | null>(null);
  const [lastAtk, setLastAtk] = useState<{ attackId: string; tokenId: string; crit: boolean; t: number } | null>(null);
  const [expr, setExpr] = useState('1d20');
  const [gmTool, setGmTool] = useState<{ tool: GmTool; tile?: string; prop?: string; monster?: string; brush?: number }>({ tool: 'select' });
  const logEndRef = useRef<HTMLDivElement>(null);

  const view = net.view;
  const myCharId = view?.you.characterId ?? null;
  const myChar = myCharId ? view?.characters[myCharId] : null;
  const myToken = view?.tokens.find((t) => t.kind === 'pc' && t.ownerId === user.id) ?? null;
  const targetToken = targetTok ? view?.tokens.find((t) => t.id === targetTok) : null;

  const toast = useCallback((text: string, tone = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-4), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);

  // ---------- conexão ----------
  useEffect(() => {
    net.setHandlers({
      onRoll: (r: RollEvent) => {
        diceRef.current?.play(r);
        if (r.userId === user.id && r.kind === 'ataque' && (r.outcome === 'acerto' || r.outcome === 'critico')) {
          setLastAtk({ attackId: '', tokenId: '', crit: r.result.crit, t: Date.now() });
        }
      },
      onBanner: (b) => { setBanner(b); setTimeout(() => setBanner(null), 4200); },
      onNarrate: (n) => setNarrate(n),
      onPing: (p) => { rendererRef.current?.ping(p); audio.play('ping'); },
      onSfx: (k) => audio.play(k),
      onToast: (t) => toast(t.text, t.tone),
    });
    net.connect(roomId, campaignId).catch((e) => toast(e instanceof Error ? e.message : t('Falha ao conectar', 'Failed to connect'), 'erro'));
    return () => { net.disconnect(); audio.stopTrack(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- renderer ----------
  const ready = !!net.scene && !!net.view;
  useEffect(() => {
    if (!ready || !canvasRef.current || rendererRef.current) return;
    if (stageRef.current && !diceRef.current) {
      diceRef.current = new DiceAnimator();
      diceRef.current.mount(stageRef.current);
    }
    rendererRef.current = new MapRenderer(canvasRef.current, {
      onTileClick: (x, y) => {
        if (!rendererRef.current) return;
        if (net.view?.you.isGm || !myTokenRef.current) { return; }
        net.send('tokenMove', { id: myTokenRef.current.id, x, y });
      },
      onTokenClick: (id) => {
        const t = net.view?.tokens.find((tk) => tk.id === id);
        if (!t) return;
        if (net.view?.you.isGm) {
          if (t.kind === 'pc' && t.characterId) setSheetChar(t.characterId);
          else setRightTab('mestre');
          return;
        }
        if (t.kind === 'pc' && t.ownerId === user.id) setRightTab('ficha');
        else if (t.kind !== 'pc') { setTargetTok(t.id); audio.play('click'); }
      },
      onTokenDrop: (id, x, y) => net.send('tokenMove', { id, x, y }),
      onCells: (cells, commit) => {
        const r = rendererRef.current;
        const v = net.view;
        if (!r || !v || !commit) return;
        const t = r.tool;
        if (t === 'fog+' || t === 'fog-') net.send('gmFog', { cells: cells.map((c) => (net.scene ? c.y * net.scene.w + c.x : 0)), value: t === 'fog+' });
        else if (t === 'fog-room+' || t === 'fog-room-') net.send('gmFog', { room: cells[0], value: t === 'fog-room+' });
        else if (t === 'paint') net.send('gmPaint', { cells: cells.map((c) => ({ ...c, t: r.paintTile })) });
        else if (t === 'prop-place') net.send('gmPropAdd', { kind: r.paintProp as never, ...cells[0] });
        else if (t === 'prop-remove') net.send('gmPropRemove', cells[0]);
        else if (t === 'token-place') net.send('gmTokenAdd', { kind: 'monster', monsterId: r.paintMonster, x: cells[0].x, y: cells[0].y });
        else if (t === 'start') net.send('gmSetStart', cells[0]);
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const myTokenRef = useRef<TokenView | null>(null);
  myTokenRef.current = myToken ?? null;

  useEffect(() => {
    const r = rendererRef.current;
    (window as unknown as { __r: unknown }).__r = r;
    if (r && net.scene && net.view) {
      r.setData(net.scene, net.view, !!view?.you.isGm, myToken?.id ?? '', myChar ?? undefined);
    }
  }, [version, net, net.scene, net.view, view?.you.isGm, myToken?.id, myChar]);

  useEffect(() => {
    if (view?.music) audio.setTrack(view.music);
  }, [view?.music]);

  useEffect(() => {
    const r = rendererRef.current;
    if (!r) return;
    r.tool = gmTool.tool;
    if (gmTool.tile) r.paintTile = gmTool.tile as never;
    if (gmTool.prop) r.paintProp = gmTool.prop;
    if (gmTool.monster) r.paintMonster = gmTool.monster;
    if (gmTool.brush) r.brushSize = gmTool.brush;
  }, [gmTool]);

  useEffect(() => { logEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [net.log.length]);

  const rollReq = useCallback((r: RollReq) => {
    const target = r.targetTokenId ?? (r.roll?.kind === 'magia' ? targetTok ?? undefined : undefined);
    net.send('sheetRoll', { characterId: r.characterId, roll: r.roll as never, adv: r.adv ?? adv, targetTokenId: target, checkId: r.checkId });
  }, [net, adv, targetTok]);

  const attack = (attackId: string, target?: string) => {
    if (!myChar) return;
    net.send('sheetRoll', { characterId: myChar.id, roll: { kind: 'ataque', attackId }, adv, targetTokenId: target });
  };
  const damage = (attackId: string, crit: boolean, target?: string) => {
    if (!myChar) return;
    net.send('sheetRoll', { characterId: myChar.id, roll: { kind: 'dano', attackId, crit }, targetTokenId: target });
  };

  const doCheck = (ck: CheckRequest) => {
    if (!myChar) return;
    const roll =
      ck.kind === 'pericia' ? { kind: 'pericia', skill: ck.key }
        : ck.kind === 'salvaguarda' ? { kind: 'salvaguarda', ability: ck.key }
          : ck.kind === 'atributo' ? { kind: 'atributo', ability: ck.key }
            : { kind: 'iniciativa' };
    net.send('sheetRoll', { characterId: myChar.id, roll: roll as never, checkId: ck.id });
  };

  const rendererApi = {
    tool: gmTool.tool,
    brushSize: gmTool.brush ?? 2,
    paintTile: gmTool.tile ?? '1',
    paintProp: gmTool.prop ?? 'bau',
    paintMonster: gmTool.monster ?? 'goblin',
    setTool: (tool: GmTool, extra?: { tile?: string; prop?: string; monster?: string; brush?: number }) => setGmTool((g) => ({ ...g, tool, ...extra })),
  };

  if (!view) {
    return (
      <div className="table-screen"><div className="boot"><div className="boot-title">{t('Convocando os aventureiros…', 'Summoning the adventurers…')}</div><div className="boot-sub">{net.status}</div></div></div>
    );
  }

  const currentInit = view.initiative.active ? view.initiative.entries[view.initiative.turn] : null;

  return (
    <div className="table-screen">
      <header className="table-top">
        <button className="btn ghost sm" onClick={() => { net.disconnect(); go({ name: 'home' }); }}>← {t('Taverna', 'Tavern')}</button>
        <div className="tt-name">{view.name} <em className="muted small">· {view.scenes.find((s) => s.id === view.sceneId)?.name}</em></div>
        <div className="tt-music">🎵 {n(TRACKS[view.music])}</div>
        {isGm && <div className="tt-code">{t('Código', 'Code')}: <b>{view.inviteCode}</b></div>}
        <LangToggle />
        <div className={`conn ${net.status}`}>{net.status === 'conectado' ? '🟢' : net.status === 'reconectando' ? '🟡' : '🔴'} {net.status}</div>
        <button className="btn ghost sm" onClick={() => toast(audio.toggleMute() ? t('Som desligado', 'Sound off') : t('Som ligado', 'Sound on'))}>🔊</button>
      </header>

      <div className="table-main">
        <div className="map-wrap">
          <canvas ref={canvasRef} className="map-canvas" onDoubleClick={(e) => {
            const r = rendererRef.current;
            if (!r || !net.scene) return;
            const w = r.toWorld(e.nativeEvent.offsetX, e.nativeEvent.offsetY);
            net.send('ping', { x: Math.floor(w.x / r.TILE_PX), y: Math.floor(w.y / r.TILE_PX) });
          }} />

          {view.initiative.active && (
            <div className="init-bar">
              {view.initiative.entries.map((e, i) => (
                <div key={e.id} className={`init-chip${i === view.initiative.turn ? ' on' : ''} ${e.kind}`}>
                  {e.characterId && view.characters[e.characterId] ? (
                    <img src={portraitUri(view.characters[e.characterId].race, view.characters[e.characterId].cls, view.characters[e.characterId].appearance)} alt="" />
                  ) : e.tokenId && (view.tokens.find((t) => t.id === e.tokenId)?.sprite) ? (
                    <img src={monsterUri(view.tokens.find((t) => t.id === e.tokenId)!.sprite)} alt="" />
                  ) : null}
                  <span>{e.name}</span>
                  <b>{e.init < -50 ? '?' : e.init}</b>
                </div>
              ))}
              {isGm && <button className="btn sm primary" onClick={() => net.send('gmInitNext', { dir: 1 })}>▶</button>}
            </div>
          )}

          {view.checks.length > 0 && (
            <div className="checks">
              {view.checks.map((ck) => (
                <div key={ck.id} className="check-card">
                  <b>{ck.label}</b>
                  {ck.dc && <span className="muted small">CD {ck.dc}</span>}
                  {myChar && ck.targets.includes(myChar.id) && <button className="btn primary sm" onClick={() => doCheck(ck)}>{t('Rolar', 'Roll')}{ck.adv !== 'normal' ? ` (${n(ck.adv)})` : ''}</button>}
                  {isGm && <span className="muted small">{t('aguardando', 'waiting')} {ck.targets.filter((id) => id !== myChar?.id).length}</span>}
                </div>
              ))}
            </div>
          )}

          {myChar && (
            <div className="attack-bar">
              <img className="ab-portrait" src={portraitUri(myChar.race, myChar.cls, myChar.appearance)} onClick={() => setRightTab('ficha')} alt="" />
              <div className="ab-info">
                <b>{myChar.name}</b>
                <div className="hp-mini"><div style={{ width: `${(myChar.hp / Math.max(1, myChar.maxHp)) * 100}%` }} /></div>
                <span className="muted xs">{myChar.hp}/{myChar.maxHp} {t('PV', 'HP')} · {t('CA', 'AC')} {view.tokens.find((t) => t.characterId === myChar.id)?.ac || '—'} · {n(hpStatus(myChar.hp, myChar.maxHp))}</span>
              </div>
              <div className="ab-attacks">
                {attacksOf(myChar).map((a) => (
                  <button key={a.id} className="atk-btn" title={`${n(a.name)} — ${fmtMod(a.toHit)} ${t('acerto', 'to hit')}, ${a.damage} ${n(a.damageType)}`}
                    onClick={() => attack(a.id, targetTok ?? undefined)}>
                    {n(a.name)}
                  </button>
                ))}
                {lastAtk && targetTok === null && <button className="atk-btn dmg" onClick={() => setLastAtk(null)}>✕</button>}
              </div>
              {lastAtk && (
                <div className="ab-damage">
                  <button className="atk-btn dmg" onClick={() => { damage(lastAtk.attackId || attacksOf(myChar)[0].id, lastAtk.crit, lastAtk.tokenId || targetTok || undefined); setLastAtk(null); }}>
                    {lastAtk.crit ? t('💥 Dano CRÍTICO', '💥 CRITICAL Damage') : t('🎲 Rolar Dano', '🎲 Roll Damage')}
                  </button>
                </div>
              )}
              {targetToken && <div className="ab-target">🎯 {n(targetToken.name)} <button className="mini" onClick={() => setTargetTok(null)}>✕</button></div>}
              <div className="adv-tog">
                {(['desvantagem', 'normal', 'vantagem'] as Adv[]).map((a) => (
                  <button key={a} className={adv === a ? 'on' : ''} onClick={() => setAdv(a)}>{a === 'normal' ? '±' : a === 'vantagem' ? '▲▲' : '▼▼'}</button>
                ))}
              </div>
            </div>
          )}

          <div className="dice-stage" ref={stageRef} />
          {banner && (
            <div className="banner">
              <img src={monsterUri(banner.sprite)} alt="" />
              <div><h2>{banner.title}</h2><p>{banner.subtitle}</p></div>
            </div>
          )}
          <div className="toasts">{toasts.map((t) => <div key={t.id} className={`toast ${t.tone}`}>{t.text}</div>)}</div>
          <div className="map-help">{t('arraste o token · duplo-clique = ping · scroll = zoom · botão direito = mover câmera', 'drag the token · double-click = ping · scroll = zoom · right-drag = move camera')}</div>
        </div>

        <aside className="table-side">
          <nav className="side-tabs">
            <button className={rightTab === 'chat' ? 'on' : ''} onClick={() => setRightTab('chat')}>{t('Crônica', 'Chronicle')}</button>
            <button className={rightTab === 'ficha' ? 'on' : ''} onClick={() => setRightTab('ficha')}>{t('Ficha', 'Sheet')}</button>
            {isGm && <button className={rightTab === 'mestre' ? 'on' : ''} onClick={() => setRightTab('mestre')}>{t('Mestre', 'GM')}</button>}
          </nav>

          {rightTab === 'chat' && (
            <div className="chat-wrap">
              <div className="log-list">
                {net.log.map((e) => <LogRow key={e.id} e={e} n={n} />)}
                <div ref={logEndRef} />
              </div>
              <div className="chat-in">
                <input value={chatText} onChange={(e) => setChatText(e.target.value)} placeholder={t('Fale com a mesa… (/r 2d6)', 'Talk to the table… (/r 2d6)')}
                  onKeyDown={(e) => { if (e.key === 'Enter' && chatText.trim()) { net.send('chat', { text: chatText.trim() }); setChatText(''); } }} />
                <button className="btn primary sm" onClick={() => { if (chatText.trim()) { net.send('chat', { text: chatText.trim() }); setChatText(''); } }}>➤</button>
              </div>
              <div className="dice-tray">
                {['1d4', '1d6', '1d8', '1d10', '1d12', '1d20', '1d100'].map((d) => (
                  <button key={d} className={`dice-btn${expr === d ? ' on' : ''}`} onClick={() => setExpr(d)}>{d.replace('1', '')}</button>
                ))}
                <input className="dice-expr" value={expr} onChange={(e) => setExpr(e.target.value)} placeholder="2d6+3"
                  onKeyDown={(e) => { if (e.key === 'Enter' && expr.trim()) { net.send('roll', { expr: expr.trim(), adv }); } }} />
                <button className="btn gold sm" onClick={() => { if (expr.trim()) net.send('roll', { expr: expr.trim(), adv }); }}>{t('Rolar', 'Roll')}</button>
              </div>
            </div>
          )}

          {rightTab === 'ficha' && (
            sheetChar && view.characters[sheetChar] ? (
              <Sheet c={view.characters[sheetChar]} editable adv={adv} onRoll={rollReq}
                onUpdate={(c) => net.send('sheetUpdate', { sheet: c })} onClose={() => setSheetChar(null)} />
            ) : myChar ? (
              <Sheet c={myChar} editable={!isGm || myChar.ownerId === user.id || isGm} adv={adv} onRoll={rollReq}
                onUpdate={(c) => net.send('sheetUpdate', { sheet: c })} onClose={() => setRightTab('chat')} />
            ) : (
              <div className="empty-side">
                <p>{t('Escolha um herói para esta mesa no lobby.', 'Pick a hero for this table in the lobby.')}</p>
                <button className="btn primary" onClick={() => go({ name: 'home' })}>{t('Ir ao lobby', 'Go to lobby')}</button>
              </div>
            )
          )}

          {rightTab === 'mestre' && isGm && <GmPanel net={net} renderer={rendererApi} />}
        </aside>
      </div>

      {narrate && (
        <div className="modal-veil" onClick={() => setNarrate(null)}>
          <div className="narrate-card" onClick={(e) => e.stopPropagation()}>
            <div className="n-title">{narrate.title ?? t('O Mestre narra', 'The GM narrates')}</div>
            <p>{narrate.text}</p>
            <button className="btn primary" onClick={() => setNarrate(null)}>{t('Continuar', 'Continue')}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function LogRow({ e, n }: { e: LogEntry; n: (s: string) => string }) {
  if (e.kind === 'chat') {
    return <div className="log chat"><b style={{ color: e.color }}>{e.author}:</b> {e.text}</div>;
  }
  if (e.kind === 'narration') {
    return <div className="log narration"><em>📜 {e.text}</em></div>;
  }
  if (e.kind === 'roll' && e.roll) {
    const r = e.roll;
    const dice = r.result.dice.map((d) => d.value).join(', ');
    return (
      <div className={`log roll ${r.outcome ?? ''}`}>
        <b style={{ color: e.color }}>{e.author}</b> {r.label}
        <span className="roll-detail">{r.secret && r.result.total === -1 ? n('(rolagem secreta)') : `[${dice}]${r.result.modifier ? ` ${r.result.modifier > 0 ? '+' : '−'}${Math.abs(r.result.modifier)}` : ''} = `}</span>
        {r.result.total !== -1 && <b className={`total${r.result.crit ? ' crit' : r.result.fumble ? ' fumble' : ''}`}>{r.result.total}</b>}
        {r.outcome && <em className={`outcome ${r.outcome}`}>{n(({ critico: 'CRÍTICO', acerto: 'Acerto', erro: 'Erro', sucesso: 'Sucesso', falha: 'Falha' } as Record<string, string>)[r.outcome] ?? r.outcome)}</em>}
        {r.dc ? <span className="muted xs"> CD {r.dc}</span> : null}
      </div>
    );
  }
  return <div className="log system">{e.text}</div>;
}
