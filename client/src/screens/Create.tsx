import { useEffect, useMemo, useState } from 'react';
import {
  ABILITIES, ABILITY_NAMES, ABILITY_SHORT, ALIGNMENTS, BACKGROUNDS, BACKGROUND_IDS, CLASSES, CLASS_IDS,
  ARMORS, CANTRIPS, CANTRIP_NAMES, HAIR_STYLES, MARKS, RACES, RACE_IDS, SKILLS, SPELLS, STANDARD_ARRAY, STARTING_GEAR,
  WEAPONS_CATALOG, attacksOf, armorClass, computeMaxHp,
  emptyAbilities, mod, newCharacterDefaults, prof, rollDice, score, skillBonus, spellSlotsFor,
  type Ability, type CharacterSheet, type ClassId, type RaceId, type SkillId,
} from '@dnd/shared';
import { api } from '../api';
import { armorUri, charPortraitUri, fileToPortrait, spellUri, titleArt, weaponUri } from '../art';
import { audio } from '../audio';
import { useT } from '../i18n';
import type { Screen } from '../App';

const HAIR_PT: Record<string, string> = { curto: 'Curto', longo: 'Longo', rabo: 'Rabo de cavalo', 'tranças': 'Tranças', moicano: 'Moicano', careca: 'Careca' };
const MARK_PT: Record<string, string> = { nenhuma: 'Nenhuma', cicatriz: 'Cicatriz', pintura: 'Pintura de guerra', tatuagem: 'Tatuagem' };
const EYE_COLORS = ['#3a6ea5', '#4a7a3a', '#7a4a2a', '#3a3a3a', '#8a2f3a', '#5a4a8a', '#c8a03a'];
const HAIR_COLORS = ['#1a1410', '#3b2a1a', '#6a4a2a', '#8a5a2a', '#a8382a', '#c8b090', '#d8d8d8', '#5a4a8a', '#4a6a8a', '#2a5a3a'];

export default function Create({ editId, go }: { editId?: string; go: (s: Screen) => void }) {
  const { t, n } = useT();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<CharacterSheet>(() => ({ id: '', ownerId: '', ...newCharacterDefaults('guerreiro', 'humano') }));
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  // atributos
  const [pool, setPool] = useState<number[] | null>(null);
  const [usedIdx, setUsedIdx] = useState<number[]>([]);
  const [selChip, setSelChip] = useState<number | null>(null);

  useEffect(() => {
    if (!editId) return;
    void (async () => {
      const { characters } = await api.characters();
      const c = characters.find((x) => x.id === editId);
      if (c) { setDraft(c); setPool(null); }
    })();
  }, [editId]);

  const race = RACES[draft.race];
  const cls = CLASSES[draft.cls];
  const STEP_IDS = useMemo(() => {
    const s = ['conceito', 'atributos', 'pericias'];
    if (cls.spellcasting) s.push('magias');
    s.push('equip', 'aparencia', 'revisao');
    return s;
  }, [cls]);
  const STEPS = useMemo(() => STEP_IDS.map((id) => ({
    conceito: t('Conceito', 'Concept'), atributos: t('Atributos', 'Abilities'), pericias: t('Perícias', 'Skills'),
    magias: t('Magias', 'Spells'), equip: t('Equipamento', 'Equipment'), aparencia: t('Aparência', 'Appearance'), revisao: t('Revisão', 'Review'),
  }[id] ?? id)), [STEP_IDS, t]);
  const curStep = STEP_IDS[Math.min(step, STEP_IDS.length - 1)];
  const finalScore = (a: Ability) => score(draft, a);
  const skillsAuto = useMemo(() => new Set<SkillId>([...BACKGROUNDS[draft.background].skills, ...(race.skills ?? [])]), [draft.background, race]);

  const set = <K extends keyof CharacterSheet>(k: K, v: CharacterSheet[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const onPortraitFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    fileToPortrait(f).then((uri) => set('portrait', uri)).catch((err) => {
      setErr(err.message === 'too-large' ? t('Imagem grande demais (máx 6 MB).', 'Image too large (max 6 MB).') : t('Envie um arquivo de imagem (PNG, JPG ou WebP).', 'Please upload an image file (PNG, JPG or WebP).'));
    });
  };

  const rollPool = () => {
    const vals: number[] = [];
    for (let i = 0; i < 6; i++) vals.push(rollDice('4d6kh3')!.total);
    setPool(vals);
    setUsedIdx([]);
    audio.play('dice');
  };

  const assign = (a: Ability) => {
    if (pool === null) return;
    const cur = draft.base[a];
    // se já tem valor "de pool", devolve o índice
    const baseVals = ABILITIES.map((ab) => draft.base[ab]);
    const usedFromBase = new Map<number, number>();
    // marca quantos chips já estão usados por valores iguais
    for (const v of baseVals) {
      const i = pool.findIndex((p, j) => p === v && !usedFromBase.has(j) && usedIdx.includes(j));
      if (i >= 0) usedFromBase.set(i, v);
    }
    if (selChip === null) {
      // remover atribuição desta habilidade
      const i = pool.findIndex((p, j) => p === cur && usedIdx.includes(j) && !usedFromBase.has(j));
      if (i >= 0) {
        setUsedIdx(usedIdx.filter((j) => j !== i));
        set('base', { ...draft.base, [a]: 10 });
      }
      return;
    }
    const prevI = pool.findIndex((p, j) => p === cur && usedIdx.includes(j));
    const newUsed = usedIdx.filter((j) => j !== prevI).concat(selChip);
    setUsedIdx(newUsed);
    set('base', { ...draft.base, [a]: pool[selChip] });
    setSelChip(null);
  };

  const autoAssign = () => {
    const vals = [...(pool ?? STANDARD_ARRAY)].sort((a, b) => b - a);
    const sug = cls.suggested;
    const order = (Object.keys(sug) as Ability[]).sort((a, b) => sug[b] - sug[a]);
    const base = emptyAbilities(10);
    order.forEach((a, i) => { base[a] = vals[i] ?? 8; });
    set('base', base);
    setPool(vals);
    setUsedIdx(vals.map((_, i) => i));
  };

  const allAssigned = () => {
    if (!pool) return true;
    const vals = ABILITIES.map((a) => draft.base[a]);
    const poolCopy = [...pool];
    for (const v of vals) {
      const i = poolCopy.indexOf(v);
      if (i >= 0) poolCopy.splice(i, 1);
    }
    return poolCopy.length === 0;
  };

  const toggleSkill = (sk: SkillId) => {
    const has = draft.skills.includes(sk);
    const max = cls.skillCount;
    if (!has && draft.skills.filter((s) => cls.skillChoices.includes(s)).length >= max) return;
    set('skills', has ? draft.skills.filter((s) => s !== sk) : [...draft.skills, sk]);
  };

  const expertiseMax = draft.cls === 'ladino' ? 2 : 0;
  const toggleExpertise = (sk: SkillId) => {
    const has = draft.expertise.includes(sk);
    if (!has && draft.expertise.length >= expertiseMax) return;
    set('expertise', has ? draft.expertise.filter((s) => s !== sk) : [...draft.expertise, sk]);
  };

  const canNext = () => {
    if (curStep === 'conceito') return draft.name.trim().length >= 2;
    if (curStep === 'atributos') return !pool || allAssigned();
    if (curStep === 'pericias') return draft.skills.filter((s) => cls.skillChoices.includes(s)).length === cls.skillCount;
    if (curStep === 'magias') return draft.cantrips.length === (cls.cantrips ?? 0) && draft.spells.length > 0;
    return true;
  };

  const save = async () => {
    setBusy(true); setErr('');
    try {
      const c = { ...draft };
      if (c.maxHp <= 0 || !editId) c.maxHp = computeMaxHp({ cls: c.cls, race: c.race, level: c.level, conMod: mod(finalScore('con')) });
      if (!editId) c.hp = c.maxHp;
      if (editId) await api.updateCharacter(editId, c);
      else await api.createCharacter(c);
      audio.play('nivel');
      go({ name: 'home' });
    } catch (e) { setErr(e instanceof Error ? e.message : t('Erro', 'Error')); setBusy(false); }
  };

  const randName = () => set('name', race.names[Math.floor(Math.random() * race.names.length)]);

  return (
    <div className="screen create-screen" style={{ backgroundImage: `url("${titleArt()}")` }}>
      <div className="home-veil" />
      <div className="create-wrap">
        <header className="create-head">
          <button className="btn ghost sm" onClick={() => go({ name: 'home' })}>← {t('Voltar', 'Back')}</button>
          <h2>{editId ? t('Editar Herói', 'Edit Hero') : t('Forjar um Herói', 'Forge a Hero')}</h2>
          <div className="steps">{STEPS.map((s, i) => <span key={i} className={`step${i === step ? ' on' : i < step ? ' done' : ''}`}>{s}</span>)}</div>
        </header>

        <div className="create-body">
          <aside className="create-preview">
            <div className="preview-portrait-wrap">
              <label className="preview-portrait-label" title={t('Enviar retrato próprio (PNG, JPG ou WebP)', 'Upload custom portrait (PNG, JPG or WebP)')}>
                <img className="preview-portrait" src={charPortraitUri(draft)} alt="portrait" />
                <span className="pp-cam">📷</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={onPortraitFile} />
              </label>
              {draft.portrait && <button className="pp-remove" title={t('Remover imagem', 'Remove image')} onClick={() => set('portrait', '')}>✕</button>}
            </div>
            <div className="pv-name">{draft.name || t('Sem nome', 'Unnamed')}</div>
            <div className="pv-sub">{n(race.name)} · {n(cls.name)}</div>
            <div className="pv-stats">
              <div><b>CA</b> {armorClass(draft)}</div>
              <div><b>PV</b> {computeMaxHp({ cls: draft.cls, race: draft.race, level: draft.level, conMod: mod(finalScore('con')) })}</div>
              <div><b>{t('Desl.', 'Spd.')}</b> {race.speed}m</div>
              <div><b>{t('Prof.', 'Prof.')}</b> +{prof(draft)}</div>
            </div>
            <div className="pv-abilities">
              {ABILITIES.map((a) => (
                <div key={a} className="pv-ab"><span>{n(ABILITY_SHORT[a])}</span><b>{finalScore(a)}</b><em>{mod(finalScore(a)) >= 0 ? '+' : ''}{mod(finalScore(a))}</em></div>
              ))}
            </div>
          </aside>

          <main className="create-main">
            {curStep === 'conceito' && (
              <div className="step-pane">
                <div className="field-row">
                  <label>{t('Nome do herói', 'Hero name')}</label>
                  <div className="row">
                    <input value={draft.name} onChange={(e) => set('name', e.target.value)} maxLength={40} placeholder={t('Nome...', 'Name...')} autoFocus />
                    <button className="btn ghost sm" onClick={randName}>🎲</button>
                  </div>
                </div>
                <h3>{t('Raça', 'Race')}</h3>
                <div className="card-grid">
                  {RACE_IDS.map((id) => {
                    const r = RACES[id];
                    return (
                      <button key={id} className={`pick-card${draft.race === id ? ' on' : ''}`} onClick={() => {
                        setDraft((d) => ({ ...d, race: id, appearance: { ...d.appearance, skin: r.skinTones.includes(d.appearance.skin) ? d.appearance.skin : r.skinTones[0] } }));
                      }}>
                        <b>{n(r.name)}</b>
                        <span className="pc-bonus">{Object.entries(r.bonus).map(([k, v]) => `+${v} ${n(ABILITY_SHORT[k as Ability])}`).join(' ')}</span>
                        <span className="pc-desc">{n(r.desc)}</span>
                        <ul>{r.traits.map((tr) => <li key={tr}>{n(tr)}</li>)}</ul>
                      </button>
                    );
                  })}
                </div>
                <h3>{t('Classe', 'Class')}</h3>
                <div className="card-grid">
                  {CLASS_IDS.map((id) => {
                    const c = CLASSES[id];
                    return (
                      <button key={id} className={`pick-card${draft.cls === id ? ' on' : ''}`} onClick={() => setDraft((d) => ({ ...d, cls: id, skills: d.skills.filter((s) => c.skillChoices.includes(s) || BACKGROUNDS[d.background].skills.includes(s) || RACES[d.race].skills?.includes(s)), spells: c.spells ?? [], cantrips: [] }))}>
                        <b style={{ color: c.color }}>{n(c.name)}</b>
                        <span className="pc-bonus">d{c.hitDie} {t('de vida', 'hit die')}{c.spellcasting ? ` · ${t('conjurador', 'spellcaster')} (${n(ABILITY_SHORT[c.spellcasting])})` : ''}</span>
                        <span className="pc-desc">{n(c.desc)}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="two-col">
                  <div>
                    <h3>{t('Antecedente', 'Background')}</h3>
                    <div className="card-grid cols2">
                      {BACKGROUND_IDS.map((id) => (
                        <button key={id} className={`pick-card slim${draft.background === id ? ' on' : ''}`} onClick={() => set('background', id)}>
                          <b>{n(BACKGROUNDS[id].name)}</b>
                          <span className="pc-desc">{n(BACKGROUNDS[id].desc)}</span>
                          <span className="pc-bonus">{BACKGROUNDS[id].skills.map((s) => n(SKILLS[s].name)).join(', ')}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h3>{t('Tendência', 'Alignment')}</h3>
                    <div className="align-grid">
                      {ALIGNMENTS.map((a) => <button key={a} className={`align${draft.alignment === a ? ' on' : ''}`} onClick={() => set('alignment', a)}>{n(a).replace(' and ', '\n').replace(' e ', '\n')}</button>)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {curStep === 'atributos' && (
              <div className="step-pane">
                <div className="row gap">
                  <button className="btn gold" onClick={rollPool}>{t('🎲 Rolar 4d6 (descarta o menor)', '🎲 Roll 4d6 (drop lowest)')}</button>
                  <button className="btn ghost" onClick={() => { setPool([...STANDARD_ARRAY]); setUsedIdx([]); }}>{t('Matriz padrão (15,14,13,12,10,8)', 'Standard array (15,14,13,12,10,8)')}</button>
                  <button className="btn ghost" onClick={autoAssign}>{t('Sugerir para', 'Suggest for')} {n(cls.name)}</button>
                </div>
                {pool && (
                  <>
                    <div className="chip-row">
                      {pool.map((v, i) => (
                        <button key={i} className={`chip${selChip === i ? ' sel' : ''}${usedIdx.includes(i) ? ' used' : ''}`}
                          onClick={() => { if (!usedIdx.includes(i)) setSelChip(selChip === i ? null : i); }}>
                          {v}
                        </button>
                      ))}
                    </div>
                    <p className="muted small">{t('Clique em um valor, depois em um atributo para atribuí-lo.', 'Click a value, then an ability to assign it.')}</p>
                  </>
                )}
                <div className="ab-rows">
                  {ABILITIES.map((a) => (
                    <div key={a} className="ab-row" onClick={() => assign(a)}>
                      <b>{n(ABILITY_NAMES[a])}</b>
                      <span className="ab-base">{draft.base[a]}</span>
                      {race.bonus[a] ? <span className="ab-bonus">+{race.bonus[a]} {t('racial', 'racial')}</span> : <span className="ab-bonus dim">—</span>}
                      <span className="ab-final">{finalScore(a)}</span>
                      <span className={`ab-mod${mod(finalScore(a)) > 0 ? ' good' : mod(finalScore(a)) < 0 ? ' bad' : ''}`}>{fmt(mod(finalScore(a)))}</span>
                    </div>
                  ))}
                </div>
                {pool && !allAssigned() && <p className="form-err">{t('Atribua todos os valores antes de continuar.', 'Assign all values before continuing.')}</p>}
              </div>
            )}

            {curStep === 'pericias' && (
              <div className="step-pane">
                <p className="muted">{t('Escolha', 'Choose')} <b>{cls.skillCount}</b> {t('perícias de classe. Perícias do antecedente e da raça entram automaticamente.', 'class skills. Background and race skills are added automatically.')}</p>
                <div className="skill-grid">
                  {Object.entries(SKILLS).map(([id, sk]) => {
                    const sid = id as SkillId;
                    const auto = skillsAuto.has(sid);
                    const fromCls = cls.skillChoices.includes(sid);
                    const sel = draft.skills.includes(sid) || auto;
                    const exp = draft.expertise.includes(sid);
                    return (
                      <button key={id} className={`skill${sel ? ' on' : ''}${auto ? ' auto' : ''}${!fromCls && !auto ? ' locked' : ''}`}
                        disabled={!fromCls && !auto}
                        onClick={() => { if (fromCls && !auto) toggleSkill(sid); }}
                        onContextMenu={(e) => { e.preventDefault(); if (expertiseMax && sel) toggleExpertise(sid); }}
                        title={exp ? t('Especialização (2× proficiência)', 'Expertise (2× proficiency)') : ''}>
                        <span>{n(sk.name)}</span>
                        <em>{n(ABILITY_SHORT[sk.ability])}</em>
                        {exp && <i className="exp">★</i>}
                        <b>{fmt(skillBonus(draft, sid))}</b>
                      </button>
                    );
                  })}
                </div>
                {expertiseMax > 0 && <p className="muted small">{t(`Ladino: clique com o botão direito em ${expertiseMax} perícias para especialização (★ dobra a proficiência).`, `Rogue: right-click ${expertiseMax} skills for expertise (★ doubles proficiency).`)}</p>}
                <p className="muted small">{t('Escolhidas', 'Chosen')}: {draft.skills.filter((s) => cls.skillChoices.includes(s)).length}/{cls.skillCount}</p>
              </div>
            )}

            {curStep === 'magias' && (
              <div className="step-pane">
                {(cls.cantrips ?? 0) > 0 && (
                  <>
                    <h3>{t('Truques', 'Cantrips')} <span className="muted small">({draft.cantrips.length}/{cls.cantrips})</span></h3>
                    <p className="muted small">{t('Truques são magias simples conjuradas à vontade, sem gastar espaços.', 'Cantrips are simple spells cast at will, no slots spent.')}</p>
                    <div className="card-grid cols2">
                      {CANTRIP_NAMES.map((cn) => {
                        const ct = CANTRIPS[cn];
                        const has = draft.cantrips.includes(cn);
                        return (
                          <button key={cn} className={`pick-card slim${has ? ' on' : ''}`}
                            onClick={() => set('cantrips', has ? draft.cantrips.filter((x) => x !== cn) : [...draft.cantrips, cn].slice(0, cls.cantrips ?? 0))}>
                            <img className="card-ico" src={spellUri(cn)} alt="" />
                            <b>{n(cn)}</b>
                            <span className="pc-desc">{n(ct.desc)}{ct.damage ? ` — ${ct.damage} ${n(ct.damageType ?? '')}` : ''}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
                <h3>{t('Magias conhecidas', 'Known spells')} <span className="muted small">({draft.spells.length})</span></h3>
                <p className="muted small">{t('Conjurar gasta um espaço de magia do nível da magia. Você pode mudar depois na ficha.', 'Casting spends a slot of the spell level. You can change this later on the sheet.')}</p>
                <div className="card-grid cols2">
                  {(cls.spells ?? []).map((sn) => {
                    const def = SPELLS[sn];
                    const has = draft.spells.includes(sn);
                    if (!def) return null;
                    const si = def.level - 1;
                    const avail = (spellSlotsFor(draft.cls, draft.level)[si] ?? 0) > 0;
                    return (
                      <button key={sn} className={`pick-card slim${has ? ' on' : ''}${!avail ? ' dim' : ''}`}
                        title={avail ? '' : t('Sem espaço neste nível ainda', 'No slot at this level yet')}
                        onClick={() => set('spells', has ? draft.spells.filter((x) => x !== sn) : [...draft.spells, sn])}>
                        <img className="card-ico" src={spellUri(sn)} alt="" />
                        <b>{n(def.name)}</b>
                        <span className="pc-bonus">{t('Nv', 'Lv')} {def.level}{!avail ? ` · ${t('bloqueada', 'locked')}` : ''}</span>
                        <span className="pc-desc">{n(def.desc)}</span>
                      </button>
                    );
                  })}
                </div>
                {draft.spells.length === 0 && <p className="form-err">{t('Escolha ao menos uma magia.', 'Pick at least one spell.')}</p>}
              </div>
            )}

            {curStep === 'equip' && (
              <div className="step-pane">
                <h3>{t('Armadura', 'Armor')} <span className="muted small">CA {armorClass(draft)}</span></h3>
                <div className="edit-row">
                  <img className="equip-ico" src={armorUri(draft.armor || 'classe')} alt="" />
                  <select value={draft.armor} onChange={(e) => set('armor', e.target.value)}>
                    <option value="">{n(cls.armor.name)} ({t('padrão', 'default')})</option>
                    {ARMORS.map((a) => <option key={a.id} value={a.id}>{n(a.name)} ({a.base}{a.dexCap === null ? `+${t('DES', 'DEX')}` : a.dexCap > 0 ? `+DES máx ${a.dexCap}` : ''})</option>)}
                  </select>
                  <label className="check"><input type="checkbox" checked={draft.shield} onChange={(e) => set('shield', e.target.checked)} /> {t('Escudo', 'Shield')} (+2)</label>
                </div>
                <h3>{t('Armas', 'Weapons')}</h3>
                <p className="muted small">{t('Sua classe já concede as armas básicas — equipe extras aqui (até 10).', 'Your class already grants basic weapons — equip extras here (up to 10).')}</p>
                {draft.customAttacks.map((a, i) => (
                  <div key={a.id} className="inv-row">
                    <img className="w-ico" src={weaponUri(WEAPONS_CATALOG.find((w) => w.name === a.name)?.id ?? '')} alt="" />
                    <span>{n(a.name)} — {a.dice} {n(a.damageType)}{a.range > 1 ? ` · ${a.range * 1.5}m` : ''}</span>
                    <button className="mini" onClick={() => set('customAttacks', draft.customAttacks.filter((_, j) => j !== i))}>✕</button>
                  </div>
                ))}
                <select className="equip-add" value="" onChange={(e) => {
                  const w = WEAPONS_CATALOG.find((x) => x.id === e.target.value);
                  if (!w) return;
                  set('customAttacks', [...draft.customAttacks, { id: `ca${Date.now()}`, name: w.name, ability: w.ability, dice: w.dice, bonus: 0, range: w.range, damageType: w.damageType }].slice(0, 10));
                }}>
                  <option value="">{t('+ Equipar arma…', '+ Equip weapon…')}</option>
                  {WEAPONS_CATALOG.filter((w) => !draft.customAttacks.some((a) => a.name === w.name)).map((w) => (
                    <option key={w.id} value={w.id}>{n(w.name)} — {w.dice} {n(w.damageType)}</option>
                  ))}
                </select>
                <h3>{t('Pacote inicial', 'Starting pack')}</h3>
                <ul className="gear-list sm">{STARTING_GEAR[draft.cls].map((g) => <li key={g}>{n(g)}</li>)}</ul>
              </div>
            )}

            {curStep === 'aparencia' && (
              <div className="step-pane">
                <h3>{t('Pele', 'Skin')}{draft.race === 'draconato' ? t(' (escamas)', ' (scales)') : ''}</h3>
                <div className="swatches">{race.skinTones.map((c) => <button key={c} className={`swatch${draft.appearance.skin === c ? ' on' : ''}`} style={{ background: c }} onClick={() => set('appearance', { ...draft.appearance, skin: c })} />)}</div>
                <h3>{t('Cabelo', 'Hair')}</h3>
                <div className="swatches">{HAIR_COLORS.map((c) => <button key={c} className={`swatch${draft.appearance.hair === c ? ' on' : ''}`} style={{ background: c }} onClick={() => set('appearance', { ...draft.appearance, hair: c })} />)}</div>
                <h3>{t('Olhos', 'Eyes')}</h3>
                <div className="swatches">{EYE_COLORS.map((c) => <button key={c} className={`swatch${draft.appearance.eyes === c ? ' on' : ''}`} style={{ background: c }} onClick={() => set('appearance', { ...draft.appearance, eyes: c })} />)}</div>
                <h3>{t('Estilo de cabelo', 'Hair style')}</h3>
                <div className="chip-row">{HAIR_STYLES.map((h) => <button key={h} className={`chip wide${draft.appearance.hairStyle === h ? ' sel' : ''}`} onClick={() => set('appearance', { ...draft.appearance, hairStyle: h })}>{n(HAIR_PT[h] ?? h)}</button>)}</div>
                <h3>{t('Marca', 'Mark')}</h3>
                <div className="chip-row">{MARKS.map((m) => <button key={m} className={`chip wide${draft.appearance.mark === m ? ' sel' : ''}`} onClick={() => set('appearance', { ...draft.appearance, mark: m })}>{n(MARK_PT[m] ?? m)}</button>)}</div>
                {draft.race !== 'draconato' && <label className="check"><input type="checkbox" checked={draft.appearance.beard} onChange={(e) => set('appearance', { ...draft.appearance, beard: e.target.checked })} /> {t('Barba', 'Beard')}</label>}
                <p className="hint">{t('💡 Prefere uma imagem sua? Clique na foto do herói ao lado para enviar um retrato próprio.', '💡 Prefer your own art? Click the hero portrait on the side to upload a custom image.')}</p>
                <h3>{t('História (opcional)', 'Story (optional)')}</h3>
                <textarea rows={4} maxLength={2000} value={draft.backstory} onChange={(e) => set('backstory', e.target.value)} placeholder={t('De onde vem seu herói? O que o trouxe até aqui?', 'Where does your hero come from? What brought them here?')} />
              </div>
            )}

            {curStep === 'revisao' && (
              <div className="step-pane">
                <h3>{t('Equipamento inicial', 'Starting equipment')}</h3>
                <ul className="gear-list">{STARTING_GEAR[draft.cls].map((g) => <li key={g}>{n(g)}</li>)}</ul>
                {cls.spellcasting && (
                  <>
                    <h3>{t('Truques e magias', 'Cantrips and spells')}</h3>
                    <ul className="gear-list">{[...draft.cantrips.map((c) => `${n(c)} (${t('truque', 'cantrip')})`), ...draft.spells.map((s) => n(s))].map((x) => <li key={x}>{x}</li>)}</ul>
                  </>
                )}
                <h3>{t('Ataques', 'Attacks')}</h3>
                <ul className="gear-list">{attacksOf(draft).map((a) => <li key={a.id}>{n(a.name)}: {fmt(a.toHit)} {t('para atingir', 'to hit')}, {a.damage} {n(a.damageType)}{a.range > 1 ? ` (${a.range * 1.5} m)` : ''}</li>)}</ul>
                <h3>{t('Características de classe', 'Class features')}</h3>
                <ul className="gear-list">{cls.features.filter((f) => f.level <= draft.level).map((f) => <li key={f.name}><b>{n(f.name)}</b> — {n(f.desc)}</li>)}</ul>
                {err && <div className="form-err">{err}</div>}
              </div>
            )}

            <footer className="create-foot">
              <button className="btn ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>← {t('Anterior', 'Back')}</button>
              {step < STEPS.length - 1
                ? <button className="btn primary" disabled={!canNext()} onClick={() => setStep(step + 1)}>{t('Próximo →', 'Next →')}</button>
                : <button className="btn gold big" disabled={busy} onClick={save}>{editId ? t('Salvar Herói', 'Save Hero') : t('⚔ Começar a Aventura', '⚔ Start the Adventure')}</button>}
            </footer>
          </main>
        </div>
      </div>
    </div>
  );
}

const fmt = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
