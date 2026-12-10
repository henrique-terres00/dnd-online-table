import { useState } from 'react';
import {
  ABILITY_NAMES, MONSTERS, MONSTER_BY_ID, PAINTABLE_TILES, PROP_KINDS, PROPS, SKILL_IDS, SKILLS, THEME_IDS, THEMES, TILE_INFO, TRACKS,
  type Ability, type Adv, type TableView, type ThemeId,
} from '@dnd/shared';
import { monsterUri, propImage } from '../art';
import type { NetSession } from '../net';
import type { GmTool } from '../renderer';
import { useT } from '../i18n';

const TILE_NAMES: Record<string, string> = Object.fromEntries(PAINTABLE_TILES.map((t) => [t, TILE_INFO[t].name]));
const TILE_SWATCH: Record<string, string> = {
  '1': '#4a4956', '2': '#35343f', c: '#3d332a', '0': '#14141c', '3': '#8a5a2a',
  '5': '#2a4a66', d: '#152f42', '6': '#c8481a', '7': '#55556a', '8': '#6a6a78',
  '9': '#2e5a2a', a: '#1f4a1c', b: '#5a4630', e: '#4a3d2c',
  f: '#b89a5a', g: '#9ec8dd', h: '#7a5a38', i: '#5a4630',
};

export interface GmRendererApi {
  tool: GmTool;
  brushSize: number;
  paintTile: string;
  paintProp: string;
  paintMonster: string;
  setTool: (t: GmTool, extra?: { tile?: string; prop?: string; monster?: string; brush?: number }) => void;
}

export default function GmPanel({ net, renderer }: { net: NetSession; renderer: GmRendererApi }) {
  const { t, n } = useT();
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
        {([['cena', t('Cena', 'Scene')], ['mapa', t('Mapa', 'Map')], ['bestiario', t('Bestiário', 'Bestiary')], ['combate', t('Combate', 'Combat')], ['mesa', t('Mesa', 'Table')]] as const).map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
        ))}
      </nav>

      {tab === 'cena' && (
        <div className="gm-body">
          <h4>{t('Cena atual', 'Current scene')}: {v.scenes.find((x) => x.id === v.sceneId)?.name}</h4>
          <div className="scene-list">
            {v.scenes.map((sc) => (
              <div key={sc.id} className={`scene-row${sc.id === v.sceneId ? ' on' : ''}`}>
                <span onClick={() => net.send('gmSelectScene', { id: sc.id })}>{sc.name} <em className="muted small">({n(THEMES[sc.theme].name)})</em></span>
                <button className="mini" onClick={() => { const nm = prompt(t('Nome da cena:', 'Scene name:'), sc.name); if (nm) net.send('gmRenameScene', { id: sc.id, name: nm }); }}>✎</button>
                {v.scenes.length > 1 && sc.id !== v.sceneId && <button className="mini" onClick={() => confirm(t('Apagar esta cena?', 'Delete this scene?')) && net.send('gmDeleteScene', { id: sc.id })}>✕</button>}
              </div>
            ))}
          </div>
          <h4>{t('Gerar nova cena', 'Generate new scene')}</h4>
          <input value={gen.name} onChange={(e) => setGen({ ...gen, name: e.target.value })} maxLength={60} />
          <select value={gen.theme} onChange={(e) => setGen({ ...gen, theme: e.target.value as ThemeId })}>
            {THEME_IDS.map((t) => <option key={t} value={t}>{n(THEMES[t].name)}</option>)}
          </select>
          <div className="row small">
            <label>{t('Larg', 'W')} <input type="number" min={20} max={80} value={gen.w} onChange={(e) => setGen({ ...gen, w: +e.target.value })} /></label>
            <label>{t('Alt', 'H')} <input type="number" min={16} max={60} value={gen.h} onChange={(e) => setGen({ ...gen, h: +e.target.value })} /></label>
          </div>
          <button className="btn gold" onClick={() => net.send('gmGenerate', { name: gen.name, theme: gen.theme, w: gen.w, h: gen.h })}>{t('Gerar & Ativar', 'Generate & Activate')}</button>
          <h4>{t('Visão dinâmica', 'Dynamic vision')}</h4>
          <label className="check"><input type="checkbox" checked={s?.dynamicVision ?? false} onChange={(e) => net.send('gmSceneSettings', { dynamicVision: e.target.checked })} /> {t('Luz e sombra vivas (jogadores veem só o que os heróis enxergam)', 'Living light and shadow (players only see what heroes see)')}</label>
          <label className="check">{t('Claridade ambiente', 'Ambient light')}
            <input type="range" min={0} max={1} step={0.05} value={s?.ambient ?? 0} onChange={(e) => net.send('gmSceneSettings', { ambient: +e.target.value })} />
          </label>
        </div>
      )}

      {tab === 'mapa' && (
        <div className="gm-body">
          <h4>{t('Ferramenta', 'Tool')}</h4>
          <div className="tool-grid">
            {toolBtn('select', t('↖ Mover', '↖ Move'), t('Selecionar e mover tokens', 'Select and move tokens'))}
            {toolBtn('fog+', t('🌫 Revelar', '🌫 Reveal'), t('Revelar névoa (arrastar)', 'Reveal fog (drag)'))}
            {toolBtn('fog-', t('⬛ Esconder', '⬛ Hide'), t('Esconder sob névoa', 'Hide under fog'))}
            {toolBtn('fog-room+', t('🚪+ Sala', '🚪+ Room'), t('Revelar a sala inteira ao clicar', 'Reveal the whole room on click'))}
            {toolBtn('fog-room-', t('🚪− Sala', '🚪− Room'), t('Esconder a sala inteira', 'Hide the whole room'))}
            {toolBtn('paint', t('🧱 Pintar', '🧱 Paint'), t('Pintar o tile escolhido', 'Paint the chosen tile'))}
            {toolBtn('prop-place', t('📦 Objeto', '📦 Object'), t('Colocar objeto', 'Place object'))}
            {toolBtn('prop-remove', t('🧹 Remover', '🧹 Remove'), t('Remover objeto do tile', 'Remove object from tile'))}
            {toolBtn('token-place', t('👹 Criatura', '👹 Creature'), t('Colocar criatura/NPC do bestiário', 'Place creature/NPC from bestiary'))}
            {toolBtn('start', t('🚩 Entrada', '🚩 Entrance'), t('Marcar onde os heróis aparecem nesta cena', 'Mark where heroes appear in this scene'))}
          </div>
          <label className="row small">{t('Pincel', 'Brush')} <input type="range" min={1} max={5} value={renderer.brushSize} onChange={(e) => renderer.setTool(renderer.tool, { brush: +e.target.value })} /> {renderer.brushSize}</label>
          <div className="row gap sm-gap">
            <button className="btn sm" onClick={() => net.send('gmFog', { all: true, value: true })}>{t('Revelar tudo', 'Reveal all')}</button>
            <button className="btn sm" onClick={() => net.send('gmFog', { all: true, value: false })}>{t('Cobrir tudo', 'Cover all')}</button>
          </div>
          <h4>Tile</h4>
          <div className="tile-grid">
            {PAINTABLE_TILES.map((t) => (
              <button key={t} className={`tile-swatch${renderer.paintTile === t && renderer.tool === 'paint' ? ' on' : ''}`}
                title={`${n(TILE_NAMES[t])} · ${TILE_INFO[t].move ? '✓' : '✗'}${TILE_INFO[t].sight ? '' : ' ⛶'}`}
                onClick={() => renderer.setTool('paint', { tile: t })}>
                <span className="sw" style={{ background: TILE_SWATCH[t] ?? '#333' }} />
                <em>{n(TILE_NAMES[t])}</em>
              </button>
            ))}
          </div>
          <h4>{t('Objeto', 'Object')}</h4>
          <div className="prop-grid">
            {PROP_KINDS.map((k) => {
              const im = propImage(k);
              return (
                <button key={k} className={`prop${renderer.paintProp === k ? ' on' : ''}`} title={n(PROPS[k].name)} onClick={() => renderer.setTool('prop-place', { prop: k })}>
                  <img src={im.src} alt={n(PROPS[k].name)} />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'bestiario' && (
        <div className="gm-body">
          <p className="muted small">{t('Escolha a criatura, depois clique no mapa para colocá-la. ✖2 coloca duas.', 'Pick a creature, then click the map to place it.')}</p>
          <div className="bestiary">
            {MONSTERS.map((m) => (
              <div key={m.id} className={`beast${renderer.paintMonster === m.id && renderer.tool === 'token-place' ? ' on' : ''}`} onClick={() => renderer.setTool('token-place', { monster: m.id })}>
                <img src={monsterUri(m.id)} alt="" />
                <div>
                  <b>{n(m.name)}</b>
                  <span className="muted small">{t('ND', 'CR')} {m.cr} · {t('CA', 'AC')} {m.ac} · {m.hp} {t('PV', 'HP')}</span>
                </div>
                <div className="beast-acts">
                  <button className="mini" title={t('Colocar visível', 'Place visible')} onClick={(e) => { e.stopPropagation(); renderer.setTool('token-place', { monster: m.id }); }}>＋</button>
                </div>
              </div>
            ))}
          </div>
          <h4>{t('Tokens na cena', 'Tokens in scene')} ({v.tokens.length})</h4>
          <div className="tok-list">
            {v.tokens.map((t) => (
              <div key={t.id} className={`tok-row${selected === t.id ? ' on' : ''}`} onClick={() => setSelected(selected === t.id ? '' : t.id)}>
                <span className={`dot ${t.kind}`} />
                <b>{t.name}</b>
                <span className="muted small">{t.kind === 'pc' ? n(t.hpStatus ?? `${t.hp}/${t.maxHp}`) : `${t.hp}/${t.maxHp}`}</span>
                {t.hidden && <span className="muted small">👁</span>}
                {t.dead && <span className="muted small">☠</span>}
              </div>
            ))}
          </div>
          {selTok && (
            <div className="tok-edit">
              <h4>{selTok.name} {selTok.dead && '☠'}</h4>
              {selTok.monsterId && <img className="tok-img" src={monsterUri(selTok.sprite)} alt="" />}
              {selTok.monsterId && <p className="muted small">{n(MONSTER_BY_ID[selTok.monsterId]?.desc)}</p>}
              <div className="row gap">
                <label>{t('PV', 'HP')} <input type="number" value={selTok.hp} onChange={(e) => net.send('gmTokenUpdate', { id: selTok.id, patch: { hp: +e.target.value } })} /></label>
                <label>{t('Máx', 'Max')} <input type="number" value={selTok.maxHp} onChange={(e) => net.send('gmTokenUpdate', { id: selTok.id, patch: { maxHp: +e.target.value } })} /></label>
                <label>{t('CA', 'AC')} <input type="number" value={selTok.ac} onChange={(e) => net.send('gmTokenUpdate', { id: selTok.id, patch: { ac: +e.target.value } })} /></label>
              </div>
              <div className="row gap">
                <button className="mini" onClick={() => net.send('gmTokenUpdate', { id: selTok.id, patch: { hidden: !selTok.hidden } })}>{selTok.hidden ? t('👁 Revelar', '👁 Reveal') : t('👁 Esconder', '👁 Hide')}</button>
                <button className="mini" onClick={() => net.send('gmTokenUpdate', { id: selTok.id, patch: { dead: !selTok.dead, hp: selTok.dead ? 1 : 0 } })}>{selTok.dead ? t('Ressuscitar', 'Revive') : t('Matar', 'Kill')}</button>
                <button className="mini" onClick={() => net.send('gmBanner', { tokenId: selTok.id })}>{t('📣 Dramatizar', '📣 Dramatize')}</button>
                <button className="mini danger" onClick={() => { net.send('gmTokenRemove', { id: selTok.id }); setSelected(''); }}>{t('Remover', 'Remove')}</button>
              </div>
              {selTok.monsterId && MONSTER_BY_ID[selTok.monsterId]?.attacks.map((a, i) => (
                <div key={i} className="atk-row">
                  <span className="muted small">{n(a.name)} +{a.toHit} · {a.damage} {n(a.damageType)}</span>
                  <button className="btn sm" onClick={() => net.send('monsterRoll', { tokenId: selTok.id, attackIdx: i, part: 'ataque', targetTokenId: firstPc(v) })}>{t('Atacar', 'Attack')}</button>
                  <button className="btn sm ghost" onClick={() => net.send('monsterRoll', { tokenId: selTok.id, attackIdx: i, part: 'dano', targetTokenId: firstPc(v) })}>{t('Dano', 'Damage')}</button>
                </div>
              ))}
              {selTok.monsterId && <p className="muted xs">{t('Dica: o ataque acima mira o primeiro herói; para mirar outro, use "Atacar" e passe o alvo no painel de Combate.', 'Tip: the attack above targets the first hero.')}</p>}
            </div>
          )}
        </div>
      )}

      {tab === 'combate' && (
        <div className="gm-body">
          <div className="row gap">
            {!v.initiative.active
              ? <button className="btn danger" onClick={() => net.send('gmInitStart', {})}>{t('⚔ Iniciar Combate', '⚔ Start Combat')}</button>
              : <>
                <button className="btn primary" onClick={() => net.send('gmInitNext', { dir: 1 })}>{t('Próximo turno →', 'Next turn →')}</button>
                <button className="btn ghost sm" onClick={() => net.send('gmInitNext', { dir: -1 })}>←</button>
                <button className="btn ghost" onClick={() => net.send('gmInitEnd', {})}>{t('Encerrar', 'End')}</button>
              </>}
          </div>
          {v.initiative.active && (
            <div className="init-list">
              <div className="muted small">{t('Rodada', 'Round')} {v.initiative.round}</div>
              {v.initiative.entries.map((e, i) => (
                <div key={e.id} className={`init-row${i === v.initiative.turn ? ' on' : ''}`}>
                  <b>{e.init < -50 ? '—' : e.init}</b>
                  <span>{e.name}</span>
                  <button className="mini" onClick={() => { const ini = prompt(t('Iniciativa:', 'Initiative:'), String(e.init)); if (ini) net.send('gmInitSet', { id: e.id, init: +ini }); }}>✎</button>
                  <button className="mini" onClick={() => net.send('gmInitRemove', { id: e.id })}>✕</button>
                </div>
              ))}
            </div>
          )}
          <h4>{t('Pedir teste aos jogadores', 'Request check from players')}</h4>
          <select value={check.kind} onChange={(e) => setCheck({ ...check, kind: e.target.value })}>
            <option value="pericia">{t('Perícia', 'Skill')}</option>
            <option value="salvaguarda">{t('Salvaguarda', 'Saving Throw')}</option>
            <option value="atributo">{t('Atributo', 'Ability')}</option>
            <option value="iniciativa">{t('Iniciativa', 'Initiative')}</option>
          </select>
          {check.kind === 'pericia' && (
            <select value={check.key} onChange={(e) => setCheck({ ...check, key: e.target.value })}>
              {SKILL_IDS.map((k) => <option key={k} value={k}>{n(SKILLS[k].name)}</option>)}
            </select>
          )}
          {(check.kind === 'salvaguarda' || check.kind === 'atributo') && (
            <select value={check.key} onChange={(e) => setCheck({ ...check, key: e.target.value })}>
              {(Object.keys(ABILITY_NAMES) as Ability[]).map((k) => <option key={k} value={k}>{n(ABILITY_NAMES[k])}</option>)}
            </select>
          )}
          <div className="row small">
            <label>CD <input type="number" min={0} max={40} value={check.dc} onChange={(e) => setCheck({ ...check, dc: +e.target.value })} /></label>
            <select value={check.adv} onChange={(e) => setCheck({ ...check, adv: e.target.value as Adv })}>
              <option value="normal">{t('Normal', 'Normal')}</option><option value="vantagem">{t('Vantagem', 'Advantage')}</option><option value="desvantagem">{t('Desvantagem', 'Disadvantage')}</option>
            </select>
          </div>
          <input placeholder={t('Motivo (ex: A ponte range...)', 'Reason (e.g.: the bridge creaks...)')} value={check.label} onChange={(e) => setCheck({ ...check, label: e.target.value })} />
          <button className="btn primary" onClick={() => {
            net.send('gmCheck', { label: check.label || t('Teste!', 'Check!'), kind: check.kind as 'pericia', key: check.key, dc: check.dc || null, targets: ['todos'], adv: check.adv });
          }}>{t('Pedir a todos', 'Ask everyone')}</button>

          <h4>{t('Descanso do grupo', 'Party rest')}</h4>
          <div className="row gap">
            <button className="btn sm" onClick={() => net.send('gmRest', { type: 'curto' })}>{t('Descanso curto', 'Short rest')}</button>
            <button className="btn sm" onClick={() => net.send('gmRest', { type: 'longo' })}>{t('Descanso longo', 'Long rest')}</button>
          </div>
          <h4>{t('Conceder XP', 'Grant XP')}</h4>
          <div className="row small">
            <input type="number" value={xp} onChange={(e) => setXp(+e.target.value)} />
            <button className="btn sm gold" onClick={() => net.send('gmXp', { amount: xp, characterIds: Object.keys(v.characters) })}>{t('Dar a todos', 'Give to all')}</button>
          </div>
        </div>
      )}

      {tab === 'mesa' && (
        <div className="gm-body">
          <h4>{t('Narrar aos jogadores', 'Narrate to players')}</h4>
          <textarea rows={4} value={narr} onChange={(e) => setNarr(e.target.value)} placeholder={t('A porta range ao se abrir, revelando…', 'The door creaks open, revealing…')} />
          <button className="btn gold" disabled={!narr.trim()} onClick={() => { net.send('gmNarrate', { text: narr }); setNarr(''); }}>{t('📜 Narrar', '📜 Narrate')}</button>
          <h4>{t('Trilha sonora', 'Soundtrack')}</h4>
          <div className="chip-row wrap">
            {(Object.keys(TRACKS) as (keyof typeof TRACKS)[]).map((t) => (
              <button key={t} className={`chip wide${v.music === t ? ' sel' : ''}`} onClick={() => net.send('gmMusic', { track: t })}>{n(TRACKS[t])}</button>
            ))}
          </div>
          <h4>{t('Configurações', 'Settings')}</h4>
          <label className="check"><input type="checkbox" checked={v.settings.lockMovement} onChange={(e) => net.send('gmSettings', { lockMovement: e.target.checked })} /> {t('Travar movimento no turno (só move no próprio turno)', 'Lock movement to turns (move only on your turn)')}</label>
          <label className="check"><input type="checkbox" checked={v.settings.autoDamage} onChange={(e) => net.send('gmSettings', { autoDamage: e.target.checked })} /> {t('Aplicar dano automaticamente após acerto', 'Apply damage automatically after a hit')}</label>
          <label className="check"><input type="checkbox" checked={v.settings.showMonsterHp} onChange={(e) => net.send('gmSettings', { showMonsterHp: e.target.checked })} /> {t('Mostrar PV dos monstros aos jogadores', 'Show monster HP to players')}</label>
          <h4>{t('Jogadores', 'Players')}</h4>
          {v.players.map((p) => (
            <div key={p.userId} className="player-row">
              <span className="dot" style={{ background: p.color }} />
              <b>{p.username}</b> {p.isGm && <em className="gm-tag">{t('MESTRE', 'GM')}</em>} <span className={`muted small`}>{p.online ? '🟢' : '⚫'}</span>
              <span className="muted small">{p.characterId ? v.characters[p.characterId]?.name : t('sem herói', 'no hero')}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const firstPc = (v: TableView) => v.tokens.find((t) => t.kind === 'pc' && !t.dead)?.id;
