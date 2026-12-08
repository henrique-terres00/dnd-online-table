import { useEffect, useMemo, useState } from 'react';
import {
  ABILITIES, ABILITY_NAMES, ABILITY_SHORT, ALIGNMENTS, BACKGROUNDS, BACKGROUND_IDS, CLASSES, CLASS_IDS,
  HAIR_STYLES, MARKS, RACES, RACE_IDS, SKILLS, STANDARD_ARRAY, STARTING_GEAR, attacksOf, armorClass, computeMaxHp,
  emptyAbilities, mod, newCharacterDefaults, prof, rollDice, score, skillBonus,
  type Ability, type BackgroundId, type CharacterSheet, type ClassId, type RaceId, type SkillId,
} from '@md/shared';
import { api } from '../api';
import { portraitUri, titleArt } from '../art';
import { audio } from '../audio';
import type { Screen } from '../App';

const STEPS = ['Conceito', 'Atributos', 'Perícias', 'Aparência', 'Revisão'];
const HAIR_LABEL: Record<string, string> = { curto: 'Curto', longo: 'Longo', rabo: 'Rabo de cavalo', 'tranças': 'Tranças', moicano: 'Moicano', careca: 'Careca' };
const MARK_LABEL: Record<string, string> = { nenhuma: 'Nenhuma', cicatriz: 'Cicatriz', pintura: 'Pintura de guerra', tatuagem: 'Tatuagem' };
const EYE_COLORS = ['#3a6ea5', '#4a7a3a', '#7a4a2a', '#3a3a3a', '#8a2f3a', '#5a4a8a', '#c8a03a'];
const HAIR_COLORS = ['#1a1410', '#3b2a1a', '#6a4a2a', '#8a5a2a', '#a8382a', '#c8b090', '#d8d8d8', '#5a4a8a', '#4a6a8a', '#2a5a3a'];

export default function Create({ editId, go }: { editId?: string; go: (s: Screen) => void }) {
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
  const finalScore = (a: Ability) => score(draft, a);
  const skillsAuto = useMemo(() => new Set<SkillId>([...BACKGROUNDS[draft.background].skills, ...(race.skills ?? [])]), [draft.background, race]);

  const set = <K extends keyof CharacterSheet>(k: K, v: CharacterSheet[K]) => setDraft((d) => ({ ...d, [k]: v }));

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
    setUsedIdx(pool ? pool.map((v) => pool.indexOf(v)).filter((_, i) => i < 6) : []);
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
    if (step === 0) return draft.name.trim().length >= 2;
    if (step === 1) return !pool || allAssigned();
    if (step === 2) return draft.skills.filter((s) => cls.skillChoices.includes(s)).length === cls.skillCount;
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
    } catch (e) { setErr(e instanceof Error ? e.message : 'Erro'); setBusy(false); }
  };

  const randName = () => set('name', race.names[Math.floor(Math.random() * race.names.length)]);

  return (
    <div className="screen create-screen" style={{ backgroundImage: `url("${titleArt()}")` }}>
      <div className="home-veil" />
      <div className="create-wrap">
        <header className="create-head">
          <button className="btn ghost sm" onClick={() => go({ name: 'home' })}>← Voltar</button>
          <h2>{editId ? 'Editar Herói' : 'Forjar um Herói'}</h2>
          <div className="steps">{STEPS.map((s, i) => <span key={s} className={`step${i === step ? ' on' : i < step ? ' done' : ''}`}>{s}</span>)}</div>
        </header>

        <div className="create-body">
          <aside className="create-preview">
            <img className="preview-portrait" src={portraitUri(draft.race, draft.cls, draft.appearance)} alt="retrato" />
            <div className="pv-name">{draft.name || 'Sem nome'}</div>
            <div className="pv-sub">{race.name} · {cls.name}</div>
            <div className="pv-stats">
              <div><b>CA</b> {armorClass(draft)}</div>
              <div><b>PV</b> {computeMaxHp({ cls: draft.cls, race: draft.race, level: draft.level, conMod: mod(finalScore('con')) })}</div>
              <div><b>Desl.</b> {race.speed}m</div>
              <div><b>Prof.</b> +{prof(draft)}</div>
            </div>
            <div className="pv-abilities">
              {ABILITIES.map((a) => (
                <div key={a} className="pv-ab"><span>{ABILITY_SHORT[a]}</span><b>{finalScore(a)}</b><em>{mod(finalScore(a)) >= 0 ? '+' : ''}{mod(finalScore(a))}</em></div>
              ))}
            </div>
          </aside>

          <main className="create-main">
            {step === 0 && (
              <div className="step-pane">
                <div className="field-row">
                  <label>Nome do herói</label>
                  <div className="row">
                    <input value={draft.name} onChange={(e) => set('name', e.target.value)} maxLength={40} placeholder="Nome..." autoFocus />
                    <button className="btn ghost sm" onClick={randName}>🎲</button>
                  </div>
                </div>
                <h3>Raça</h3>
                <div className="card-grid">
                  {RACE_IDS.map((id) => {
                    const r = RACES[id];
                    return (
                      <button key={id} className={`pick-card${draft.race === id ? ' on' : ''}`} onClick={() => {
                        setDraft((d) => ({ ...d, race: id, appearance: { ...d.appearance, skin: r.skinTones.includes(d.appearance.skin) ? d.appearance.skin : r.skinTones[0] } }));
                      }}>
                        <b>{r.name}</b>
                        <span className="pc-bonus">{Object.entries(r.bonus).map(([k, v]) => `+${v} ${ABILITY_SHORT[k as Ability]}`).join(' ')}</span>
                        <span className="pc-desc">{r.desc}</span>
                        <ul>{r.traits.map((t) => <li key={t}>{t}</li>)}</ul>
                      </button>
                    );
                  })}
                </div>
                <h3>Classe</h3>
                <div className="card-grid">
                  {CLASS_IDS.map((id) => {
                    const c = CLASSES[id];
                    return (
                      <button key={id} className={`pick-card${draft.cls === id ? ' on' : ''}`} onClick={() => setDraft((d) => ({ ...d, cls: id, skills: d.skills.filter((s) => c.skillChoices.includes(s) || BACKGROUNDS[d.background].skills.includes(s) || RACES[d.race].skills?.includes(s)) }))}>
                        <b style={{ color: c.color }}>{c.name}</b>
                        <span className="pc-bonus">d{c.hitDie} de vida{c.spellcasting ? ` · conjurador (${ABILITY_SHORT[c.spellcasting]})` : ''}</span>
                        <span className="pc-desc">{c.desc}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="two-col">
                  <div>
                    <h3>Antecedente</h3>
                    <div className="card-grid cols2">
                      {BACKGROUND_IDS.map((id) => (
                        <button key={id} className={`pick-card slim${draft.background === id ? ' on' : ''}`} onClick={() => set('background', id)}>
                          <b>{BACKGROUNDS[id].name}</b>
                          <span className="pc-desc">{BACKGROUNDS[id].desc}</span>
                          <span className="pc-bonus">{BACKGROUNDS[id].skills.map((s) => SKILLS[s].name).join(', ')}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h3>Tendência</h3>
                    <div className="align-grid">
                      {ALIGNMENTS.map((a) => <button key={a} className={`align${draft.alignment === a ? ' on' : ''}`} onClick={() => set('alignment', a)}>{a.replace(' e ', '\n')}</button>)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="step-pane">
                <div className="row gap">
                  <button className="btn gold" onClick={rollPool}>🎲 Rolar 4d6 (descarta o menor)</button>
                  <button className="btn ghost" onClick={() => { setPool([...STANDARD_ARRAY]); setUsedIdx([]); }}>Matriz padrão (15,14,13,12,10,8)</button>
                  <button className="btn ghost" onClick={autoAssign}>Sugerir para {cls.name}</button>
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
                    <p className="muted small">Clique em um valor, depois em um atributo para atribuí-lo.</p>
                  </>
                )}
                <div className="ab-rows">
                  {ABILITIES.map((a) => (
                    <div key={a} className="ab-row" onClick={() => assign(a)}>
                      <b>{ABILITY_NAMES[a]}</b>
                      <span className="ab-base">{draft.base[a]}</span>
                      {race.bonus[a] ? <span className="ab-bonus">+{race.bonus[a]} racial</span> : <span className="ab-bonus dim">—</span>}
                      <span className="ab-final">{finalScore(a)}</span>
                      <span className={`ab-mod${mod(finalScore(a)) > 0 ? ' good' : mod(finalScore(a)) < 0 ? ' bad' : ''}`}>{fmt(mod(finalScore(a)))}</span>
                    </div>
                  ))}
                </div>
                {pool && !allAssigned() && <p className="form-err">Atribua todos os valores antes de continuar.</p>}
              </div>
            )}

            {step === 2 && (
              <div className="step-pane">
                <p className="muted">Escolha <b>{cls.skillCount}</b> perícias de classe. Perícias do antecedente e da raça entram automaticamente.</p>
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
                        title={exp ? 'Especialização (2× proficiência)' : ''}>
                        <span>{sk.name}</span>
                        <em>{ABILITY_SHORT[sk.ability]}</em>
                        {exp && <i className="exp">★</i>}
                        <b>{fmt(skillBonus(draft, sid))}</b>
                      </button>
                    );
                  })}
                </div>
                {expertiseMax > 0 && <p className="muted small">Ladino: clique com o botão direito em {expertiseMax} perícias para especialização (★ dobra a proficiência).</p>}
                <p className="muted small">Escolhidas: {draft.skills.filter((s) => cls.skillChoices.includes(s)).length}/{cls.skillCount}</p>
              </div>
            )}

            {step === 3 && (
              <div className="step-pane">
                <h3>Pele{draft.race === 'draconato' ? ' (escamas)' : ''}</h3>
                <div className="swatches">{race.skinTones.map((c) => <button key={c} className={`swatch${draft.appearance.skin === c ? ' on' : ''}`} style={{ background: c }} onClick={() => set('appearance', { ...draft.appearance, skin: c })} />)}</div>
                <h3>Cabelo</h3>
                <div className="swatches">{HAIR_COLORS.map((c) => <button key={c} className={`swatch${draft.appearance.hair === c ? ' on' : ''}`} style={{ background: c }} onClick={() => set('appearance', { ...draft.appearance, hair: c })} />)}</div>
                <h3>Olhos</h3>
                <div className="swatches">{EYE_COLORS.map((c) => <button key={c} className={`swatch${draft.appearance.eyes === c ? ' on' : ''}`} style={{ background: c }} onClick={() => set('appearance', { ...draft.appearance, eyes: c })} />)}</div>
                <h3>Estilo de cabelo</h3>
                <div className="chip-row">{HAIR_STYLES.map((h) => <button key={h} className={`chip wide${draft.appearance.hairStyle === h ? ' sel' : ''}`} onClick={() => set('appearance', { ...draft.appearance, hairStyle: h })}>{HAIR_LABEL[h]}</button>)}</div>
                <h3>Marca</h3>
                <div className="chip-row">{MARKS.map((m) => <button key={m} className={`chip wide${draft.appearance.mark === m ? ' sel' : ''}`} onClick={() => set('appearance', { ...draft.appearance, mark: m })}>{MARK_LABEL[m]}</button>)}</div>
                {draft.race !== 'draconato' && <label className="check"><input type="checkbox" checked={draft.appearance.beard} onChange={(e) => set('appearance', { ...draft.appearance, beard: e.target.checked })} /> Barba</label>}
                <h3>História (opcional)</h3>
                <textarea rows={4} maxLength={2000} value={draft.backstory} onChange={(e) => set('backstory', e.target.value)} placeholder="De onde vem seu herói? O que o trouxe até aqui?" />
              </div>
            )}

            {step === 4 && (
              <div className="step-pane">
                <h3>Equipamento inicial</h3>
                <ul className="gear-list">{STARTING_GEAR[draft.cls].map((g) => <li key={g}>{g}</li>)}</ul>
                <h3>Ataques</h3>
                <ul className="gear-list">{attacksOf(draft).map((a) => <li key={a.id}>{a.name}: {fmt(a.toHit)} para atingir, {a.damage} {a.damageType}{a.range > 1 ? ` (${a.range * 1.5} m)` : ''}</li>)}</ul>
                <h3>Características de classe</h3>
                <ul className="gear-list">{cls.features.filter((f) => f.level <= draft.level).map((f) => <li key={f.name}><b>{f.name}</b> — {f.desc}</li>)}</ul>
                {err && <div className="form-err">{err}</div>}
              </div>
            )}

            <footer className="create-foot">
              <button className="btn ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>← Anterior</button>
              {step < STEPS.length - 1
                ? <button className="btn primary" disabled={!canNext()} onClick={() => setStep(step + 1)}>Próximo →</button>
                : <button className="btn gold big" disabled={busy} onClick={save}>{editId ? 'Salvar Herói' : '⚔ Começar a Aventura'}</button>}
            </footer>
          </main>
        </div>
      </div>
    </div>
  );
}

const fmt = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
