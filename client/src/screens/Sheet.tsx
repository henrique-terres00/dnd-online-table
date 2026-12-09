import { useState } from 'react';
import {
  ABILITIES, ABILITY_NAMES, ABILITY_SHORT, BACKGROUNDS, CLASSES, RACES, SKILLS, STARTING_GEAR,
  abilityMod, armorClass, attacksOf, featuresOf, fmtMod, hpStatus, initiativeBonus, levelForXp,
  passivePerception, prof, saveBonus, skillBonus, slotsOf, speedOf, XP_TABLE,
  type Ability, type Adv, type CharacterSheet, type SkillId,
} from '@dnd/shared';
import { portraitUri } from '../art';
import { useT } from '../i18n';

export type RollReq = { characterId: string; roll: Record<string, unknown>; adv?: Adv; targetTokenId?: string; checkId?: string };

export default function Sheet(props: {
  c: CharacterSheet;
  editable: boolean;
  adv: Adv;
  onRoll: (r: RollReq) => void;
  onUpdate?: (c: CharacterSheet) => void;
  onClose: () => void;
}) {
  const { t, n } = useT();
  const { c } = props;
  const [tab, setTab] = useState<'ficha' | 'ataques' | 'mochila' | 'notas'>('ficha');
  const cls = CLASSES[c.cls];
  const race = RACES[c.race];
  const profs = featuresOf(c);
  const slots = slotsOf(c);
  const nextXp = XP_TABLE[Math.min(c.level, XP_TABLE.length - 1)];
  const atk = attacksOf(c);
  const dead = c.conditions.includes('Morto') || c.conditions.includes('Dead');
  const down = c.hp === 0 && !dead;

  const upd = (patch: Partial<CharacterSheet>) => props.onUpdate?.({ ...c, ...patch });
  const roll = (r: Record<string, unknown>) => props.onRoll({ characterId: c.id, roll: r, adv: props.adv });

  const setInv = (i: number, k: 'name' | 'qty' | 'notes', v: string) => {
    const inv = c.inventory.map((it, j) => (j === i ? { ...it, [k]: k === 'qty' ? Math.max(0, Math.min(9999, Number(v) || 0)) : v } : it));
    upd({ inventory: inv });
  };

  return (
    <div className="sheet">
      <header className="sheet-head">
        <img src={portraitUri(c.race, c.cls, c.appearance)} alt="" />
        <div>
          <h3>{c.name}</h3>
          <div className="muted small">{n(race.name)} · {n(cls.name)} {c.level} · {n(BACKGROUNDS[c.background].name)}</div>
          <div className="muted small">{n(c.alignment)}</div>
          <div className="xp-bar"><div style={{ width: `${Math.min(100, (c.xp / Math.max(1, nextXp)) * 100)}%` }} /><span>{c.xp} / {nextXp} XP</span></div>
        </div>
        <button className="btn ghost sm x" onClick={props.onClose}>✕</button>
      </header>

      <div className="sheet-stats">
        <div className="stat hp">
          <label>{t('PV', 'HP')}</label>
          <div className="hp-row">
            {props.editable && <button className="mini" onClick={() => upd({ hp: Math.max(0, c.hp - 1) })}>−</button>}
            <b className={c.hp === 0 ? 'down' : c.hp <= c.maxHp / 3 ? 'low' : ''}>{c.hp}</b>
            <span className="muted">/ {c.maxHp}</span>
            {props.editable && <button className="mini" onClick={() => upd({ hp: Math.min(c.maxHp, c.hp + 1) })}>+</button>}
          </div>
          {c.tempHp > 0 && <div className="temp">+{c.tempHp} {t('temp', 'temp')}</div>}
          <div className="muted xs">{n(hpStatus(c.hp, c.maxHp))}</div>
        </div>
        <div className="stat"><label>{t('CA', 'AC')}</label><b>{armorClass(c)}</b></div>
        <button className="stat click" onClick={() => roll({ kind: 'iniciativa' })} title={t('Rolar iniciativa', 'Roll initiative')}><label>{t('Iniciativa', 'Initiative')}</label><b>{fmtMod(initiativeBonus(c))}</b></button>
        <div className="stat"><label>{t('Desl.', 'Spd.')}</label><b>{speedOf(c)}m</b></div>
        <div className="stat"><label>{t('Prof.', 'Prof.')}</label><b>+{prof(c)}</b></div>
        <div className="stat"><label>{t('Percepção passiva', 'Passive Perception')}</label><b>{passivePerception(c)}</b></div>
      </div>

      {down && !dead && (
        <div className="death-box">
          <b>{t('Salvaguardas contra a Morte', 'Death Saving Throws')}</b>
          <div className="ds-row">
            <span className="ok">✓ {c.deathSaves.s}/3</span>
            <button className="btn danger sm" onClick={() => roll({ kind: 'morte' })}>{t('Rolar!', 'Roll!')}</button>
            <span className="bad">✗ {c.deathSaves.f}/3</span>
          </div>
        </div>
      )}
      {dead && <div className="death-box dead">☠ {c.name} {t('morreu. Que sua lenda seja cantada.', 'has died. May their legend be sung.')}</div>}
      {c.conditions.length > 0 && !dead && <div className="conds">{c.conditions.map((k) => <span key={k} className="cond">{n(k)}</span>)}</div>}

      <nav className="sheet-tabs">
        {(['ficha', 'ataques', 'mochila', 'notas'] as const).map((k) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{({ ficha: t('Ficha', 'Stats'), ataques: t('Ações', 'Actions'), mochila: t('Mochila', 'Pack'), notas: t('Notas', 'Notes') })[k]}</button>
        ))}
      </nav>

      {tab === 'ficha' && (
        <div className="sheet-body">
          <h4>{t('Atributos', 'Abilities')} <span className="muted xs">{t('(clique para testar)', '(click to roll)')}</span></h4>
          <div className="ab-grid">
            {ABILITIES.map((a) => (
              <button key={a} className="ab-card" onClick={() => roll({ kind: 'atributo', ability: a })}>
                <em>{n(ABILITY_SHORT[a])}</em>
                <b>{abilityMod(c, a) >= 0 ? '+' : ''}{abilityMod(c, a)}</b>
                <span>{['for', 'des', 'con', 'int', 'sab', 'car'].includes(a) ? (c.base[a] + (race.bonus[a] ?? 0) + (c.asi[a] ?? 0)) : c.base[a]}</span>
              </button>
            ))}
          </div>
          <h4>{t('Salvaguardas', 'Saving Throws')}</h4>
          <div className="sv-grid">
            {ABILITIES.map((a) => (
              <button key={a} className={`sv${cls.saves.includes(a) ? ' prof' : ''}`} onClick={() => roll({ kind: 'salvaguarda', ability: a })}>
                {cls.saves.includes(a) ? '●' : '○'} {n(ABILITY_NAMES[a])} <b>{fmtMod(saveBonus(c, a))}</b>
              </button>
            ))}
          </div>
          <h4>{t('Perícias', 'Skills')}</h4>
          <div className="sk-list">
            {Object.entries(SKILLS).map(([id, sk]) => {
              const sid = id as SkillId;
              const p = skillBonus(c, sid);
              const profd = p - abilityMod(c, sk.ability) > 0;
              return (
                <button key={id} className={`sk${profd ? ' prof' : ''}`} onClick={() => roll({ kind: 'pericia', skill: sid })}>
                  {profd ? (c.expertise.includes(sid) ? '★' : '●') : '○'} {n(sk.name)} <em>{n(ABILITY_SHORT[sk.ability])}</em> <b>{fmtMod(p)}</b>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'ataques' && (
        <div className="sheet-body">
          <h4>{t('Ataques', 'Attacks')}</h4>
          {atk.map((a) => (
            <div key={a.id} className="atk-row">
              <div className="atk-info">
                <b>{n(a.name)}</b>
                <span className="muted small">{fmtMod(a.toHit)} {t('acerto', 'to hit')} · {a.damage} {n(a.damageType)}{a.range > 1 ? ` · ${a.range * 1.5}m` : ''}</span>
              </div>
              <button className="btn sm" onClick={() => roll({ kind: 'ataque', attackId: a.id })}>{t('Ataque', 'Attack')}</button>
              <button className="btn sm ghost" onClick={() => roll({ kind: 'dano', attackId: a.id })}>{t('Dano', 'Damage')}</button>
              <button className="btn sm ghost" onClick={() => roll({ kind: 'dano', attackId: a.id, crit: true })}>{t('Dano Crít', 'Crit Dmg')}</button>
            </div>
          ))}
          {profs.length > 0 && <h4>{t('Características', 'Features')}</h4>}
          {profs.map((f) => {
            const used = c.featureUses[f.name] ?? 0;
            const left = f.uses ? f.uses - used : null;
            return (
              <div key={f.name} className="feat-row" title={n(f.desc)}>
                <b>{n(f.name)}</b>
                {left !== null && <span className="muted small">{left}× {t('rest.', 'left')}</span>}
                {f.uses && props.editable && left! > 0 && <button className="mini" onClick={() => upd({ featureUses: { ...c.featureUses, [f.name]: used + 1 } })}>{t('usar', 'use')}</button>}
              </div>
            );
          })}
          {slots.length > 0 && (
            <>
              <h4>{t('Espaços de Magia', 'Spell Slots')}</h4>
              <div className="slots">
                {slots.map((num, i) => {
                  const used = c.slotsUsed[i] ?? 0;
                  return (
                    <div key={i} className="slot-row">
                      <span className="muted">{t('Nível', 'Level')} {i + 1}</span>
                      {Array.from({ length: num }, (_, k) => (
                        <button key={k} className={`pip${k < num - used ? ' full' : ''}`} disabled={!props.editable}
                          onClick={() => {
                            const su = [...c.slotsUsed];
                            su[i] = k < num - used ? used + 1 : used - 1;
                            upd({ slotsUsed: su });
                          }} />
                      ))}
                    </div>
                  );
                })}
              </div>
            </>
          )}
          {cls.spells && (
            <>
              <h4>{t('Magias conhecidas', 'Known spells')}</h4>
              <ul className="spell-list">{cls.spells.map((sp) => <li key={sp}>{n(sp)}</li>)}</ul>
            </>
          )}
        </div>
      )}

      {tab === 'mochila' && (
        <div className="sheet-body">
          <div className="gold-row">💰 <input type="number" value={c.gold} disabled={!props.editable} onChange={(e) => upd({ gold: Math.max(0, Number(e.target.value) || 0) })} /> <span className="muted">{t('moedas de ouro', 'gold pieces')}</span></div>
          <h4>{t('Equipamento', 'Equipment')}</h4>
          <ul className="gear-list sm">{STARTING_GEAR[c.cls].map((g) => <li key={g}>{n(g)}</li>)}</ul>
          <h4>{t('Mochila', 'Pack')} {props.editable && <button className="mini" onClick={() => upd({ inventory: [...c.inventory, { id: `it${Date.now()}`, name: t('Novo item', 'New item'), qty: 1, notes: '' }] })}>+</button>}</h4>
          {c.inventory.map((it, i) => (
            <div key={it.id} className="inv-row">
              {props.editable ? (
                <>
                  <input value={it.name} onChange={(e) => setInv(i, 'name', e.target.value)} />
                  <input className="qty" type="number" value={it.qty} onChange={(e) => setInv(i, 'qty', e.target.value)} />
                  <button className="mini" onClick={() => upd({ inventory: c.inventory.filter((_, j) => j !== i) })}>✕</button>
                </>
              ) : <span>{it.name} ×{it.qty}</span>}
            </div>
          ))}
          {c.inventory.length === 0 && <p className="muted small">{t('Vazia.', 'Empty.')}</p>}
        </div>
      )}

      {tab === 'notas' && (
        <div className="sheet-body">
          <h4>{t('História', 'Story')}</h4>
          <textarea rows={4} value={c.backstory} disabled={!props.editable} onChange={(e) => upd({ backstory: e.target.value })} />
          <h4>{t('Anotações do jogador', 'Player notes')}</h4>
          <textarea rows={8} value={c.notes} disabled={!props.editable} onChange={(e) => upd({ notes: e.target.value })} placeholder={t('Pistas, nomes de NPCs, promessas…', 'Clues, NPC names, promises…')} />
        </div>
      )}
    </div>
  );
}
