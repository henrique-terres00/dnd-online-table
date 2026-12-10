import { useState } from 'react';
import {
  ABILITIES, ABILITY_NAMES, ABILITY_SHORT, ALIGNMENTS, ARMORS, BACKGROUNDS, CANTRIPS, CANTRIP_NAMES, CLASSES, RACES, SKILLS,
  SPELLS, STARTING_GEAR, WEAPONS_CATALOG,
  abilityMod, armorClass, attacksOf, featuresOf, fmtMod, hpStatus, initiativeBonus, levelForXp,
  passivePerception, prof, saveBonus, skillBonus, slotsOf, speedOf, spellAttack, spellDC, XP_TABLE,
  type Ability, type Adv, type CharacterSheet, type SkillId,
} from '@dnd/shared';
import { armorUri, charPortraitUri, fileToPortrait, spellUri, weaponUri } from '../art';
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
  const [editing, setEditing] = useState(false);
  const [newCond, setNewCond] = useState('');
  const [pickSpells, setPickSpells] = useState(false);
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
        <img src={charPortraitUri(c)} alt="" />
        <div>
          <h3>{c.name}</h3>
          <div className="muted small">{n(race.name)} · {n(cls.name)} {c.level} · {n(BACKGROUNDS[c.background].name)}</div>
          <div className="muted small">{n(c.alignment)}</div>
          <div className="xp-bar"><div style={{ width: `${Math.min(100, (c.xp / Math.max(1, nextXp)) * 100)}%` }} /><span>{c.xp} / {nextXp} XP</span></div>
        </div>
        {props.editable && <button className={`btn ghost sm${editing ? ' gold' : ''}`} onClick={() => setEditing(!editing)} title={t('Edição manual', 'Manual edit')}>✏️ {t('Editar', 'Edit')}</button>}
        <button className="btn ghost sm x" onClick={props.onClose}>✕</button>
      </header>

      {editing && props.editable && (
        <div className="edit-panel">
          <div className="edit-row"><label>{t('Nome', 'Name')}</label><input value={c.name} maxLength={40} onChange={(e) => upd({ name: e.target.value })} /></div>
          <div className="edit-row"><label>{t('PV', 'HP')}</label>
            <input type="number" min={0} max={999} value={c.hp} onChange={(e) => upd({ hp: Math.max(0, Math.min(c.maxHp, Number(e.target.value) || 0)) })} />
            <span className="muted">/</span>
            <input type="number" min={1} max={999} value={c.maxHp} onChange={(e) => upd({ maxHp: Math.max(1, Math.min(999, Number(e.target.value) || 1)), hp: Math.min(c.hp, Math.max(1, Number(e.target.value) || 1)) })} />
          </div>
          <div className="edit-row"><label>{t('Bônus de CA', 'AC bonus')}</label><input type="number" min={-5} max={10} value={c.acBonus} onChange={(e) => upd({ acBonus: Math.max(-5, Math.min(10, Number(e.target.value) || 0)) })} /></div>
          <div className="edit-row"><label>XP</label><input type="number" min={0} value={c.xp} onChange={(e) => upd({ xp: Math.max(0, Number(e.target.value) || 0) })} /></div>
          <div className="edit-row"><label>{t('Tendência', 'Alignment')}</label>
            <select value={c.alignment} onChange={(e) => upd({ alignment: e.target.value })}>{ALIGNMENTS.map((a) => <option key={a} value={a}>{n(a)}</option>)}</select>
          </div>
          <div className="edit-row"><label>{t('Retrato', 'Portrait')}</label>
            <label className="chip wide up-label">{t('📷 Trocar imagem', '📷 Change image')}
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) fileToPortrait(f).then((u) => upd({ portrait: u })).catch(() => { }); }} />
            </label>
            {c.portrait && <button className="mini" onClick={() => upd({ portrait: '' })}>{t('Remover', 'Remove')}</button>}
          </div>
          <h4 className="edit-h">{t('Atributos base', 'Base abilities')}</h4>
          <div className="edit-ab">
            {ABILITIES.map((a) => (
              <label key={a}>{n(ABILITY_SHORT[a])}
                <input type="number" min={3} max={20} value={c.base[a]} onChange={(e) => upd({ base: { ...c.base, [a]: Math.max(3, Math.min(20, Number(e.target.value) || 3)) } })} />
              </label>
            ))}
          </div>
          <h4 className="edit-h">{t('Condições', 'Conditions')}</h4>
          <div className="edit-conds">
            {c.conditions.map((k) => <span key={k} className="cond">{n(k)} <button className="mini" onClick={() => upd({ conditions: c.conditions.filter((x) => x !== k) })}>✕</button></span>)}
            <input value={newCond} maxLength={30} placeholder={t('+ condição', '+ condition')}
              onChange={(e) => setNewCond(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && newCond.trim()) { upd({ conditions: [...new Set([...c.conditions, newCond.trim()])].slice(0, 12) }); setNewCond(''); } }} />
          </div>
        </div>
      )}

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
              <img className="spell-ico" src={a.spell ? spellUri(a.name) : weaponUri(WEAPONS_CATALOG.find((w) => w.name === a.name)?.id ?? '')} alt="" />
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
          {cls.spells && cls.spellcasting && (
            <>
              <h4>{t('Truques', 'Cantrips')} <span className="muted xs">{t('à vontade, sem espaço', 'at will, no slot')}</span></h4>
              {c.cantrips.map((cn) => {
                const def = CANTRIPS[cn];
                if (!def) return null;
                return (
                  <div key={cn} className="spell-row" title={n(def.desc)}>
                    <img className="spell-ico" src={spellUri(def.name)} alt="" />
                    <div className="spell-info">
                      <b>{n(def.name)}</b>
                      <em className="muted xs">{t('Truque', 'Cantrip')}</em>
                      <span className="muted small">
                        {def.damage ? `${def.damage} ${n(def.damageType ?? '')}${def.save ? ` (${n(ABILITY_SHORT[def.save])})` : ''}` : n(def.desc)}
                      </span>
                    </div>
                    <button className="btn sm" disabled={!props.editable}
                      onClick={() => props.onRoll({ characterId: c.id, roll: { kind: 'magia', spell: cn }, adv: props.adv })}>
                      {t('Conjurar', 'Cast')}
                    </button>
                  </div>
                );
              })}
              {c.cantrips.length === 0 && <p className="muted small">{t('Nenhum truque escolhido.', 'No cantrips chosen.')}</p>}
              <h4>{t('Magias', 'Spells')} <span className="muted xs">CD {spellDC(c)} · {fmtMod(spellAttack(c) ?? 0)} {t('acerto', 'to hit')}</span>
                {props.editable && <button className={`mini${pickSpells ? ' gold' : ''}`} onClick={() => setPickSpells(!pickSpells)}>{pickSpells ? t('✓ Pronto', '✓ Done') : t('⚙ Preparar', '⚙ Prepare')}</button>}
              </h4>
              {pickSpells && props.editable && (
                <div className="spell-pick">
                  {(cls.cantrips ?? 0) > 0 && (
                    <>
                      <em className="muted xs">{t('Truques', 'Cantrips')} ({c.cantrips.length}/{cls.cantrips})</em>
                      <div className="chip-row">
                        {CANTRIP_NAMES.map((cn) => (
                          <button key={cn} className={`chip wide${c.cantrips.includes(cn) ? ' sel' : ''}`} title={n(CANTRIPS[cn].desc)}
                            onClick={() => upd({ cantrips: c.cantrips.includes(cn) ? c.cantrips.filter((x) => x !== cn) : [...c.cantrips, cn].slice(0, cls.cantrips ?? 0) })}>
                            {n(cn)}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                  <em className="muted xs">{t('Magias conhecidas', 'Known spells')} ({c.spells.length})</em>
                  <div className="chip-row">
                    {(cls.spells ?? []).map((sn) => (
                      <button key={sn} className={`chip wide${c.spells.includes(sn) ? ' sel' : ''}`} title={n(SPELLS[sn]?.desc)}
                        onClick={() => upd({ spells: c.spells.includes(sn) ? c.spells.filter((x) => x !== sn) : [...c.spells, sn] })}>
                        {n(sn)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {c.spells.map((sp) => {
                const def = SPELLS[sp];
                if (!def) return <div key={sp} className="spell-row"><b>{n(sp)}</b></div>;
                const si = def.level - 1;
                const left = (slots[si] ?? 0) - (c.slotsUsed[si] ?? 0);
                return (
                  <div key={sp} className="spell-row" title={n(def.desc)}>
                    <img className="spell-ico" src={spellUri(def.name)} alt="" />
                    <div className="spell-info">
                      <b>{n(def.name)}</b>
                      <em className="muted xs">{t('Nv', 'Lv')} {def.level}</em>
                      <span className="muted small">
                        {def.damage ? `${def.damage} ${n(def.damageType ?? '')}${def.save ? ` (${n(ABILITY_SHORT[def.save])})` : ''}` : def.heal ? `${def.heal}+${abilityMod(c, cls.spellcasting!)} ${t('cura', 'healing')}` : n(def.desc)}
                      </span>
                    </div>
                    <button className="btn sm" disabled={!props.editable || left <= 0}
                      onClick={() => props.onRoll({ characterId: c.id, roll: { kind: 'magia', spell: sp }, adv: props.adv })}>
                      {t('Conjurar', 'Cast')} ({Math.max(0, left)})
                    </button>
                  </div>
                );
              })}
              {c.spells.length === 0 && <p className="muted small">{t('Nenhuma magia conhecida — use ⚙ Preparar.', 'No known spells — use ⚙ Prepare.')}</p>}
            </>
          )}
        </div>
      )}

      {tab === 'mochila' && (
        <div className="sheet-body">
          <div className="gold-row">💰 <input type="number" value={c.gold} disabled={!props.editable} onChange={(e) => upd({ gold: Math.max(0, Number(e.target.value) || 0) })} /> <span className="muted">{t('moedas de ouro', 'gold pieces')}</span></div>
          <h4>{t('Armadura', 'Armor')} <span className="muted xs">CA {armorClass(c)}</span></h4>
          <div className="edit-row">
            <img className="equip-ico" src={armorUri(c.armor || 'classe')} alt="" />
            <select value={c.armor} disabled={!props.editable} onChange={(e) => upd({ armor: e.target.value })}>
              <option value="">{n(cls.armor.name)} ({t('padrão', 'default')})</option>
              {ARMORS.map((a) => <option key={a.id} value={a.id}>{n(a.name)} ({a.base}{a.dexCap === null ? `+${t('DES', 'DEX')}` : a.dexCap > 0 ? `+DES máx ${a.dexCap}` : ''})</option>)}
            </select>
            <label className="check shield-check"><input type="checkbox" checked={c.shield} disabled={!props.editable} onChange={(e) => upd({ shield: e.target.checked })} /> <img className="w-ico" src={armorUri('escudo')} alt="" /> {t('Escudo', 'Shield')} (+2)</label>
          </div>
          <h4>{t('Armas', 'Weapons')}</h4>
          {c.customAttacks.map((a, i) => (
            <div key={a.id} className="inv-row">
              <img className="w-ico" src={weaponUri(WEAPONS_CATALOG.find((w) => w.name === a.name)?.id ?? '')} alt="" />
              <span>{n(a.name)} — {a.dice} {n(a.damageType)}{a.range > 1 ? ` · ${a.range * 1.5}m` : ''}</span>
              {props.editable && <button className="mini" onClick={() => upd({ customAttacks: c.customAttacks.filter((_, j) => j !== i) })}>✕</button>}
            </div>
          ))}
          {props.editable && (
            <select className="equip-add" value="" onChange={(e) => {
              const w = WEAPONS_CATALOG.find((x) => x.id === e.target.value);
              if (!w) return;
              upd({ customAttacks: [...c.customAttacks, { id: `ca${Date.now()}`, name: w.name, ability: w.ability, dice: w.dice, bonus: 0, range: w.range, damageType: w.damageType }].slice(0, 10) });
            }}>
              <option value="">{t('+ Equipar arma…', '+ Equip weapon…')}</option>
              {WEAPONS_CATALOG.filter((w) => !c.customAttacks.some((a) => a.name === w.name)).map((w) => (
                <option key={w.id} value={w.id}>{n(w.name)} — {w.dice} {n(w.damageType)}</option>
              ))}
            </select>
          )}
          <h4>{t('Equipamento inicial', 'Starting gear')}</h4>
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
