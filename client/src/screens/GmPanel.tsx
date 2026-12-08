import { useState } from 'react';
import {
  ABILITY_NAMES, MONSTERS, MONSTER_BY_ID, PAINTABLE_TILES, PROP_KINDS, PROPS, SKILL_IDS, SKILLS, THEME_IDS, THEMES, TILE_INFO, TRACKS,
  type Ability, type Adv, type TableView, type ThemeId,
} from '@md/shared';
import { monsterUri, propImage } from '../art';
import type { NetSession } from '../net';
import type { GmTool } from '../renderer';

const TILE_NAMES: Record<string, string> = Object.fromEntries(PAINTABLE_TILES.map((t) => [t, TILE_INFO[t].name]));

export interface GmRendererApi {
  tool: GmTool;
  brushSize: number;
  paintTile: string;
  paintProp: string;
  paintMonster: string;
  setTool: (t: GmTool, extra?: { tile?: string; prop?: string; monster?: string; brush?: number }) => void;
}

export default function GmPanel({ net, renderer }: { net: NetSession; renderer: GmRendererApi }) {
  const v = net.view!;
  const s = net.scene;
  const [tab, setTab] = useState<'cena' | 'mapa' | 'bestiario' | 'combate' | 'mesa'>('mapa');
  const [gen, setGen] = useState({ name: 'Nova Cena', theme: 'cripta' as ThemeId, w: 52, h: 36 });
  const [check, setCheck] = useState({ kind: 'pericia', key: 'percepcao', dc: 15, label: '', adv: 'normal' as Adv, todos: true });
  const [narr, setNarr] = useState('');
  const [xp, setXp] = useState(100);
  const [selected, setSelected] = useState<string>('');

  const selTok = v.tokens.find((t) => t.id === selected) ?? null;

  const toolBtn = (t: GmTool, label: string, title = '') => (
    <button className={`tool${renderer.tool === t ? ' on' : ''}`} title={title} onClick={() => renderer.setTool(t)}>{label}</button>
  );

  return (
    <div className="gm-panel">
      <nav className="gm-tabs">
        {([['cena', 'Cena'], ['mapa', 'Mapa'], ['bestiario', 'Bestiário'], ['combate', 'Combate'], ['mesa', 'Mesa']] as const).map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
        ))}
      </nav>

      {tab === 'cena' && (
        <div className="gm-body">
          <h4>Cena atual: {v.scenes.find((x) => x.id === v.sceneId)?.name}</h4>
          <div className="scene-list">
            {v.scenes.map((sc) => (
              <div key={sc.id} className={`scene-row${sc.id === v.sceneId ? ' on' : ''}`}>
                <span onClick={() => net.send('gmSelectScene', { id: sc.id })}>{sc.name} <em className="muted small">({THEMES[sc.theme].name})</em></span>
                <button className="mini" onClick={() => { const n = prompt('Nome da cena:', sc.name); if (n) net.send('gmRenameScene', { id: sc.id, name: n }); }}>✎</button>
                {v.scenes.length > 1 && sc.id !== v.sceneId && <button className="mini" onClick={() => confirm('Apagar esta cena?') && net.send('gmDeleteScene', { id: sc.id })}>✕</button>}
              </div>
            ))}
          </div>
          <h4>Gerar nova cena</h4>
          <input value={gen.name} onChange={(e) => setGen({ ...gen, name: e.target.value })} maxLength={60} />
          <select value={gen.theme} onChange={(e) => setGen({ ...gen, theme: e.target.value as ThemeId })}>
            {THEME_IDS.map((t) => <option key={t} value={t}>{THEMES[t].name}</option>)}
          </select>
          <div className="row small">
            <label>Larg <input type="number" min={20} max={80} value={gen.w} onChange={(e) => setGen({ ...gen, w: +e.target.value })} /></label>
            <label>Alt <input type="number" min={16} max={60} value={gen.h} onChange={(e) => setGen({ ...gen, h: +e.target.value })} /></label>
          </div>
          <button className="btn gold" onClick={() => net.send('gmGenerate', { name: gen.name, theme: gen.theme, w: gen.w, h: gen.h })}>Gerar & Ativar</button>
          <h4>Visão dinâmica</h4>
          <label className="check"><input type="checkbox" checked={s?.dynamicVision ?? false} onChange={(e) => net.send('gmSceneSettings', { dynamicVision: e.target.checked })} /> Luz e sombra vivas (jogadores veem só o que os heróis enxergam)</label>
          <label className="check">Claridade ambiente
            <input type="range" min={0} max={1} step={0.05} value={s?.ambient ?? 0} onChange={(e) => net.send('gmSceneSettings', { ambient: +e.target.value })} />
          </label>
        </div>
      )}

      {tab === 'mapa' && (
        <div className="gm-body">
          <h4>Ferramenta</h4>
          <div className="tool-grid">
            {toolBtn('select', '↖ Mover', 'Selecionar e mover tokens')}
            {toolBtn('fog+', '🌫 Revelar', 'Revelar névoa (arrastar)')}
            {toolBtn('fog-', '⬛ Esconder', 'Esconder sob névoa')}
            {toolBtn('fog-room+', '🚪+ Sala', 'Revelar a sala inteira ao clicar')}
            {toolBtn('fog-room-', '🚪− Sala', 'Esconder a sala inteira')}
            {toolBtn('paint', '🧱 Pintar', 'Pintar o tile escolhido')}
            {toolBtn('prop-place', '📦 Objeto', 'Colocar objeto')}
            {toolBtn('prop-remove', '🧹 Remover', 'Remover objeto do tile')}
            {toolBtn('token-place', '👹 Criatura', 'Colocar criatura/NPC do bestiário')}
          </div>
          <label className="row small">Pincel <input type="range" min={1} max={5} value={renderer.brushSize} onChange={(e) => renderer.setTool(renderer.tool, { brush: +e.target.value })} /> {renderer.brushSize}</label>
          <div className="row gap sm-gap">
            <button className="btn sm" onClick={() => net.send('gmFog', { all: true, value: true })}>Revelar tudo</button>
            <button className="btn sm" onClick={() => net.send('gmFog', { all: true, value: false })}>Cobrir tudo</button>
          </div>
          <h4>Tile</h4>
          <select value={renderer.paintTile} onChange={(e) => renderer.setTool('paint', { tile: e.target.value })}>
            {PAINTABLE_TILES.map((t) => <option key={t} value={t}>{TILE_NAMES[t]}</option>)}
          </select>
          <h4>Objeto</h4>
          <div className="prop-grid">
            {PROP_KINDS.map((k) => {
              const im = propImage(k);
              return (
                <button key={k} className={`prop${renderer.paintProp === k ? ' on' : ''}`} title={PROPS[k].name} onClick={() => renderer.setTool('prop-place', { prop: k })}>
                  <img src={im.src} alt={PROPS[k].name} />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'bestiario' && (
        <div className="gm-body">
          <p className="muted small">Escolha a criatura, depois clique no mapa para colocá-la. ✖2 coloca duas.</p>
          <div className="bestiary">
            {MONSTERS.map((m) => (
              <div key={m.id} className={`beast${renderer.paintMonster === m.id && renderer.tool === 'token-place' ? ' on' : ''}`} onClick={() => renderer.setTool('token-place', { monster: m.id })}>
                <img src={monsterUri(m.id)} alt="" />
                <div>
                  <b>{m.name}</b>
                  <span className="muted small">ND {m.cr} · CA {m.ac} · {m.hp} PV</span>
                </div>
                <div className="beast-acts">
                  <button className="mini" title="Colocar visível" onClick={(e) => { e.stopPropagation(); renderer.setTool('token-place', { monster: m.id }); }}>＋</button>
                </div>
              </div>
            ))}
          </div>
          <h4>Tokens na cena ({v.tokens.length})</h4>
          <div className="tok-list">
            {v.tokens.map((t) => (
              <div key={t.id} className={`tok-row${selected === t.id ? ' on' : ''}`} onClick={() => setSelected(selected === t.id ? '' : t.id)}>
                <span className={`dot ${t.kind}`} />
                <b>{t.name}</b>
                <span className="muted small">{t.kind === 'pc' ? (t.hpStatus ?? `${t.hp}/${t.maxHp}`) : `${t.hp}/${t.maxHp}`}</span>
                {t.hidden && <span className="muted small">👁</span>}
                {t.dead && <span className="muted small">☠</span>}
              </div>
            ))}
          </div>
          {selTok && (
            <div className="tok-edit">
              <h4>{selTok.name} {selTok.dead && '☠'}</h4>
              {selTok.monsterId && <img className="tok-img" src={monsterUri(selTok.sprite)} alt="" />}
              {selTok.monsterId && <p className="muted small">{MONSTER_BY_ID[selTok.monsterId]?.desc}</p>}
              <div className="row gap">
                <label>PV <input type="number" value={selTok.hp} onChange={(e) => net.send('gmTokenUpdate', { id: selTok.id, patch: { hp: +e.target.value } })} /></label>
                <label>Máx <input type="number" value={selTok.maxHp} onChange={(e) => net.send('gmTokenUpdate', { id: selTok.id, patch: { maxHp: +e.target.value } })} /></label>
                <label>CA <input type="number" value={selTok.ac} onChange={(e) => net.send('gmTokenUpdate', { id: selTok.id, patch: { ac: +e.target.value } })} /></label>
              </div>
              <div className="row gap">
                <button className="mini" onClick={() => net.send('gmTokenUpdate', { id: selTok.id, patch: { hidden: !selTok.hidden } })}>{selTok.hidden ? '👁 Revelar' : '👁 Esconder'}</button>
                <button className="mini" onClick={() => net.send('gmTokenUpdate', { id: selTok.id, patch: { dead: !selTok.dead, hp: selTok.dead ? 1 : 0 } })}>{selTok.dead ? 'Ressuscitar' : 'Matar'}</button>
                <button className="mini" onClick={() => net.send('gmBanner', { tokenId: selTok.id })}>📣 Dramatizar</button>
                <button className="mini danger" onClick={() => { net.send('gmTokenRemove', { id: selTok.id }); setSelected(''); }}>Remover</button>
              </div>
              {selTok.monsterId && MONSTER_BY_ID[selTok.monsterId]?.attacks.map((a, i) => (
                <div key={i} className="atk-row">
                  <span className="muted small">{a.name} +{a.toHit} · {a.damage} {a.damageType}</span>
                  <button className="btn sm" onClick={() => net.send('monsterRoll', { tokenId: selTok.id, attackIdx: i, part: 'ataque', targetTokenId: firstPc(v) })}>Atacar</button>
                  <button className="btn sm ghost" onClick={() => net.send('monsterRoll', { tokenId: selTok.id, attackIdx: i, part: 'dano', targetTokenId: firstPc(v) })}>Dano</button>
                </div>
              ))}
              {selTok.monsterId && <p className="muted xs">Dica: o ataque acima mira o primeiro herói; para mirar outro, use "Atacar" e passe o alvo no painel de Combate.</p>}
            </div>
          )}
        </div>
      )}

      {tab === 'combate' && (
        <div className="gm-body">
          <div className="row gap">
            {!v.initiative.active
              ? <button className="btn danger" onClick={() => net.send('gmInitStart', {})}>⚔ Iniciar Combate</button>
              : <>
                <button className="btn primary" onClick={() => net.send('gmInitNext', { dir: 1 })}>Próximo turno →</button>
                <button className="btn ghost sm" onClick={() => net.send('gmInitNext', { dir: -1 })}>←</button>
                <button className="btn ghost" onClick={() => net.send('gmInitEnd', {})}>Encerrar</button>
              </>}
          </div>
          {v.initiative.active && (
            <div className="init-list">
              <div className="muted small">Rodada {v.initiative.round}</div>
              {v.initiative.entries.map((e, i) => (
                <div key={e.id} className={`init-row${i === v.initiative.turn ? ' on' : ''}`}>
                  <b>{e.init < -50 ? '—' : e.init}</b>
                  <span>{e.name}</span>
                  <button className="mini" onClick={() => { const n = prompt('Iniciativa:', String(e.init)); if (n) net.send('gmInitSet', { id: e.id, init: +n }); }}>✎</button>
                  <button className="mini" onClick={() => net.send('gmInitRemove', { id: e.id })}>✕</button>
                </div>
              ))}
            </div>
          )}
          <h4>Pedir teste aos jogadores</h4>
          <select value={check.kind} onChange={(e) => setCheck({ ...check, kind: e.target.value })}>
            <option value="pericia">Perícia</option>
            <option value="salvaguarda">Salvaguarda</option>
            <option value="atributo">Atributo</option>
            <option value="iniciativa">Iniciativa</option>
          </select>
          {check.kind === 'pericia' && (
            <select value={check.key} onChange={(e) => setCheck({ ...check, key: e.target.value })}>
              {SKILL_IDS.map((k) => <option key={k} value={k}>{SKILLS[k].name}</option>)}
            </select>
          )}
          {(check.kind === 'salvaguarda' || check.kind === 'atributo') && (
            <select value={check.key} onChange={(e) => setCheck({ ...check, key: e.target.value })}>
              {(Object.keys(ABILITY_NAMES) as Ability[]).map((k) => <option key={k} value={k}>{ABILITY_NAMES[k]}</option>)}
            </select>
          )}
          <div className="row small">
            <label>CD <input type="number" min={0} max={40} value={check.dc} onChange={(e) => setCheck({ ...check, dc: +e.target.value })} /></label>
            <select value={check.adv} onChange={(e) => setCheck({ ...check, adv: e.target.value as Adv })}>
              <option value="normal">Normal</option><option value="vantagem">Vantagem</option><option value="desvantagem">Desvantagem</option>
            </select>
          </div>
          <input placeholder="Motivo (ex: A ponte range...)" value={check.label} onChange={(e) => setCheck({ ...check, label: e.target.value })} />
          <button className="btn primary" onClick={() => {
            net.send('gmCheck', { label: check.label || 'Teste!', kind: check.kind as 'pericia', key: check.key, dc: check.dc || null, targets: ['todos'], adv: check.adv });
          }}>Pedir a todos</button>

          <h4>Descanso do grupo</h4>
          <div className="row gap">
            <button className="btn sm" onClick={() => net.send('gmRest', { type: 'curto' })}>Descanso curto</button>
            <button className="btn sm" onClick={() => net.send('gmRest', { type: 'longo' })}>Descanso longo</button>
          </div>
          <h4>Conceder XP</h4>
          <div className="row small">
            <input type="number" value={xp} onChange={(e) => setXp(+e.target.value)} />
            <button className="btn sm gold" onClick={() => net.send('gmXp', { amount: xp, characterIds: Object.keys(v.characters) })}>Dar a todos</button>
          </div>
        </div>
      )}

      {tab === 'mesa' && (
        <div className="gm-body">
          <h4>Narrar aos jogadores</h4>
          <textarea rows={4} value={narr} onChange={(e) => setNarr(e.target.value)} placeholder="A porta range ao se abrir, revelando…" />
          <button className="btn gold" disabled={!narr.trim()} onClick={() => { net.send('gmNarrate', { text: narr }); setNarr(''); }}>📜 Narrar</button>
          <h4>Trilha sonora</h4>
          <div className="chip-row wrap">
            {(Object.keys(TRACKS) as (keyof typeof TRACKS)[]).map((t) => (
              <button key={t} className={`chip wide${v.music === t ? ' sel' : ''}`} onClick={() => net.send('gmMusic', { track: t })}>{TRACKS[t]}</button>
            ))}
          </div>
          <h4>Configurações</h4>
          <label className="check"><input type="checkbox" checked={v.settings.lockMovement} onChange={(e) => net.send('gmSettings', { lockMovement: e.target.checked })} /> Travar movimento no turno (só move no próprio turno)</label>
          <label className="check"><input type="checkbox" checked={v.settings.autoDamage} onChange={(e) => net.send('gmSettings', { autoDamage: e.target.checked })} /> Aplicar dano automaticamente após acerto</label>
          <label className="check"><input type="checkbox" checked={v.settings.showMonsterHp} onChange={(e) => net.send('gmSettings', { showMonsterHp: e.target.checked })} /> Mostrar PV dos monstros aos jogadores</label>
          <h4>Jogadores</h4>
          {v.players.map((p) => (
            <div key={p.userId} className="player-row">
              <span className="dot" style={{ background: p.color }} />
              <b>{p.username}</b> {p.isGm && <em className="gm-tag">MESTRE</em>} <span className={`muted small`}>{p.online ? '🟢' : '⚫'}</span>
              <span className="muted small">{p.characterId ? v.characters[p.characterId]?.name : 'sem herói'}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const firstPc = (v: TableView) => v.tokens.find((t) => t.kind === 'pc' && !t.dead)?.id;
