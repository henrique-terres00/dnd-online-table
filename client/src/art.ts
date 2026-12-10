import type { Appearance, ClassId, RaceId } from '@dnd/shared';
import { CLASSES, RACES } from '@dnd/shared';

const cache = new Map<string, string>();
const uri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
const imgCache = new Map<string, HTMLImageElement>();

export function svgImage(key: string, svg: string): HTMLImageElement {
  let im = imgCache.get(key);
  if (!im) {
    im = new Image();
    im.src = uri(svg);
    imgCache.set(key, im);
  }
  return im;
}

// ---------- emblemas de classe ----------
const EMBLEMS: Record<string, string> = {
  espada: '<path d="M110 42 l10 0 0 70 -10 0 z M98 96 l44 0 0 8 -44 0 z M106 118 l18 0 -4 26 -10 0 z" fill="CUR" opacity=".5"/>',
  estrela: '<path d="M110 40 l9 24 26 2 -20 16 7 25 -22 -15 -22 15 7 -25 -20 -16 26 -2 z" fill="CUR" opacity=".5"/>',
  adaga: '<path d="M110 40 l8 4 0 50 -8 10 -8 -10 0 -50 z M94 90 l32 0 0 8 -32 0 z" fill="CUR" opacity=".5"/>',
  sol: '<circle cx="110" cy="72" r="20" fill="CUR" opacity=".5"/><g stroke="CUR" stroke-width="5" opacity=".5"><path d="M110 38 v-10 M110 116 v-10 M76 72 h-12 M156 72 h-12 M86 48 l-8 -8 M142 48 l8 -8 M86 96 l-8 8 M142 96 l8 8"/></g>',
  machado: '<path d="M96 40 q-14 20 0 42 l10 -6 q-8 -18 0 -30 z M124 40 q14 20 0 42 l-10 -6 q8 -18 0 -30 z M105 84 h10 v40 h-10 z" fill="CUR" opacity=".5"/>',
  arco: '<path d="M88 40 q34 30 0 72 l8 4 q36 -36 0 -80 z M96 46 q20 24 0 60" stroke="CUR" stroke-width="4" fill="none" opacity=".5"/><path d="M96 44 L120 118" stroke="CUR" stroke-width="2" opacity=".5"/>',
  escudo: '<path d="M110 38 l28 10 v30 q0 30 -28 44 q-28 -14 -28 -44 v-30 z" fill="CUR" opacity=".45"/>',
  lira: '<path d="M92 44 q-6 30 8 44 q-14 6 -8 20 q10 14 18 2 q8 12 18 -2 q6 -14 -8 -20 q14 -14 8 -44 l-6 0 q6 26 -4 38 l-4 22 q-6 -2 -12 0 l-4 -22 q-10 -12 -4 -38 z" fill="CUR" opacity=".5"/>',
};

const DARK: Record<string, string> = {
  guerreiro: '#2e3540', mago: '#2c2350', ladino: '#222a20', clerigo: '#3d3319',
  barbaro: '#40201a', patrulheiro: '#20301c', paladino: '#3d3824', bardo: '#3a1f33',
};

/** Retrato estilo pintura: fundo + emblema + figura por raça/classe. */
export function portraitSvg(race: RaceId, cls: ClassId, ap: Appearance): string {
  const key = `portrait:${race}:${cls}:${ap.skin}:${ap.hair}:${ap.eyes}:${ap.hairStyle}:${ap.beard}:${ap.mark}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const C = CLASSES[cls];
  const bg = DARK[cls] ?? '#2a2a35';
  const skin = ap.skin, hair = ap.hair, eyes = ap.eyes;
  const cx = 110;
  const dwarf = race === 'anao', halfling = race === 'halfling' || race === 'gnomo';
  const headW = dwarf ? 46 : halfling ? 40 : race === 'draconato' ? 40 : 42;
  const headH = dwarf ? 40 : halfling ? 44 : race === 'draconato' ? 46 : 48;
  const headY = 96;

  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 260">`;
  s += `<defs><radialGradient id="g" cx="50%" cy="30%" r="80%"><stop offset="0%" stop-color="${bg}"/><stop offset="100%" stop-color="#0c0c12"/></radialGradient>`;
  s += `<linearGradient id="cloth" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${C.color}"/><stop offset="100%" stop-color="#000" stop-opacity=".45"/></linearGradient></defs>`;
  s += `<rect width="220" height="260" fill="url(#g)"/>`;
  s += `<circle cx="110" cy="70" r="64" fill="${C.color}" opacity=".10"/>`;
  s += EMBLEMS[C.emblem].replace(/CUR/g, C.color);

  // cabelo atrás
  if (ap.hairStyle === 'longo' || ap.hairStyle === 'tranças') {
    s += `<path d="M${cx - headW - 8} ${headY - 10} q-8 70 6 110 l16 0 q-10 -50 -2 -104 z M${cx + headW + 8} ${headY - 10} q8 70 -6 110 l-16 0 q10 -50 2 -104 z" fill="${hair}"/>`;
  }

  // capuz atrás da cabeça (ladino/patrulheiro)
  const hooded = cls === 'ladino' || cls === 'patrulheiro';
  if (hooded) s += `<path d="M${cx - 58} ${headY + 40} q-4 -70 58 -84 q62 14 58 84 l-14 30 q-20 -44 -44 -44 q-24 0 -44 44 z" fill="${C.color}" opacity=".9"/>`;

  // torso/ombros
  s += `<path d="M${cx - 62} 260 q0 -78 62 -96 q62 18 62 96 z" fill="url(#cloth)"/>`;
  if (cls === 'guerreiro' || cls === 'paladino' || cls === 'clerigo') {
    s += `<path d="M${cx - 62} 260 q0 -78 62 -96 q10 3 20 8 l-20 88 z" fill="#000" opacity=".22"/>`;
    s += `<path d="M${cx - 56} 210 q56 -30 112 0 l0 12 q-56 -28 -112 0 z" fill="#6a7382" opacity=".8"/>`;
    if (cls === 'paladino' || cls === 'clerigo') s += `<circle cx="110" cy="196" r="9" fill="#e6c95c"/><path d="M110 188 v16 M102 196 h16" stroke="#7a5a1a" stroke-width="2.5"/>`;
  }
  if (cls === 'mago') s += `<path d="M${cx - 50} 220 q50 -26 100 0 l0 40 -100 0 z" fill="#171233"/><path d="M${cx - 40} 196 q50 -20 80 0" stroke="#b9a6ff" stroke-width="4" fill="none" opacity=".7"/>`;
  if (cls === 'barbaro') s += `<path d="M${cx - 60} 208 q60 -34 120 0 l-6 20 q-54 -30 -108 0 z" fill="#5a3a22"/><circle cx="${cx - 40}" cy="206" r="5" fill="#c8c0b0"/><circle cx="${cx + 40}" cy="206" r="5" fill="#c8c0b0"/>`;
  if (cls === 'patrulheiro') s += `<path d="M${cx - 54} 196 q54 -24 108 0 l-4 16 q-50 -22 -100 0 z" fill="#3a5232"/>`;
  if (cls === 'bardo') s += `<path d="M${cx - 52} 214 q52 -26 104 0 l0 10 q-52 -24 -104 0 z" fill="#7a2f66"/>`;

  // pescoço
  s += `<rect x="${cx - 14}" y="${headY + headH - 6}" width="28" height="26" rx="8" fill="${skin}"/><rect x="${cx - 14}" y="${headY + headH - 6}" width="28" height="12" rx="6" fill="#000" opacity=".18"/>`;

  // orelhas
  if (race === 'elfo') {
    s += `<path d="M${cx - headW + 2} ${headY} l-20 -16 6 26 z M${cx + headW - 2} ${headY} l20 -16 -6 26 z" fill="${skin}"/>`;
    s += `<path d="M${cx - headW + 4} ${headY - 2} l-12 -8 4 14 z M${cx + headW - 4} ${headY - 2} l12 -8 -4 14 z" fill="#000" opacity=".15"/>`;
  } else if (race !== 'draconato') {
    s += `<ellipse cx="${cx - headW - 1}" cy="${headY + 4}" rx="7" ry="10" fill="${skin}"/><ellipse cx="${cx + headW + 1}" cy="${headY + 4}" rx="7" ry="10" fill="${skin}"/>`;
  }

  // cabeça
  if (race === 'draconato') {
    s += `<ellipse cx="${cx}" cy="${headY}" rx="${headW}" ry="${headH}" fill="${skin}"/>`;
    s += `<path d="M${cx - 18} ${headY + 12} q18 -8 36 0 l-4 26 q-14 8 -28 0 z" fill="${skin}"/>`;
    s += `<path d="M${cx - 18} ${headY + 12} q18 -8 36 0" stroke="#000" stroke-opacity=".25" stroke-width="2" fill="none"/>`;
    // crista
    s += `<path d="M${cx - 8} ${headY - headH + 2} q8 -18 16 0 l-3 10 -10 0 z" fill="${hair}"/>`;
    // chifres
    s += `<path d="M${cx - headW + 4} ${headY - headH + 14} q-16 -20 -6 -34 q8 12 18 22 z M${cx + headW - 4} ${headY - headH + 14} q16 -20 6 -34 q-8 12 -18 22 z" fill="#d8cfc0"/>`;
    // escamas no pescoço
    s += `<path d="M${cx - 10} ${headY + headH + 4} q10 8 20 0 M${cx - 12} ${headY + headH + 12} q12 8 24 0" stroke="#000" stroke-opacity=".2" stroke-width="2" fill="none"/>`;
    // olhos reptilianos
    s += `<ellipse cx="${cx - 15}" cy="${headY - 4}" rx="7" ry="5" fill="#fff"/>`;
    s += `<ellipse cx="${cx + 15}" cy="${headY - 4}" rx="7" ry="5" fill="#fff"/>`;
    s += `<ellipse cx="${cx - 15}" cy="${headY - 4}" rx="3" ry="4.5" fill="${eyes}"/>`;
    s += `<ellipse cx="${cx + 15}" cy="${headY - 4}" rx="3" ry="4.5" fill="${eyes}"/>`;
    s += `<circle cx="${cx - 15}" cy="${headY - 6}" r="1.2" fill="#fff"/><circle cx="${cx + 15}" cy="${headY - 6}" r="1.2" fill="#fff"/>`;
    s += `<path d="M${cx - 22} ${headY - 14} q7 -5 14 -2 M${cx + 8} ${headY - 16} q7 -3 14 2" stroke="#000" stroke-opacity=".4" stroke-width="3" fill="none"/>`;
    // narinas e boca
    s += `<circle cx="${cx - 8}" cy="${headY + 20}" r="1.6" fill="#000" opacity=".55"/><circle cx="${cx + 8}" cy="${headY + 20}" r="1.6" fill="#000" opacity=".55"/>`;
    s += `<path d="M${cx - 12} ${headY + 30} q12 6 24 0" stroke="#000" stroke-opacity=".5" stroke-width="2.5" fill="none"/>`;
  } else {
    s += `<ellipse cx="${cx}" cy="${headY}" rx="${headW}" ry="${headH}" fill="${skin}"/>`;
    // sombreamento lateral
    s += `<path d="M${cx + headW - 6} ${headY - headH + 10} q14 ${headH} -2 ${headH * 2 - 14} q10 -6 12 -14 z" fill="#000" opacity=".10"/>`;
    // olhos
    const eyeY = headY - 4;
    if (race === 'tiefling') {
      s += `<ellipse cx="${cx - 16}" cy="${eyeY}" rx="7" ry="4.5" fill="${eyes}"/><ellipse cx="${cx + 16}" cy="${eyeY}" rx="7" ry="4.5" fill="${eyes}"/>`;
      s += `<ellipse cx="${cx - 16}" cy="${eyeY}" rx="7" ry="4.5" fill="${eyes}" opacity=".5" filter="blur(2px)"/><ellipse cx="${cx + 16}" cy="${eyeY}" rx="7" ry="4.5" fill="${eyes}" opacity=".5" filter="blur(2px)"/>`;
    } else {
      s += `<ellipse cx="${cx - 16}" cy="${eyeY}" rx="6.5" ry="4.5" fill="#fff"/><ellipse cx="${cx + 16}" cy="${eyeY}" rx="6.5" ry="4.5" fill="#fff"/>`;
      s += `<circle cx="${cx - 16}" cy="${eyeY}" r="2.8" fill="${eyes}"/><circle cx="${cx + 16}" cy="${eyeY}" r="2.8" fill="${eyes}"/>`;
      s += `<circle cx="${cx - 15}" cy="${eyeY - 1}" r="1" fill="#fff"/><circle cx="${cx + 17}" cy="${eyeY - 1}" r="1" fill="#fff"/>`;
    }
    // sobrancelhas
    s += `<path d="M${cx - 24} ${eyeY - 10} q8 -5 16 -2 M${cx + 8} ${eyeY - 12} q8 -3 16 2" stroke="${hair}" stroke-width="${dwarf ? 5 : 3.5}" fill="none" stroke-linecap="round"/>`;
    // nariz
    s += `<path d="M${cx} ${eyeY + 4} q-3 12 -5 16 q5 4 10 0 q-2 -4 -5 -16 z" fill="#000" opacity=".14"/>`;
    // boca
    if (race === 'meioorc') {
      s += `<path d="M${cx - 10} ${headY + 26} q10 4 20 0" stroke="#000" stroke-opacity=".55" stroke-width="3" fill="none"/>`;
      s += `<path d="M${cx - 8} ${headY + 24} l-2 9 5 -2 z M${cx + 8} ${headY + 24} l2 9 -5 -2 z" fill="#f2ead8"/>`;
    } else {
      s += `<path d="M${cx - 10} ${headY + 26} q10 ${dwarf ? 2 : 6} 20 0" stroke="#000" stroke-opacity=".5" stroke-width="2.5" fill="none"/>`;
    }
  }

  // marcas
  if (ap.mark === 'cicatriz') {
    s += `<path d="M${cx + 10} ${headY - 20} l14 22 M${cx + 8} ${headY - 14} l8 2 M${cx + 13} ${headY - 6} l8 2" stroke="#7a2e2e" stroke-width="2" fill="none"/>`;
  } else if (ap.mark === 'pintura') {
    s += `<path d="M${cx - headW + 4} ${headY + 8} q10 -2 16 -10 M${cx - headW + 6} ${headY + 16} q9 -2 14 -8" stroke="${C.color}" stroke-width="3" fill="none" opacity=".8"/>`;
  } else if (ap.mark === 'tatuagem') {
    s += `<path d="M${cx - headW + 8} ${headY - 16} q-4 14 6 22 q-8 4 -4 12" stroke="#274a6e" stroke-width="2.5" fill="none" opacity=".8"/>`;
  }

  // barba
  if (ap.beard && race !== 'draconato') {
    const beardLen = dwarf ? 34 : 20;
    // borda superior travada logo acima da boca (headY+14) — a barba cobre queixo,
    // bigode e mandíbula sem invadir os olhos, independente do comprimento.
    s += `<path d="M${cx - headW + 6} ${headY + 8} q-4 ${beardLen + 10} ${headW - 6} ${beardLen + 16} q${headW + 6} 6 ${headW - 6} -${beardLen - 16} q4 -${beardLen + 10} -${headW - 6} 6 q-${headW - 10} 4 -${headW - 6} -6 z" fill="${hair}"/>`;
    s += `<path d="M${cx - 12} ${headY + 22} q12 8 24 0" stroke="${skin}" stroke-width="4" fill="none"/>`;
    if (dwarf) s += `<path d="M${cx - 10} ${headY + 34} l-2 10 M${cx + 10} ${headY + 34} l2 10" stroke="#000" stroke-opacity=".2" stroke-width="2"/>`;
  }

  // cabelo frontal
  if (!hooded && race !== 'draconato' && ap.hairStyle !== 'careca' && cls !== 'guerreiro' && cls !== 'paladino') {
    const hy = headY - headH + 4;
    if (ap.hairStyle === 'curto') {
      s += `<path d="M${cx - headW} ${hy + 14} q-4 -${headH - 2} ${headW} -${headH - 4} q${headW + 4} 0 ${headW} ${headH - 4} q2 12 -6 14 q4 -18 -8 -16 q-2 -4 -8 -2 q-6 -2 -8 2 q-14 -2 -10 18 z" fill="${hair}"/>`;
    } else if (ap.hairStyle === 'longo' || ap.hairStyle === 'tranças') {
      s += `<path d="M${cx - headW} ${hy + 10} q-4 -${headH} ${headW} -${headH - 4} q${headW + 4} 0 ${headW} ${headH - 4} q4 16 -4 20 q4 -18 -8 -18 q-2 -4 -8 -2 q-6 -2 -8 2 q-14 -2 -10 20 z" fill="${hair}"/>`;
      if (ap.hairStyle === 'tranças') s += `<circle cx="${cx - headW + 4}" cy="${headY + 40}" r="4" fill="${C.color}"/><circle cx="${cx + headW - 4}" cy="${headY + 40}" r="4" fill="${C.color}"/>`;
    } else if (ap.hairStyle === 'rabo') {
      s += `<path d="M${cx - headW} ${hy + 14} q-4 -${headH - 2} ${headW} -${headH - 4} q${headW + 4} 0 ${headW} ${headH - 4} q2 12 -6 14 q4 -18 -8 -16 q-14 -4 -10 16 z" fill="${hair}"/>`;
      s += `<path d="M${cx + headW - 4} ${hy + 10} q16 6 12 30 l-8 -2 q2 -18 -8 -22 z" fill="${hair}"/>`;
    } else if (ap.hairStyle === 'moicano') {
      s += `<path d="M${cx - 7} ${hy + 20} q-4 -${headH + 14} 7 -${headH + 16} q11 2 7 ${headH + 16} q-7 -6 -14 0 z" fill="${hair}"/>`;
    }
  }

  // capacetes/chapéus
  if (cls === 'guerreiro' || cls === 'paladino') {
    s += `<path d="M${cx - headW - 2} ${headY - 8} q-4 -${headH + 6} ${headW + 2} -${headH + 8} q${headW + 6} 2 ${headW + 2} ${headH + 8} l-8 4 q6 -20 0 -30 q-6 -6 -12 0 q-6 10 0 30 z" fill="#7d8794"/>`;
    s += `<path d="M${cx - headW - 2} ${headY - 8} q-4 -${headH + 6} ${headW + 2} -${headH + 8} l-4 2 q-2 ${headH} -${headW} ${headH - 2} z" fill="#9aa4b2" opacity=".7"/>`;
    s += `<rect x="${cx - 4}" y="${headY - headH - 4}" width="8" height="26" rx="3" fill="#5a626e"/>`;
    s += `<circle cx="${cx - headW + 8}" cy="${headY - 22}" r="2" fill="#c8cfd8"/><circle cx="${cx + headW - 8}" cy="${headY - 22}" r="2" fill="#c8cfd8"/>`;
    if (cls === 'paladino') s += `<path d="M${cx} ${headY - headH - 4} l-6 -10 q6 -4 12 0 z" fill="#e6c95c"/>`;
  } else if (cls === 'mago') {
    s += `<ellipse cx="${cx}" cy="${headY - headH + 16}" rx="${headW + 16}" ry="12" fill="#241a45"/>`;
    s += `<path d="M${cx - headW + 4} ${headY - headH + 12} q-4 -44 20 -62 q14 22 ${headW - 6} 58 q-6 10 -${headW + 2} 4 z" fill="#241a45"/>`;
    s += `<path d="M${cx + 8} ${headY - headH - 34} q14 22 ${headW - 6} 58" stroke="#b9a6ff" stroke-width="3" fill="none" opacity=".5"/>`;
    s += `<circle cx="${cx + 4}" cy="${headY - headH - 30}" r="3.5" fill="#e6c95c"/>`;
  } else if (hooded) {
    s += `<path d="M${cx - headW - 8} ${headY + 16} q-10 -${headH + 20} ${headW + 8} -${headH + 22} q${headW + 26} 2 ${headW + 8} ${headH + 22} q-8 -8 -10 -14 q-4 -${headH + 10} -${headW + 2} -${headH + 12} q-${headW + 6} 2 -${headW + 2} ${headH + 12} q-2 6 -10 14 z" fill="${C.color}"/>`;
    s += `<path d="M${cx - headW - 8} ${headY + 16} q-10 -${headH + 20} ${headW + 8} -${headH + 22} q${headW + 26} 2 ${headW + 8} ${headH + 22} l-6 -6 q6 -${headH + 8} -${headW - 4} -${headH + 10} q-${headW + 10} 2 -${headW - 4} ${headH + 10} z" fill="#000" opacity=".2"/>`;
  } else if (cls === 'clerigo' || cls === 'bardo') {
    s += `<path d="M${cx - headW + 2} ${headY - headH + 16} q${headW - 2} -18 ${headW * 2 - 4} 0 l-4 8 q-${headW - 6} -14 -${headW * 2 - 8} 0 z" fill="#d8c27a"/>`;
    s += `<circle cx="${cx}" cy="${headY - headH + 12}" r="4" fill="${cls === 'clerigo' ? '#8a2f3a' : '#5a2f7a'}"/>`;
  }

  // chifres de tiefling
  if (race === 'tiefling') {
    s += `<path d="M${cx - headW + 10} ${headY - headH + 16} q-22 -22 -14 -44 q14 10 22 30 z M${cx + headW - 10} ${headY - headH + 16} q22 -22 14 -44 q-14 10 -22 30 z" fill="#5a2323"/>`;
    s += `<path d="M${cx - headW + 10} ${headY - headH + 16} q-22 -22 -14 -44" stroke="#8a4a3a" stroke-width="3" fill="none"/>`;
  }

  s += `<rect width="220" height="260" fill="none" stroke="#0a0a10" stroke-width="6" rx="4"/>`;
  s += `</svg>`;
  cache.set(key, s);
  return s;
}

export function portraitUri(race: RaceId, cls: ClassId, ap: Appearance): string {
  return uri(portraitSvg(race, cls, ap));
}

// ---------- retrato personalizado ----------
export function fileToPortrait(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('not-image'));
    if (file.size > 6_000_000) return reject(new Error('too-large'));
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement('canvas');
      cv.width = 220; cv.height = 260;
      const g = cv.getContext('2d')!;
      g.fillStyle = '#16161e';
      g.fillRect(0, 0, 220, 260);
      const s = Math.max(220 / img.width, 260 / img.height);
      const w = img.width * s, h = img.height * s;
      g.drawImage(img, (220 - w) / 2, (260 - h) / 2, w, h);
      URL.revokeObjectURL(img.src);
      resolve(cv.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => reject(new Error('bad-image'));
    img.src = URL.createObjectURL(file);
  });
}

const hashStr = (s: string): string => {
  let h = 0;
  for (let i = 0; i < s.length; i += 89) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return h.toString(36);
};

type PortraitSource = { race: RaceId; cls: ClassId; appearance: Appearance; portrait?: string; id?: string };

export function charPortraitUri(c: PortraitSource): string {
  return c.portrait ? c.portrait : portraitUri(c.race, c.cls, c.appearance);
}

export function charSprite(c: PortraitSource): HTMLImageElement {
  if (c.portrait) {
    const key = `pcimg:${c.id ?? c.race}:${hashStr(c.portrait)}`;
    let im = imgCache.get(key);
    if (!im || im.src !== c.portrait) {
      im = new Image();
      im.src = c.portrait;
      imgCache.set(key, im);
    }
    return im;
  }
  return svgImage(`pc:${c.race}:${c.cls}:${JSON.stringify(c.appearance)}`, portraitSvg(c.race, c.cls, c.appearance));
}

// ---------- sprites de monstros ----------
const M = (body: string, extra = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">${extra}${body}</svg>`;

const MONSTER_SVGS: Record<string, string> = {
  rato: M(`<path d="M18 60 q-14 4 -14 14 q14 -2 20 -6" stroke="#7a5a48" stroke-width="5" fill="none"/><ellipse cx="52" cy="58" rx="30" ry="20" fill="#6e5847"/><ellipse cx="58" cy="66" rx="20" ry="12" fill="#8a7360"/><ellipse cx="78" cy="46" rx="14" ry="11" fill="#6e5847"/><circle cx="70" cy="34" r="7" fill="#6e5847"/><circle cx="70" cy="34" r="4" fill="#9a8570"/><circle cx="84" cy="43" r="2.6" fill="#e33"/><path d="M88 50 l8 3 -8 3 z" fill="#3d2c22"/><path d="M90 52 l7 -3 M90 55 l7 1" stroke="#ddd" stroke-width="1"/>`),
  lobo: M(`<ellipse cx="46" cy="60" rx="30" ry="17" fill="#5a5a63"/><path d="M30 48 q6 -12 12 -8 q-4 8 -2 10 z" fill="#5a5a63"/><ellipse cx="72" cy="46" rx="15" ry="12" fill="#5a5a63"/><path d="M64 34 l-4 -10 10 6 z M78 33 l2 -11 7 9 z" fill="#5a5a63"/><circle cx="76" cy="44" r="3" fill="#ffd23e"/><path d="M84 50 l9 3 -9 4 z" fill="#33333a"/><path d="M24 66 l-8 12 M44 74 v12 M64 72 l6 12" stroke="#5a5a63" stroke-width="7" stroke-linecap="round"/><path d="M18 62 q-10 0 -12 -10" stroke="#5a5a63" stroke-width="6" fill="none"/>`),
  kobold: M(`<ellipse cx="48" cy="40" rx="16" ry="14" fill="#a5573a"/><path d="M36 32 l-8 -8 12 2 z M60 32 l8 -8 -12 2 z" fill="#a5573a"/><ellipse cx="48" cy="50" rx="8" ry="4" fill="#c47a5a"/><circle cx="42" cy="38" r="3" fill="#ffd23e"/><circle cx="54" cy="38" r="3" fill="#ffd23e"/><ellipse cx="48" cy="66" rx="14" ry="16" fill="#5a3a2a"/><path d="M38 62 l-10 14 M58 62 l10 14" stroke="#a5573a" stroke-width="6" stroke-linecap="round"/><path d="M44 82 l-4 10 M52 82 l4 10" stroke="#a5573a" stroke-width="7" stroke-linecap="round"/>`),
  goblin: M(`<ellipse cx="48" cy="38" rx="18" ry="15" fill="#5a8a3c"/><path d="M32 34 l-16 -8 14 14 z M64 34 l16 -8 -14 14 z" fill="#5a8a3c"/><path d="M40 34 q-2 4 4 6 M56 34 q2 4 -4 6" stroke="#3a5a28" stroke-width="2" fill="none"/><circle cx="41" cy="36" r="3.5" fill="#f4d03f"/><circle cx="55" cy="36" r="3.5" fill="#f4d03f"/><circle cx="41" cy="36" r="1.5" fill="#111"/><circle cx="55" cy="36" r="1.5" fill="#111"/><path d="M44 48 q4 3 8 0" stroke="#2a3a1c" stroke-width="2.5" fill="none"/><path d="M44 50 l2 4 2 -4 z" fill="#eee"/><ellipse cx="48" cy="66" rx="15" ry="16" fill="#6b4a2a"/><path d="M36 64 l-12 12 M60 64 l14 -10" stroke="#5a8a3c" stroke-width="6" stroke-linecap="round"/><path d="M70 48 l8 22" stroke="#888" stroke-width="4" stroke-linecap="round"/>`),
  goblin_arqueiro: M(`<ellipse cx="48" cy="38" rx="17" ry="14" fill="#4a7a33"/><path d="M33 34 l-15 -8 13 13 z M63 34 l15 -8 -13 13 z" fill="#4a7a33"/><circle cx="42" cy="36" r="3.2" fill="#f4d03f"/><circle cx="42" cy="36" r="1.4" fill="#111"/><path d="M50 40 q6 2 10 -2" stroke="#2a3a1c" stroke-width="2" fill="none"/><path d="M34 26 q14 -10 28 0 l-2 8 q-12 -8 -24 0 z" fill="#3a4a2a"/><ellipse cx="48" cy="66" rx="14" ry="15" fill="#4a3a26"/><path d="M62 58 q16 -4 12 -22" stroke="#8a6a3a" stroke-width="4" fill="none"/><path d="M62 58 q16 -4 12 -22" stroke="#8a6a3a" stroke-width="4" fill="none" transform="rotate(180 68 47)"/><path d="M74 36 v22" stroke="#ddd" stroke-width="1.5"/>`),
  esqueleto: M(`<ellipse cx="48" cy="34" rx="15" ry="14" fill="#d8d2c0"/><circle cx="42" cy="32" r="4.5" fill="#1a1a1a"/><circle cx="54" cy="32" r="4.5" fill="#1a1a1a"/><circle cx="42" cy="32" r="1.5" fill="#7a2ee8" opacity=".8"/><circle cx="54" cy="32" r="1.5" fill="#7a2ee8" opacity=".8"/><path d="M46 40 l4 -3 4 3" stroke="#1a1a1a" stroke-width="2" fill="none"/><path d="M40 46 h16 M42 50 h12" stroke="#b8b2a0" stroke-width="2"/><path d="M40 58 q8 -6 16 0 l0 24 -16 0 z" fill="#d8d2c0" opacity=".9"/><path d="M40 62 h16 M40 68 h16 M40 74 h16" stroke="#a8a290" stroke-width="3"/><path d="M38 60 l-14 12 M58 60 l16 8" stroke="#d8d2c0" stroke-width="5" stroke-linecap="round"/><path d="M24 72 l-4 10 M74 68 l4 10" stroke="#d8d2c0" stroke-width="4"/>`),
  zumbi: M(`<ellipse cx="48" cy="36" rx="16" ry="15" fill="#7a8a5a"/><circle cx="41" cy="34" r="4" fill="#e8e8d8"/><circle cx="41" cy="34" r="1.6" fill="#5a1a1a"/><circle cx="55" cy="33" r="3" fill="#c8c8b8"/><path d="M42 44 q6 6 12 0" stroke="#4a1a1a" stroke-width="3" fill="none"/><path d="M36 24 q4 -6 8 -2 M56 22 q4 -4 6 0" stroke="#4a5a3a" stroke-width="3" fill="none"/><ellipse cx="48" cy="66" rx="16" ry="18" fill="#4a4438"/><path d="M34 60 l-16 16 M62 60 l18 6" stroke="#7a8a5a" stroke-width="7" stroke-linecap="round"/><path d="M18 76 l6 -4 M80 66 l-2 8" stroke="#7a8a5a" stroke-width="5" stroke-linecap="round"/><path d="M40 52 l6 6 8 -8" stroke="#5a4a3a" stroke-width="2" fill="none"/>`),
  bandido: M(`<path d="M30 30 q18 -14 36 0 l0 12 q-18 -8 -36 0 z" fill="#3a3230"/><ellipse cx="48" cy="42" rx="15" ry="13" fill="#c09a76"/><path d="M33 38 h30 v10 q-15 8 -30 0 z" fill="#2a2422"/><circle cx="41" cy="42" r="2.4" fill="#eee"/><circle cx="55" cy="42" r="2.4" fill="#eee"/><ellipse cx="48" cy="66" rx="16" ry="17" fill="#4a3f38"/><path d="M36 60 l-12 14 M60 58 l16 -14" stroke="#c09a76" stroke-width="6" stroke-linecap="round"/><path d="M72 40 l6 22" stroke="#9aa" stroke-width="4" stroke-linecap="round"/>`),
  cultista: M(`<path d="M30 86 q-4 -50 18 -62 q22 12 18 62 z" fill="#2e2438"/><path d="M36 42 q-4 -16 12 -24 q16 8 12 24 q-12 -6 -24 0 z" fill="#241c2e"/><ellipse cx="48" cy="36" rx="9" ry="8" fill="#12100e"/><circle cx="44" cy="35" r="2" fill="#c03a2a"/><circle cx="52" cy="35" r="2" fill="#c03a2a"/><path d="M40 58 q8 6 16 0 M38 66 q10 8 20 0" stroke="#5a4a7a" stroke-width="2" fill="none"/><circle cx="48" cy="74" r="5" fill="#8a2f3a"/><path d="M48 69 v10 M43 74 h10" stroke="#e8b04b" stroke-width="1.5"/>`),
  orc: M(`<ellipse cx="48" cy="38" rx="19" ry="16" fill="#6a7a4a"/><path d="M36 28 l-8 -8 12 0 z M60 28 l8 -8 -12 0 z" fill="#6a7a4a"/><circle cx="41" cy="36" r="3.6" fill="#e8c03a"/><circle cx="41" cy="36" r="1.6" fill="#111"/><circle cx="56" cy="36" r="3.6" fill="#e8c03a"/><circle cx="56" cy="36" r="1.6" fill="#111"/><path d="M40 48 q8 6 16 0" stroke="#3a4528" stroke-width="3" fill="none"/><path d="M40 46 l-3 8 6 -2 z M56 46 l3 8 -6 -2 z" fill="#e8dcc0"/><ellipse cx="48" cy="68" rx="18" ry="18" fill="#4a3a2a"/><path d="M32 62 l-14 12 M64 62 l14 -16" stroke="#6a7a4a" stroke-width="8" stroke-linecap="round"/><path d="M76 40 q4 -6 8 0 l2 22 -6 4 -6 -4 z" fill="#6a4a2a"/>`),
  gnoll: M(`<ellipse cx="48" cy="34" rx="15" ry="13" fill="#8a6a4a"/><path d="M36 26 l-6 -10 12 4 z M60 26 l6 -10 -12 4 z" fill="#8a6a4a"/><path d="M36 24 l-4 -6 8 3 z M60 24 l4 -6 -8 3 z" fill="#5a4530"/><ellipse cx="52" cy="40" rx="10" ry="7" fill="#6a5138"/><circle cx="43" cy="32" r="3" fill="#e8a03a"/><circle cx="55" cy="32" r="3" fill="#e8a03a"/><path d="M48 44 l6 2 -6 4 -6 -4 z" fill="#2a1e14"/><path d="M44 50 l2 4 M52 50 l2 4" stroke="#eee" stroke-width="2"/><ellipse cx="48" cy="66" rx="15" ry="18" fill="#5a4530"/><path d="M40 56 l-14 14 M58 54 l14 -8" stroke="#8a6a4a" stroke-width="6" stroke-linecap="round"/><path d="M30 30 q8 -4 12 0 M56 30 q8 -4 12 0" stroke="#3a2c1e" stroke-width="3" fill="none"/>`),
  aranha: M(`<g stroke="#3a3a42" stroke-width="5" stroke-linecap="round"><path d="M34 48 L12 34 M34 54 L8 52 M34 60 L12 70 M38 66 L22 84 M62 48 L84 34 M62 54 L88 52 M62 60 L84 70 M58 66 L74 84"/></g><ellipse cx="48" cy="52" rx="14" ry="12" fill="#3a3a42"/><ellipse cx="48" cy="66" rx="18" ry="14" fill="#2e2e36"/><circle cx="40" cy="46" r="3.4" fill="#e83a3a"/><circle cx="48" cy="44" r="4" fill="#e83a3a"/><circle cx="56" cy="46" r="3.4" fill="#e83a3a"/><circle cx="40" cy="46" r="1.2" fill="#fff"/><circle cx="48" cy="44" r="1.4" fill="#fff"/><circle cx="56" cy="46" r="1.2" fill="#fff"/><path d="M42 58 l-2 8 M54 58 l2 8" stroke="#ddd" stroke-width="3"/>`),
  bugbear: M(`<ellipse cx="48" cy="36" rx="17" ry="15" fill="#7a5a3a"/><path d="M34 28 l-8 -6 12 -2 z M62 28 l8 -6 -12 -2 z" fill="#7a5a3a"/><circle cx="42" cy="34" r="3.4" fill="#f4c03a"/><circle cx="42" cy="34" r="1.5" fill="#111"/><circle cx="55" cy="34" r="3.4" fill="#f4c03a"/><circle cx="55" cy="34" r="1.5" fill="#111"/><path d="M42 46 q6 6 12 0" stroke="#3a2a1a" stroke-width="3" fill="none"/><ellipse cx="48" cy="68" rx="20" ry="19" fill="#6a4a2e"/><path d="M30 62 l-16 14 M66 60 l18 -18" stroke="#7a5a3a" stroke-width="9" stroke-linecap="round"/><path d="M80 30 l4 24" stroke="#5a5a5a" stroke-width="5" stroke-linecap="round"/><circle cx="82" cy="28" r="7" fill="#8a8a8a"/>`),
  ogro: M(`<ellipse cx="48" cy="34" rx="18" ry="15" fill="#a88a6a"/><circle cx="41" cy="32" r="3" fill="#e8d8a0"/><circle cx="41" cy="32" r="1.4" fill="#111"/><circle cx="55" cy="32" r="3" fill="#e8d8a0"/><circle cx="55" cy="32" r="1.4" fill="#111"/><ellipse cx="48" cy="42" rx="6" ry="4" fill="#8a6a4a"/><path d="M42 50 q6 4 12 0" stroke="#5a4a34" stroke-width="3" fill="none"/><ellipse cx="48" cy="70" rx="24" ry="20" fill="#8a6a4a"/><ellipse cx="48" cy="74" rx="16" ry="13" fill="#b89a76"/><path d="M26 62 l-16 10 M70 60 l18 -14" stroke="#a88a6a" stroke-width="10" stroke-linecap="round"/><path d="M84 32 q6 -4 10 0 l2 26 -7 5 -7 -5 z" fill="#5a4630"/>`),
  necromante: M(`<path d="M30 86 q-4 -52 18 -64 q22 12 18 64 z" fill="#1e2a1e"/><path d="M34 44 q-6 -18 14 -26 q20 8 14 26 q-14 -8 -28 0 z" fill="#16211a"/><ellipse cx="48" cy="36" rx="10" ry="9" fill="#c8d8b8" opacity=".9"/><circle cx="44" cy="34" r="2.6" fill="#3a7a4a"/><circle cx="52" cy="34" r="2.6" fill="#3a7a4a"/><path d="M44 42 q4 4 8 0" stroke="#4a5a44" stroke-width="2" fill="none"/><path d="M40 60 q8 6 16 0" stroke="#3a5a40" stroke-width="2" fill="none"/><path d="M64 58 l14 -20" stroke="#7a6a4a" stroke-width="5" stroke-linecap="round"/><circle cx="80" cy="34" r="6" fill="#d8d2c0"/><circle cx="78" cy="33" r="1.6" fill="#111"/><circle cx="82" cy="33" r="1.6" fill="#111"/><path d="M44 76 h8 l-2 8 -4 0 z" fill="#3a5a40"/>`),
  minotauro: M(`<ellipse cx="48" cy="36" rx="19" ry="16" fill="#7a4a34"/><path d="M34 28 q-16 -14 -24 -4 q10 -2 14 10 z M62 28 q16 -14 24 -4 q-10 -2 -14 10 z" fill="#d8cfc0"/><ellipse cx="50" cy="44" rx="10" ry="8" fill="#a06a4a"/><circle cx="46" cy="46" r="1.8" fill="#2a1a10"/><circle cx="54" cy="46" r="1.8" fill="#2a1a10"/><circle cx="40" cy="32" r="3.6" fill="#c03a2a"/><circle cx="58" cy="32" r="3.6" fill="#c03a2a"/><ellipse cx="48" cy="70" rx="22" ry="18" fill="#6a4430"/><path d="M28 64 l-16 8 M68 62 l16 -12" stroke="#7a4a34" stroke-width="10" stroke-linecap="round"/><path d="M82 36 l6 26" stroke="#6a5a3a" stroke-width="6" stroke-linecap="round"/>`),
  troll: M(`<ellipse cx="48" cy="34" rx="15" ry="16" fill="#5a7a4a"/><circle cx="42" cy="30" r="3" fill="#e8e03a"/><circle cx="42" cy="30" r="1.4" fill="#111"/><circle cx="54" cy="30" r="3" fill="#e8e03a"/><circle cx="54" cy="30" r="1.4" fill="#111"/><path d="M44 46 q4 -6 8 0 q-4 8 -8 0" fill="#3a5a34"/><path d="M40 50 q8 8 16 0" stroke="#2a3a24" stroke-width="3" fill="none"/><path d="M42 52 l2 5 2 -5 z M52 52 l2 5 2 -5 z" fill="#e8dcc0"/><path d="M36 20 q-6 -8 -2 -12 M60 20 q6 -8 2 -12" stroke="#4a6a40" stroke-width="4" fill="none"/><ellipse cx="48" cy="66" rx="17" ry="22" fill="#4a6a40"/><path d="M34 60 l-18 18 M62 58 l20 10" stroke="#5a7a4a" stroke-width="8" stroke-linecap="round"/><path d="M16 78 l-4 6 M20 78 l-2 6 M82 68 l4 6 M78 70 l2 6" stroke="#3a5a34" stroke-width="3" stroke-linecap="round"/>`),
  dragao: M(`<path d="M10 30 q-8 -18 8 -26 q-2 12 8 16 z" fill="#8a2620"/><path d="M20 40 q-14 -16 -4 -30" stroke="#b8402f" stroke-width="7" fill="none"/><ellipse cx="50" cy="60" rx="26" ry="18" fill="#a83226"/><path d="M30 52 q-16 -8 -22 -26 q20 2 30 16 z" fill="#8a2620"/><path d="M30 52 q-16 -8 -22 -26" stroke="#e07a3a" stroke-width="2" fill="none"/><ellipse cx="70" cy="42" rx="16" ry="12" fill="#a83226"/><path d="M62 32 l-6 -12 12 6 z M76 30 l2 -13 8 11 z" fill="#d8cfc0"/><circle cx="74" cy="40" r="3.6" fill="#f4b03a"/><circle cx="74" cy="40" r="1.6" fill="#111"/><ellipse cx="84" cy="48" rx="6" ry="4" fill="#8a2620"/><circle cx="86" cy="47" r="1.4" fill="#111"/><path d="M78 54 q6 4 12 0" stroke="#5a1a14" stroke-width="2.5" fill="none"/><path d="M80 54 l2 5 3 -5 z" fill="#eee"/><path d="M40 66 l-8 16 M56 72 l-4 14 M66 70 l8 12" stroke="#a83226" stroke-width="7" stroke-linecap="round"/><path d="M34 74 q-16 8 -20 22" stroke="#8a2620" stroke-width="6" fill="none"/><path d="M14 96 q6 -8 14 -10" stroke="#e07a3a" stroke-width="2" fill="none"/><path d="M36 44 q14 -4 24 2" stroke="#e07a3a" stroke-width="2" fill="none" opacity=".6"/>`),
  mimico: M(`<path d="M22 40 h52 v34 q0 8 -8 8 H30 q-8 0 -8 -8 z" fill="#6a4a2a"/><path d="M22 40 h52 l-4 -14 H26 z" fill="#7a5633"/><path d="M22 40 h52" stroke="#4a321c" stroke-width="3"/><path d="M26 44 h44 M26 50 h44" stroke="#4a321c" stroke-width="2"/><rect x="42" y="44" width="12" height="10" rx="2" fill="#c8a03a"/><path d="M24 44 q24 -6 48 0" stroke="#3a2410" stroke-width="2" fill="none"/><path d="M26 56 q22 -4 44 0" stroke="#e83a3a" stroke-width="6" opacity=".8"/><path d="M28 54 l3 6 M40 53 l3 7 M52 53 l3 7 M64 53 l3 7" stroke="#eee" stroke-width="3"/>`),
  aldeao: M(`<ellipse cx="48" cy="36" rx="14" ry="13" fill="#d8b28a"/><path d="M34 30 q14 -12 28 0 l-2 6 q-12 -8 -24 0 z" fill="#6a5a3a"/><circle cx="43" cy="36" r="2.4" fill="#3a2e1e"/><circle cx="53" cy="36" r="2.4" fill="#3a2e1e"/><path d="M43 44 q5 3 10 0" stroke="#8a6a4a" stroke-width="2" fill="none"/><ellipse cx="48" cy="66" rx="15" ry="18" fill="#5a6a4a"/><path d="M36 60 l-10 14 M60 60 l10 14" stroke="#d8b28a" stroke-width="6" stroke-linecap="round"/>`),
  guarda: M(`<ellipse cx="48" cy="36" rx="14" ry="13" fill="#d8b28a"/><path d="M34 30 q14 -14 28 0 l0 10 -4 2 q4 -12 -10 -14 q-14 2 -10 14 l-4 -2 z" fill="#8a93a0"/><circle cx="43" cy="36" r="2.4" fill="#222"/><circle cx="53" cy="36" r="2.4" fill="#222"/><ellipse cx="48" cy="66" rx="16" ry="18" fill="#4a5666"/><path d="M36 60 l-12 12 M60 58 l14 -14" stroke="#d8b28a" stroke-width="6" stroke-linecap="round"/><path d="M74 30 l3 26" stroke="#7a6a4a" stroke-width="4"/><path d="M70 30 l8 -6 -1 12 z" fill="#9aa3b0"/>`),
  mercador: M(`<ellipse cx="48" cy="36" rx="14" ry="13" fill="#e0b890"/><path d="M36 26 q12 -10 24 0 l0 6 q-12 -8 -24 0 z" fill="#7a3a2a"/><circle cx="43" cy="36" r="2.4" fill="#3a2e1e"/><circle cx="53" cy="36" r="2.4" fill="#3a2e1e"/><path d="M42 44 q6 5 12 0" stroke="#8a5a3a" stroke-width="2.5" fill="none"/><path d="M40 46 l8 4 8 -4" stroke="#8a5a3a" stroke-width="3" fill="none"/><ellipse cx="48" cy="66" rx="17" ry="18" fill="#6a4a7a"/><path d="M34 58 q-8 8 -12 16 M62 56 q10 4 14 10" stroke="#e0b890" stroke-width="6" stroke-linecap="round"/><circle cx="48" cy="60" r="4" fill="#e8c03a"/><path d="M40 70 q8 4 16 0" stroke="#e8c03a" stroke-width="2" fill="none"/>`),
  pc: '',
};

export function monsterUri(id: string): string {
  const key = `mon:${id}`;
  let u = cache.get(key);
  if (!u) {
    u = uri(MONSTER_SVGS[id] ?? MONSTER_SVGS.goblin);
    cache.set(key, u);
  }
  return u;
}
export function monsterImage(id: string): HTMLImageElement {
  return svgImage(`mon:${id}`, MONSTER_SVGS[id] ?? MONSTER_SVGS.goblin);
}

// ---------- props (objetos de cenário) ----------
const P = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">${body}</svg>`;

export const PROP_SVGS: Record<string, string> = {
  bau: P(`<rect x="6" y="16" width="36" height="24" rx="3" fill="#6a4a2a"/><path d="M6 22 q18 -14 36 0 v6 H6 z" fill="#7a5633"/><rect x="6" y="28" width="36" height="4" fill="#4a321c"/><rect x="21" y="26" width="6" height="8" rx="1" fill="#c8a03a"/><rect x="6" y="16" width="4" height="24" fill="#8a6a3a" opacity=".5"/>`),
  barril: P(`<ellipse cx="24" cy="12" rx="12" ry="4" fill="#7a5633"/><path d="M12 12 v22 q0 6 12 6 q12 0 12 -6 v-22 q0 4 -12 4 q-12 0 -12 -4 z" fill="#6a4a2a"/><path d="M13 20 h22 M13 30 h22" stroke="#4a321c" stroke-width="2.5"/><path d="M18 12 v26 M30 12 v26" stroke="#8a6a3a" stroke-width="1.5" opacity=".6"/>`),
  mesa: P(`<rect x="4" y="18" width="40" height="6" rx="2" fill="#7a5633"/><rect x="8" y="24" width="4" height="16" fill="#5a3f24"/><rect x="36" y="24" width="4" height="16" fill="#5a3f24"/><rect x="4" y="18" width="40" height="2" fill="#9a7444"/><ellipse cx="18" cy="20" rx="5" ry="2" fill="#c8b090"/><circle cx="32" cy="20" r="3" fill="#8a2f2f"/>`),
  estante: P(`<rect x="8" y="4" width="32" height="40" rx="2" fill="#5a3f24"/><rect x="11" y="7" width="26" height="9" fill="#4a321c"/><rect x="11" y="19" width="26" height="9" fill="#4a321c"/><rect x="11" y="31" width="26" height="9" fill="#4a321c"/><g><rect x="13" y="8" width="4" height="7" fill="#8a2f3a"/><rect x="18" y="8" width="3" height="7" fill="#2f5a8a"/><rect x="22" y="8" width="5" height="7" fill="#3a7a4a"/><rect x="28" y="8" width="3" height="7" fill="#8a6a2a"/><rect x="13" y="20" width="5" height="7" fill="#5a3a7a"/><rect x="19" y="20" width="3" height="7" fill="#8a2f3a"/><rect x="24" y="20" width="4" height="7" fill="#3a6a5a"/><rect x="13" y="32" width="3" height="7" fill="#7a5a2a"/><rect x="17" y="32" width="4" height="7" fill="#4a5a8a"/><rect x="22" y="32" width="3" height="7" fill="#8a3a3a"/></g>`),
  altar: P(`<rect x="10" y="26" width="28" height="16" rx="2" fill="#5a5a66"/><rect x="14" y="18" width="20" height="8" fill="#6a6a76"/><path d="M24 8 l4 6 -4 6 -4 -6 z" fill="#a070ff"/><circle cx="24" cy="13" r="8" fill="#a070ff" opacity=".25"/><path d="M14 26 h20" stroke="#3a3a44" stroke-width="2"/>`),
  fonte: P(`<ellipse cx="24" cy="34" rx="18" ry="8" fill="#5a6a78"/><ellipse cx="24" cy="32" rx="15" ry="6" fill="#4a8ab0"/><ellipse cx="24" cy="31" rx="10" ry="4" fill="#6ab0d8"/><rect x="21" y="14" width="6" height="14" fill="#6a6a76"/><path d="M24 10 q-8 8 -6 14 M24 10 q8 8 6 14 M24 10 v14" stroke="#6ab0d8" stroke-width="2.5" fill="none" opacity=".8"/>`),
  estatua: P(`<rect x="12" y="36" width="24" height="8" fill="#4a4a54"/><rect x="16" y="30" width="16" height="6" fill="#5a5a64"/><path d="M20 30 q0 -18 4 -22 q4 4 4 22 z" fill="#7a7a84"/><circle cx="24" cy="8" r="4" fill="#7a7a84"/><path d="M18 16 l-6 8 M30 16 l6 8" stroke="#7a7a84" stroke-width="3"/>`),
  braseiro: P(`<path d="M14 22 h20 l-3 14 h-14 z" fill="#4a4a54"/><path d="M20 36 v8 M28 36 v8 M24 36 v8" stroke="#3a3a44" stroke-width="3"/><path d="M24 6 q8 8 4 14 q-2 -4 -6 -6 q4 6 0 10 q-6 -4 -4 -12 q2 -4 6 -6 z" fill="#ff9a3c"/><path d="M24 12 q4 4 2 8 q-2 -2 -4 -3 q2 3 0 6 q-4 -3 -2 -8 q1 -3 4 -3 z" fill="#ffd23e"/>`),
  tocha: P(`<rect x="21" y="18" width="6" height="24" rx="2" fill="#6a4a2a"/><path d="M24 4 q7 7 3.5 13 q-1.5 -3 -4.5 -5 q3.5 5 0 9 q-5 -3.5 -3.5 -10 q1.5 -4.5 4.5 -7 z" fill="#ff9a3c"/><path d="M24 9 q3.5 3.5 2 7 q-1 -1.5 -2.5 -2.5 q1.5 2.5 0 4.5 q-3 -2.5 -2 -6.5 q1 -2.5 2.5 -2.5 z" fill="#ffd23e"/>`),
  ossos: P(`<g stroke="#c8c2b0" stroke-width="4" stroke-linecap="round"><path d="M10 34 l14 -10 M14 26 l2 4 M20 22 l2 4"/><path d="M30 40 l12 -8 M32 30 l4 4 M38 26 l4 4"/></g><circle cx="16" cy="36" r="5" fill="#d8d2c0"/><circle cx="14" cy="35" r="1.4" fill="#333"/><circle cx="18" cy="35" r="1.4" fill="#333"/><path d="M30 14 q6 -6 12 0" stroke="#c8c2b0" stroke-width="3" fill="none"/>`),
  entulho: P(`<circle cx="14" cy="36" r="6" fill="#4a4a52"/><circle cx="26" cy="32" r="8" fill="#55555e"/><circle cx="36" cy="38" r="5" fill="#42424a"/><circle cx="22" cy="42" r="4" fill="#3d3d44"/>`),
  sangue: P(`<ellipse cx="24" cy="34" rx="14" ry="6" fill="#6e1a1a" opacity=".85"/><circle cx="14" cy="28" r="2.5" fill="#6e1a1a"/><circle cx="34" cy="26" r="2" fill="#6e1a1a"/><circle cx="38" cy="34" r="1.6" fill="#5a1414"/>`),
  fogueira: P(`<g stroke="#5a3f24" stroke-width="4"><path d="M14 40 l20 -8 M34 40 l-20 -8"/></g><path d="M24 10 q10 10 5 20 q-3 -6 -8 -8 q6 8 1 14 q-8 -6 -5 -16 q2 -7 7 -10 z" fill="#ff8a2a"/><path d="M24 17 q5 5 2.5 11 q-1.5 -3 -4 -4.5 q3 4.5 0 8 q-4.5 -4 -3 -9.5 q1.2 -4.2 4.5 -5.5 z" fill="#ffd23e"/><ellipse cx="24" cy="42" rx="14" ry="3" fill="#2a2a30"/>`),
  cama: P(`<rect x="6" y="18" width="36" height="18" rx="3" fill="#6a4a2a"/><rect x="8" y="20" width="32" height="14" rx="2" fill="#8a2f3a"/><rect x="8" y="20" width="10" height="14" rx="2" fill="#d8cfc0"/><rect x="6" y="36" width="36" height="4" fill="#4a321c"/>`),
  caixote: P(`<rect x="8" y="12" width="32" height="30" fill="#6a4a2a"/><path d="M8 12 l32 30 M40 12 l-32 30" stroke="#4a321c" stroke-width="3"/><rect x="8" y="12" width="32" height="30" fill="none" stroke="#4a321c" stroke-width="2.5"/>`),
  trono: P(`<rect x="14" y="8" width="20" height="30" rx="3" fill="#4a3a5a"/><path d="M14 8 l4 -4 3 4 3 -4 3 4 3 -4 4 4 z" fill="#e8c03a"/><rect x="10" y="30" width="28" height="10" rx="2" fill="#3a2c48"/><rect x="12" y="40" width="24" height="4" fill="#2a2038"/>`),
  teia: P(`<g stroke="#c8c8d0" stroke-width="1.5" fill="none" opacity=".85"><path d="M4 4 q20 20 0 40 M4 4 q20 4 40 0 M4 4 q12 16 24 22"/><path d="M4 18 q10 2 22 6 M18 4 q4 12 8 24 M4 30 q12 4 16 8"/></g>`),
  cogumelo: P(`<path d="M14 26 q0 -12 10 -12 q10 0 10 12 z" fill="#4ac8a0"/><circle cx="20" cy="21" r="2" fill="#b0ffe8"/><circle cx="28" cy="19" r="1.6" fill="#b0ffe8"/><rect x="21" y="26" width="6" height="10" rx="2" fill="#d8f0e0"/><path d="M30 32 q0 -8 7 -8 q7 0 7 8 z" fill="#3ab890"/><rect x="35" y="32" width="4" height="7" rx="1.5" fill="#d8f0e0"/>`),
  pedra: P(`<ellipse cx="24" cy="32" rx="16" ry="10" fill="#55555e"/><ellipse cx="20" cy="28" rx="8" ry="5" fill="#6a6a74"/><ellipse cx="32" cy="30" rx="6" ry="4" fill="#61616a"/>`),
  arbusto: P(`<circle cx="16" cy="30" r="9" fill="#2e5a2e"/><circle cx="28" cy="26" r="11" fill="#3a6a34"/><circle cx="34" cy="32" r="8" fill="#2e5a2e"/><circle cx="26" cy="24" r="2" fill="#c84a6a"/><circle cx="34" cy="30" r="2" fill="#c84a6a"/>`),
  luz: P(`<circle cx="24" cy="24" r="6" fill="#fff2c0"/><circle cx="24" cy="24" r="12" fill="#fff2c0" opacity=".3"/><circle cx="24" cy="24" r="18" fill="#fff2c0" opacity=".12"/>`),
  balcao: P(`<rect x="4" y="14" width="40" height="8" rx="2" fill="#7a5633"/><rect x="6" y="22" width="36" height="20" fill="#5a3f24"/><path d="M6 22 h36" stroke="#4a321c" stroke-width="2"/><circle cx="16" cy="18" r="3" fill="#8a5a2a"/><rect x="28" y="15" width="8" height="6" rx="1" fill="#c8b090"/>`),
  // natureza
  arvore: P(`<rect x="21" y="30" width="6" height="14" fill="#4a3520"/><circle cx="24" cy="16" r="14" fill="#1f3a1c"/><circle cx="15" cy="22" r="9" fill="#2c4a26"/><circle cx="33" cy="22" r="9" fill="#2c4a26"/><circle cx="24" cy="12" r="8" fill="#3a5a30" opacity=".7"/><circle cx="16" cy="14" r="2" fill="#c84a6a"/><circle cx="33" cy="18" r="2" fill="#c84a6a"/>`),
  pinheiro: P(`<path d="M24 4 L36 20 H30 L38 30 H10 L18 20 H12 z" fill="#1e3a22"/><path d="M24 4 L36 20 H30 L38 30 H10 L18 20 H12 z" fill="none" stroke="#2c4a26" stroke-width="1"/><rect x="21" y="30" width="6" height="10" fill="#4a3520"/><path d="M24 4 L33 16 M24 4 L15 16" stroke="#3a6a3a" stroke-width="1.5" opacity=".6"/>`),
  'arvore-morta': P(`<path d="M22 44 L23 26 L16 14 M23 30 L32 20 M23 22 L28 12 M23 26 L14 22 M25 34 L34 30" stroke="#4a3a28" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M16 14 l-4 -4 M28 12 l2 -5 M14 22 l-6 -2 M34 30 l6 -2" stroke="#4a3a28" stroke-width="2.5" fill="none" stroke-linecap="round"/>`),
  tronco: P(`<path d="M8 26 h30 q4 0 4 6 q0 6 -4 6 h-30 z" fill="#5a4028"/><ellipse cx="10" cy="32" rx="5" ry="6" fill="#7a5a38"/><ellipse cx="10" cy="32" rx="2.5" ry="3" fill="#4a321c"/><path d="M16 28 h20 M16 34 h20" stroke="#4a321c" stroke-width="1.5"/><path d="M30 26 l4 -6 M34 28 l6 -4" stroke="#4a3a28" stroke-width="3"/>`),
  'cogumelo-g': P(`<path d="M8 22 q0 -14 16 -14 q16 0 16 14 z" fill="#8a3a5a"/><circle cx="18" cy="16" r="3" fill="#ffb0d0"/><circle cx="30" cy="13" r="2.4" fill="#ffb0d0"/><path d="M19 22 h10 l2 18 h-14 z" fill="#d8cfc0"/><path d="M19 22 h10" stroke="#a89880" stroke-width="2"/><ellipse cx="24" cy="22" rx="16" ry="3" fill="#b0ffe8" opacity=".25"/>`),
  jardim: P(`<ellipse cx="24" cy="34" rx="18" ry="8" fill="#2e4526"/><g><circle cx="14" cy="30" r="3" fill="#e85a8a"/><circle cx="22" cy="27" r="3" fill="#ffd23e"/><circle cx="30" cy="30" r="3" fill="#8a5ae8"/><circle cx="36" cy="34" r="2.5" fill="#e85a5a"/><circle cx="18" cy="35" r="2.5" fill="#5ad0ff"/></g><g stroke="#3a6a30" stroke-width="1.5"><path d="M14 33 v6 M22 30 v6 M30 33 v6 M36 36 v5 M18 37 v5"/></g>`),
  // ossadas e cripta
  ossada: P(`<path d="M8 38 q4 -18 8 -22 M18 38 q4 -16 8 -20 M28 38 q4 -14 8 -18 M38 38 q2 -10 4 -14" stroke="#d8d2c0" stroke-width="3.5" fill="none"/><path d="M6 38 h36" stroke="#c8c2b0" stroke-width="4"/><ellipse cx="36" cy="12" rx="6" ry="5" fill="#d8d2c0"/><circle cx="34" cy="11" r="1.6" fill="#333"/><circle cx="39" cy="11" r="1.6" fill="#333"/><path d="M36 16 l-4 4" stroke="#c8c2b0" stroke-width="3"/>`),
  cranio: P(`<ellipse cx="24" cy="22" rx="15" ry="13" fill="#d8d2c0"/><path d="M14 30 h20 v8 q-10 4 -20 0 z" fill="#c8c2b0"/><ellipse cx="18" cy="21" rx="4.5" ry="5" fill="#16161e"/><ellipse cx="30" cy="21" rx="4.5" ry="5" fill="#16161e"/><circle cx="18" cy="20" r="1.4" fill="#c03a2a"/><circle cx="30" cy="20" r="1.4" fill="#c03a2a"/><path d="M24 26 l-2 4 h4 z" fill="#16161e"/><path d="M18 34 v5 M24 35 v5 M30 34 v5" stroke="#a8a290" stroke-width="2.5"/>`),
  tumulo: P(`<path d="M14 40 v-22 q0 -6 10 -6 q10 0 10 6 v22 z" fill="#6a6a74"/><path d="M18 18 h12 M20 24 h8 M20 30 h8" stroke="#4a4a54" stroke-width="2"/><path d="M24 12 v6 M21 15 h6" stroke="#4a4a54" stroke-width="2"/><path d="M8 40 h32" stroke="#55555e" stroke-width="4"/><path d="M12 40 q2 -6 4 0 M32 40 q2 -6 4 0" stroke="#3a5a30" stroke-width="2" fill="none"/>`),
  caixao: P(`<path d="M10 16 l4 -6 h20 l4 6 v22 l-4 6 h-20 l-4 -6 z" fill="#5a4a38"/><path d="M10 16 l4 -6 h20 l4 6" stroke="#8a7444" stroke-width="2" fill="none"/><rect x="20" y="18" width="8" height="12" rx="1" fill="#c8a03a"/><path d="M10 40 l4 4 h20 l4 -4" stroke="#3a2e1e" stroke-width="2" fill="none"/><path d="M16 16 v22 M32 16 v22" stroke="#4a3a28" stroke-width="1.5"/>`),
  gaiola: P(`<ellipse cx="24" cy="10" rx="12" ry="4" fill="none" stroke="#5a5a64" stroke-width="2.5"/><path d="M12 10 v26 M18 11 v27 M24 11 v27 M30 11 v27 M36 10 v26" stroke="#5a5a64" stroke-width="2.5"/><ellipse cx="24" cy="37" rx="12" ry="4" fill="none" stroke="#5a5a64" stroke-width="2.5"/><circle cx="24" cy="8" r="3" fill="none" stroke="#5a5a64" stroke-width="2"/>`),
  correntes: P(`<g stroke="#6a6a74" stroke-width="2.5" fill="none"><path d="M12 4 v12 M36 4 v12"/><rect x="9" y="16" width="6" height="8" rx="3"/><rect x="33" y="16" width="6" height="8" rx="3"/><path d="M15 20 q9 6 18 0"/></g><circle cx="15" cy="30" r="4" fill="none" stroke="#6a6a74" stroke-width="2.5"/><circle cx="33" cy="30" r="4" fill="none" stroke="#6a6a74" stroke-width="2.5"/>`),
  poco: P(`<ellipse cx="24" cy="30" rx="16" ry="9" fill="#5a5a64"/><ellipse cx="24" cy="28" rx="13" ry="6.5" fill="#101418"/><path d="M12 26 v-14 M36 26 v-14" stroke="#6a4a2a" stroke-width="3"/><path d="M10 14 h28 l-4 -8 h-20 z" fill="#7a5633"/><path d="M24 14 v8" stroke="#3a3a44" stroke-width="2"/><rect x="21" y="22" width="6" height="5" fill="#6a4a2a"/>`),
  alavanca: P(`<rect x="16" y="34" width="16" height="6" rx="2" fill="#5a5a64"/><path d="M24 34 L30 14" stroke="#8a6a3a" stroke-width="4"/><circle cx="30" cy="13" r="4" fill="#c03a2a"/><circle cx="24" cy="34" r="3" fill="#3a3a44"/>`),
  armadilha: P(`<ellipse cx="24" cy="36" rx="18" ry="6" fill="#1e1e24"/><g fill="#a8a290"><path d="M10 38 l4 -16 3 16 z"/><path d="M18 38 l4 -18 3 18 z"/><path d="M26 38 l4 -15 3 15 z"/><path d="M34 38 l4 -17 3 17 z"/></g><g fill="#e8e8e0" opacity=".6"><path d="M13.5 24 l.5 -2 .5 2 z M21.5 22 l.5 -2 .5 2 z M29.5 25 l.5 -2 .5 2 z M37.5 23 l.5 -2 .5 2 z"/></g>`),
  // castelo e acampamento
  estandarte: P(`<rect x="22" y="4" width="4" height="38" fill="#4a321c"/><circle cx="24" cy="5" r="3" fill="#c8a03a"/><path d="M26 8 h14 l-3 8 3 8 h-14 z" fill="#8a2f3a"/><path d="M28 12 h9 M28 16 h9 M28 20 h9" stroke="#e8c03a" stroke-width="1.5"/>`),
  lareira: P(`<path d="M8 44 v-26 q0 -8 16 -8 q16 0 16 8 v26 z" fill="#4a4a54"/><path d="M13 44 v-20 q0 -6 11 -6 q11 0 11 6 v20 z" fill="#16161e"/><path d="M24 22 q7 7 3.5 13 q-1.5 -3 -4 -4.5 q3 4.5 0 8.5 q-5 -3.5 -3.5 -10 q1.5 -4.5 4 -7 z" fill="#ff9a3c"/><path d="M24 27 q3 3 1.5 6.5 q-3 -2 -1.5 -6.5 z" fill="#ffd23e"/><path d="M15 40 l18 -4" stroke="#5a3f24" stroke-width="3"/>`),
  bigorna: P(`<path d="M12 20 h16 l8 -6 v8 l-8 2 z" fill="#6a6a74"/><rect x="16" y="20" width="12" height="14" fill="#55555e"/><path d="M12 34 h20 v6 h-20 z" fill="#4a4a54"/><rect x="4" y="40" width="40" height="4" rx="1" fill="#3a3a44"/>`),
  carroca: P(`<rect x="8" y="16" width="28" height="14" rx="2" fill="#6a4a2a"/><path d="M8 18 h28 M8 24 h28" stroke="#4a321c" stroke-width="1.5"/><circle cx="16" cy="34" r="7" fill="#3a2e1e" stroke="#6a4a2a" stroke-width="3"/><circle cx="34" cy="34" r="7" fill="#3a2e1e" stroke="#6a4a2a" stroke-width="3"/><path d="M36 20 l8 -4" stroke="#5a4028" stroke-width="3"/><path d="M12 16 l-4 -8 h8 l2 8" fill="#8a6238"/>`),
  'pilha-ouro': P(`<ellipse cx="24" cy="36" rx="17" ry="7" fill="#8a6a1a"/><ellipse cx="24" cy="32" rx="13" ry="7" fill="#c8a03a"/><ellipse cx="24" cy="28" rx="8" ry="5" fill="#e8c03a"/><g fill="#ffd65a"><circle cx="16" cy="32" r="2"/><circle cx="24" cy="34" r="2"/><circle cx="32" cy="31" r="2"/><circle cx="20" cy="28" r="1.8"/><circle cx="28" cy="27" r="1.8"/></g><path d="M30 16 l6 3 -2 4 -6 -3 z" fill="#5a8ab0"/><circle cx="14" cy="22" r="3" fill="#a8382a"/>`),
  atril: P(`<path d="M14 10 l10 4 10 -4 v14 l-10 -4 -10 4 z" fill="#8a6a3a"/><path d="M15 12 l8 3 v10 l-8 -3 z M33 12 l-8 3 v10 l8 -3 z" fill="#e8dcc0"/><path d="M24 24 l-4 18 h8 z" fill="#5a3f24"/><path d="M14 42 h20" stroke="#4a321c" stroke-width="4"/>`),
  barraca: P(`<path d="M6 40 L24 8 L42 40 z" fill="#6a5a3a"/><path d="M24 8 L42 40 h-8 L24 16 z" fill="#7a6a48"/><path d="M20 40 L24 26 L28 40 z" fill="#16161e"/><path d="M6 40 h36" stroke="#4a3a24" stroke-width="2.5"/><path d="M24 8 l0 -4 M24 4 l8 2 -8 2" stroke="#8a2f3a" stroke-width="1.5" fill="#a8382a"/>`),
  sino: P(`<path d="M10 8 h28" stroke="#4a321c" stroke-width="4"/><path d="M24 8 v4" stroke="#4a321c" stroke-width="3"/><path d="M16 30 q0 -16 8 -16 q8 0 8 16 l3 4 h-22 z" fill="#c8a03a"/><circle cx="24" cy="36" r="3" fill="#8a6a1a"/><path d="M16 30 h16" stroke="#8a6a1a" stroke-width="1.5"/><path d="M10 8 v-4 M38 8 v-4" stroke="#4a321c" stroke-width="4"/>`),
  // arcano
  circulo: P(`<circle cx="24" cy="26" r="16" fill="none" stroke="#a070ff" stroke-width="2"/><circle cx="24" cy="26" r="10" fill="none" stroke="#a070ff" stroke-width="1.5"/><path d="M24 10 v6 M24 36 v6 M8 26 h6 M34 26 h6" stroke="#a070ff" stroke-width="1.5"/><path d="M15 17 l14 18 M33 17 l-14 18" stroke="#a070ff" stroke-width="1.5" opacity=".7"/><circle cx="24" cy="26" r="3" fill="#c8a0ff" opacity=".8"/>`),
  portal: P(`<path d="M12 42 v-22 q0 -10 12 -10 q12 0 12 10 v22" fill="none" stroke="#7a5ae8" stroke-width="3"/><ellipse cx="24" cy="26" rx="8" ry="14" fill="#2a1a55"/><ellipse cx="24" cy="26" rx="4" ry="8" fill="#7a5ae8" opacity=".7"/><path d="M8 42 h32" stroke="#5a4a8a" stroke-width="3"/>`),
  cristal: P(`<path d="M24 6 l6 12 -3 18 h-6 l-3 -18 z" fill="#70d0ff"/><path d="M24 6 l6 12 h-6 z M18 18 l3 18 h3 l-3 -18" fill="#b0e8ff" opacity=".7"/><path d="M12 28 l4 6 -2 8 h-4 l-2 -8 z M36 28 l-4 6 2 8 h4 l2 -8 z" fill="#70d0ff" opacity=".8"/><ellipse cx="24" cy="24" rx="16" ry="14" fill="#70d0ff" opacity=".12"/>`),
};

export function propImage(kind: string): HTMLImageElement {
  return svgImage(`prop:${kind}`, PROP_SVGS[kind] ?? PROP_SVGS.pedra);
}
export function propUri(kind: string): string {
  const key = `propu:${kind}`;
  let u = cache.get(key);
  if (!u) { u = uri(PROP_SVGS[kind] ?? PROP_SVGS.pedra); cache.set(key, u); }
  return u;
}

// ---------- ícones de magias e truques ----------
const I = (g: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="10" fill="#16161e"/>${g}</svg>`;

const SPELL_ICONS: Record<string, string> = {
  'Mísseis Mágicos': I(`<path d="M8 36 l11 -9 M18 40 l11 -9 M28 44 l11 -9" stroke="#b9a6ff" stroke-width="3"/><path d="M19 27 l10 -2 -8 -5 z M29 31 l10 -2 -8 -5 z M39 35 l10 -2 -8 -5 z" fill="#d8c8ff"/>`),
  'Escudo Arcano': I(`<path d="M24 8 l14 5 v12 q0 11 -14 15 q-14 -4 -14 -15 v-12 z" fill="#2a4a66" stroke="#8ad0ff" stroke-width="2.5"/><path d="M24 14 v18 M17 20 h14" stroke="#8ad0ff" stroke-width="2.5" opacity=".8"/>`),
  'Sono': I(`<path d="M10 34 h10 l-10 -12 h10" stroke="#9ab4ff" stroke-width="3" fill="none"/><path d="M24 26 h8 l-8 -9 h8" stroke="#9ab4ff" stroke-width="2.4" fill="none"/><path d="M34 18 h6 l-6 -6 h6" stroke="#9ab4ff" stroke-width="1.8" fill="none"/>`),
  'Mãos Flamejantes': I(`<path d="M12 38 q-4 -10 4 -16 q2 6 6 6 q-2 -10 4 -18 q2 8 8 10 q6 -4 4 -10 q8 6 4 18 q-4 10 -16 10 q-10 0 -14 -0 z" fill="#ff7a3a"/><path d="M22 38 q-2 -6 2 -10 q4 4 6 8 q-2 4 -8 2 z" fill="#ffd23e"/>`),
  'Passo Nebuloso': I(`<ellipse cx="24" cy="24" rx="10" ry="17" fill="none" stroke="#7ad0e8" stroke-width="3"/><ellipse cx="24" cy="24" rx="5" ry="10" fill="#7ad0e8" opacity=".4"/><path d="M8 24 h8 M32 24 h8" stroke="#7ad0e8" stroke-width="2" opacity=".6"/>`),
  'Bola de Fogo': I(`<circle cx="24" cy="26" r="11" fill="#ff6a2a"/><circle cx="24" cy="26" r="6" fill="#ffd23e"/><path d="M14 14 q4 -6 8 -4 M24 10 q4 4 8 2 M30 14 q6 -4 8 0" stroke="#ff8a3a" stroke-width="3" fill="none"/>`),
  'Curar Ferimentos': I(`<path d="M20 10 h8 v10 h10 v8 h-10 v10 h-8 v-10 h-10 v-8 h10 z" fill="#7ae8a0"/><circle cx="24" cy="24" r="18" fill="none" stroke="#7ae8a0" stroke-width="1.5" opacity=".4"/>`),
  'Palavra Curativa': I(`<path d="M22 14 h6 v8 h8 v6 h-8 v8 h-6 v-8 h-8 v-6 h8 z" fill="#a0f0c0"/><path d="M10 12 q6 4 0 10 M38 12 q-6 4 0 10" stroke="#a0f0c0" stroke-width="2" fill="none"/>`),
  'Bênção': I(`<circle cx="24" cy="20" r="7" fill="#ffd65a"/><g stroke="#ffd65a" stroke-width="2.5"><path d="M24 6 v4 M24 30 v4 M10 20 h4 M34 20 h4 M14 10 l3 3 M34 10 l-3 3 M14 30 l3 -3 M34 30 l-3 -3"/></g><path d="M14 38 q10 -6 20 0" stroke="#ffd65a" stroke-width="2.5" fill="none"/>`),
  'Escudo da Fé': I(`<path d="M24 8 l14 5 v12 q0 11 -14 15 q-14 -4 -14 -15 v-12 z" fill="#4a4020" stroke="#e6c95c" stroke-width="2.5"/><path d="M24 16 l2.5 6 6.5.5 -5 4 1.5 6.5 -5.5 -3.5 -5.5 3.5 1.5 -6.5 -5 -4 6.5 -.5 z" fill="#e6c95c"/>`),
  'Arma Espiritual': I(`<path d="M26 6 l4 4 -14 18 -4 -4 z" fill="#a0c8ff"/><path d="M14 24 l-4 8 8 -4 z M12 32 l-3 8 8 -3" fill="#a0c8ff" opacity=".7"/><path d="M30 8 l6 -2 -2 6" stroke="#a0c8ff" stroke-width="2" fill="none"/><circle cx="34" cy="34" r="7" fill="none" stroke="#a0c8ff" stroke-width="2" opacity=".5"/>`),
  'Espíritos Guardiões': I(`<circle cx="24" cy="24" r="15" fill="none" stroke="#d0f0ff" stroke-width="2" stroke-dasharray="4 3"/><path d="M24 14 q6 4 0 10 q-6 -4 0 -10 z" fill="#d0f0ff"/><circle cx="14" cy="28" r="3" fill="#d0f0ff" opacity=".8"/><circle cx="34" cy="28" r="3" fill="#d0f0ff" opacity=".8"/><circle cx="24" cy="36" r="3" fill="#d0f0ff" opacity=".8"/>`),
  'Marca do Caçador': I(`<circle cx="24" cy="24" r="13" fill="none" stroke="#e6c95c" stroke-width="2.5"/><circle cx="24" cy="24" r="4" fill="#e6c95c"/><path d="M24 6 v8 M24 34 v8 M6 24 h8 M34 24 h8" stroke="#e6c95c" stroke-width="2.5"/>`),
  'Constrição': I(`<path d="M10 40 q8 -20 18 -28 q6 -4 12 -2" stroke="#5a8a3c" stroke-width="4" fill="none"/><path d="M18 30 l-6 -2 M24 22 l-4 -6 M32 16 l-2 -6" stroke="#3a5a28" stroke-width="3"/><circle cx="38" cy="12" r="3" fill="#6ab04a"/>`),
  'Passos Sem Pegadas': I(`<ellipse cx="18" cy="30" rx="6" ry="9" fill="#a8a290" transform="rotate(-15 18 30)"/><ellipse cx="30" cy="16" rx="6" ry="9" fill="#a8a290" transform="rotate(-15 30 16)" opacity=".6"/>`),
  'Destruição Colérica': I(`<path d="M26 8 l4 4 -14 16 -4 -4 z" fill="#ffd65a"/><path d="M12 24 l-4 8 8 -4 z" fill="#ffd65a" opacity=".8"/><path d="M14 12 l4 4 M36 10 l-4 4 M38 22 l4 -2" stroke="#ffd65a" stroke-width="2"/>`),
  'Auxílio': I(`<path d="M24 36 q-12 -8 -12 -16 q0 -6 6 -6 q4 0 6 4 q2 -4 6 -4 q6 0 6 6 q0 8 -12 16 z" fill="#ff8aa0"/><circle cx="36" cy="14" r="5" fill="#ff8aa0" opacity=".6"/><circle cx="12" cy="14" r="4" fill="#ff8aa0" opacity=".4"/>`),
  'Riso Histérico': I(`<circle cx="24" cy="24" r="15" fill="#ffd65a"/><path d="M16 22 q4 -4 8 0 M28 22 q4 -4 8 0" stroke="#7a5a1a" stroke-width="2.5" fill="none"/><path d="M15 28 q9 9 18 0 q-9 4 -18 0 z" fill="#7a3a1a"/>`),
  'Onda Trovejante': I(`<path d="M6 20 q8 -8 14 0 q6 8 14 0 M6 30 q8 -8 14 0 q6 8 14 0 M14 40 q8 -8 14 0 q6 8 14 0" stroke="#6ab0ff" stroke-width="3.5" fill="none"/>`),
  'Enfeitiçar Pessoa': I(`<path d="M24 38 q-13 -9 -13 -17 q0 -7 6 -7 q5 0 7 5 q2 -5 7 -5 q6 0 6 7 q0 8 -13 17 z" fill="#ff6a8a"/><path d="M32 8 l6 6 M36 8 l-6 6" stroke="#ff6a8a" stroke-width="2"/>`),
  'Invisibilidade': I(`<ellipse cx="24" cy="22" rx="13" ry="8" fill="none" stroke="#9aa4b2" stroke-width="2.5"/><circle cx="24" cy="22" r="4" fill="#9aa4b2"/><path d="M10 38 L38 10" stroke="#e85a5a" stroke-width="3"/>`),
  // truques
  'Raio de Fogo': I(`<path d="M8 30 q10 -16 32 -18 l-4 6 6 -2 q-12 14 -34 18 z" fill="#ff8a3a"/><path d="M14 28 q8 -8 20 -12" stroke="#ffd23e" stroke-width="3" fill="none"/>`),
  'Chama Sagrada': I(`<circle cx="24" cy="12" r="5" fill="none" stroke="#ffd65a" stroke-width="2"/><path d="M24 16 q8 8 4 14 q-2 -4 -5 -5 q3 5 0 9 q-6 -4 -4 -12 q1 -4 5 -6 z" fill="#ffd65a"/><path d="M24 22 q3 3 1.5 7 q-3 -2 -1.5 -7 z" fill="#fff2c0"/>`),
  'Zombaria Viciosa': I(`<ellipse cx="24" cy="26" rx="14" ry="11" fill="#c07aff" opacity=".9"/><circle cx="18" cy="23" r="3" fill="#16161e"/><circle cx="30" cy="23" r="3" fill="#16161e"/><path d="M16 32 q8 -6 16 0" stroke="#16161e" stroke-width="2.5" fill="none"/><path d="M10 10 l6 4 M38 10 l-6 4" stroke="#c07aff" stroke-width="2.5"/>`),
  'Raio Congelante': I(`<path d="M24 8 v32 M10 16 l28 16 M38 16 l-28 16" stroke="#8ad0ff" stroke-width="2.5"/><path d="M24 8 l-3 5 M24 8 l3 5 M24 40 l-3 -5 M24 40 l3 -5 M10 16 l6 1 M38 32 l-6 -1 M38 16 l-6 1 M10 32 l6 -1" stroke="#8ad0ff" stroke-width="2"/>`),
  'Toque Chocante': I(`<path d="M27 6 L14 26 h8 l-4 16 L34 20 h-9 z" fill="#ffd23e"/>`),
  'Chicote de Espinhos': I(`<path d="M8 40 q12 -22 32 -28" stroke="#6ab04a" stroke-width="3.5" fill="none"/><path d="M16 32 l-5 -4 M24 26 l-2 -7 M33 20 l0 -7" stroke="#3a6a28" stroke-width="2.5"/><path d="M38 12 l6 -2 -4 6 z" fill="#6ab04a"/>`),
  'Luz': I(`<circle cx="24" cy="24" r="8" fill="#fff2c0"/><g stroke="#fff2c0" stroke-width="2.5"><path d="M24 8 v5 M24 35 v5 M8 24 h5 M35 24 h5 M13 13 l3.5 3.5 M35 13 l-3.5 3.5 M13 35 l3.5 -3.5 M35 35 l-3.5 -3.5"/></g>`),
  'Mão Mágica': I(`<path d="M18 38 v-14 q0 -3 3 -3 v10 M21 24 v-11 q0 -3 3 -3 q3 0 3 3 v10 M27 23 v-12 q0 -3 3 -3 q3 0 3 3 v12 M33 23 v-8 q0 -3 3 -3 q3 0 3 3 v14 q0 9 -10 9 q-8 0 -11 -6 l-4 -7 q-1 -3 2 -4 q2 -1 4 1 z" fill="#b9a6ff"/>`),
  'Prestidigitação (truque)': I(`<path d="M24 10 l3 9 9 3 -9 3 -3 9 -3 -9 -9 -3 9 -3 z" fill="#fff2c0"/><path d="M36 32 l1.5 4.5 4.5 1.5 -4.5 1.5 -1.5 4.5 -1.5 -4.5 -4.5 -1.5 4.5 -1.5 z" fill="#fff2c0" opacity=".7"/><circle cx="12" cy="34" r="2" fill="#fff2c0" opacity=".6"/>`),
  'Orientação': I(`<path d="M24 8 l4.5 10.5 11 .5 -8.5 7.5 3 11 -10 -6.5 -10 6.5 3 -11 -8.5 -7.5 11 -.5 z" fill="#ffd65a"/><path d="M10 40 q14 -6 28 0" stroke="#ffd65a" stroke-width="2" fill="none" opacity=".6"/>`),
  'Taumaturgia': I(`<path d="M16 10 q10 -4 16 0 M12 18 q12 -6 24 0 M8 26 q16 -8 32 0" stroke="#c8a03a" stroke-width="2.5" fill="none"/><path d="M18 30 h12 l-2 10 h-8 z" fill="#c8a03a"/>`),
  'Reparar': I(`<rect x="21" y="18" width="6" height="24" rx="2" fill="#8a6a4a"/><path d="M14 10 h20 l-3 8 h-14 z" fill="#a8a290"/><circle cx="24" cy="14" r="3" fill="#16161e"/>`),
  'Druidismo': I(`<path d="M24 38 q-12 -10 -6 -24 q10 -6 16 4 q4 14 -10 20 z" fill="#5aa04a"/><path d="M24 36 q2 -14 8 -22" stroke="#3a6a30" stroke-width="2" fill="none"/>`),
  'Ilusão Menor': I(`<path d="M14 12 l10 6 -10 6 -10 -6 z" fill="#9a8ad0" opacity=".7"/><path d="M34 24 l10 6 -10 6 -10 -6 z" fill="#9a8ad0"/><path d="M14 12 l10 6 M34 24 l10 6" stroke="#c8b8ff" stroke-width="1.5" fill="none"/>`),
  'Amizade': I(`<circle cx="17" cy="22" r="8" fill="#ff9ab0"/><circle cx="31" cy="22" r="8" fill="#ffb0c0"/><path d="M13 26 q4 4 8 0 M27 26 q4 4 8 0" stroke="#7a2038" stroke-width="2" fill="none"/><circle cx="24" cy="38" r="3" fill="#ff6a8a"/>`),
};
const SPELL_FALLBACK = I(`<path d="M24 10 l3.5 10.5 10.5 3.5 -10.5 3.5 -3.5 10.5 -3.5 -10.5 -10.5 -3.5 10.5 -3.5 z" fill="#b9a6ff"/><circle cx="36" cy="36" r="3" fill="#b9a6ff" opacity=".6"/>`);

export function spellUri(name: string): string {
  const key = `spell:${name}`;
  let u = cache.get(key);
  if (!u) { u = uri(SPELL_ICONS[name] ?? SPELL_FALLBACK); cache.set(key, u); }
  return u;
}

// ---------- ícones de armas ----------
const WOOD = '#7a5633', STEEL = '#b8c0cc', GOLDW = '#c8a03a';
const WEAPON_ICONS: Record<string, string> = {
  adaga: I(`<path d="M14 36 l16 -16 4 -2 -2 4 -16 16 z" fill="${STEEL}"/><path d="M12 32 l6 6" stroke="${WOOD}" stroke-width="3"/><circle cx="11" cy="38" r="2.5" fill="${GOLDW}"/>`),
  'espada-curta': I(`<path d="M14 38 l18 -18 5 -3 -3 5 -18 18 z" fill="${STEEL}"/><path d="M12 34 l6 6" stroke="${WOOD}" stroke-width="3.5"/><circle cx="10" cy="40" r="3" fill="${GOLDW}"/>`),
  'espada-longa': I(`<path d="M12 40 l24 -24 6 -4 -4 6 -24 24 z" fill="${STEEL}"/><path d="M12 40 l24 -24" stroke="#8a94a2" stroke-width="1"/><path d="M10 36 l6 6" stroke="${WOOD}" stroke-width="4"/><circle cx="8" cy="42" r="3" fill="${GOLDW}"/>`),
  'espada-grande': I(`<path d="M10 42 l28 -28 7 -5 -5 7 -28 28 z" fill="${STEEL}"/><path d="M8 38 l6 6" stroke="${WOOD}" stroke-width="4.5"/><circle cx="6" cy="44" r="3.5" fill="${GOLDW}"/>`),
  rapieira: I(`<path d="M10 40 l26 -26 6 -6 -2 4 -26 26 z" fill="#c8d0dc"/><path d="M10 40 l26 -26" stroke="#8a94a2" stroke-width="1"/><circle cx="14" cy="34" r="5" fill="none" stroke="${GOLDW}" stroke-width="2"/><path d="M8 42 l4 -4" stroke="${WOOD}" stroke-width="3"/>`),
  cimitarra: I(`<path d="M10 40 q14 -2 24 -20 q4 -8 2 -12 q-16 4 -24 22 z" fill="${STEEL}"/><path d="M8 36 l6 6" stroke="${WOOD}" stroke-width="3.5"/>`),
  maca: I(`<path d="M14 34 l14 -14" stroke="${WOOD}" stroke-width="4"/><circle cx="32" cy="16" r="7" fill="#8a94a2"/><path d="M32 8 v-2 M39 16 h2 M32 24 v2 M25 16 h-2" stroke="#8a94a2" stroke-width="3"/><circle cx="12" cy="38" r="3" fill="${GOLDW}"/>`),
  'martelo-guerra': I(`<path d="M12 38 l18 -18" stroke="${WOOD}" stroke-width="4"/><rect x="24" y="8" width="16" height="10" rx="2" fill="#8a94a2" transform="rotate(45 32 13)"/><circle cx="10" cy="40" r="3" fill="${GOLDW}"/>`),
  machado: I(`<path d="M14 36 l16 -22" stroke="${WOOD}" stroke-width="4"/><path d="M28 10 q10 2 8 14 q-10 2 -14 -6 z" fill="${STEEL}"/><circle cx="12" cy="38" r="2.5" fill="${GOLDW}"/>`),
  'machado-grande': I(`<path d="M12 40 l20 -26" stroke="${WOOD}" stroke-width="4.5"/><path d="M30 8 q12 2 10 16 q-12 2 -16 -8 z M26 8 q-12 2 -10 16 q12 2 16 -8 z" fill="${STEEL}"/><circle cx="10" cy="42" r="3" fill="${GOLDW}"/>`),
  lanca: I(`<path d="M12 40 l22 -26" stroke="${WOOD}" stroke-width="3.5"/><path d="M32 12 l8 -8 -2 8 -6 2 z" fill="${STEEL}"/><path d="M12 40 l-2 2" stroke="${GOLDW}" stroke-width="3"/>`),
  cajado: I(`<path d="M14 40 l18 -26" stroke="${WOOD}" stroke-width="4"/><circle cx="34" cy="12" r="5" fill="#7a5ae8"/><circle cx="34" cy="12" r="8" fill="none" stroke="#b9a6ff" stroke-width="1.5" opacity=".6"/>`),
  'arco-curto': I(`<path d="M14 6 q22 18 0 36" stroke="${WOOD}" stroke-width="4" fill="none"/><path d="M14 6 L14 42" stroke="#d8d0c0" stroke-width="1.5"/><path d="M14 24 l18 0" stroke="#a8a290" stroke-width="2"/><path d="M32 24 l-6 -4 0 8 z" fill="${STEEL}"/>`),
  'arco-longo': I(`<path d="M12 4 q26 20 0 40" stroke="${WOOD}" stroke-width="4" fill="none"/><path d="M12 4 L12 44" stroke="#d8d0c0" stroke-width="1.5"/><path d="M12 24 l22 0" stroke="#a8a290" stroke-width="2"/><path d="M34 24 l-7 -4 0 8 z" fill="${STEEL}"/>`),
  'besta-leve': I(`<path d="M24 10 v26" stroke="${WOOD}" stroke-width="4"/><path d="M8 14 q16 10 32 0" stroke="#5a4630" stroke-width="3.5" fill="none"/><path d="M24 24 l14 0" stroke="#a8a290" stroke-width="2"/><path d="M38 24 l-5 -3 0 6 z" fill="${STEEL}"/>`),
  'besta-pesada': I(`<path d="M24 8 v30" stroke="${WOOD}" stroke-width="5"/><path d="M6 12 q18 12 36 0" stroke="#5a4630" stroke-width="4" fill="none"/><path d="M24 26 l16 0" stroke="#a8a290" stroke-width="2.5"/><path d="M40 26 l-6 -4 0 8 z" fill="${STEEL}"/>`),
  funda: I(`<path d="M18 8 q-4 14 6 22 M30 8 q4 14 -6 22" stroke="${WOOD}" stroke-width="3" fill="none"/><ellipse cx="24" cy="32" rx="7" ry="5" fill="#6a4a2a"/><circle cx="24" cy="31" r="3" fill="#8a94a2"/>`),
};
const WEAPON_FALLBACK = I(`<path d="M12 38 l22 -22 5 -4 -4 5 -22 22 z" fill="${STEEL}"/><path d="M10 34 l6 6" stroke="${WOOD}" stroke-width="3.5"/>`);

export function weaponUri(idOrName: string): string {
  const key = `wep:${idOrName}`;
  let u = cache.get(key);
  if (!u) { u = uri(WEAPON_ICONS[idOrName] ?? WEAPON_FALLBACK); cache.set(key, u); }
  return u;
}

// ---------- ícones de armaduras ----------
const LEATHER = '#7a5633', METAL = '#8a94a2';
const ARMOR_ICONS: Record<string, string> = {
  nenhuma: I(`<path d="M16 10 l6 -4 h4 l6 4 4 4 -4 4 -2 -2 v22 h-12 v-22 l-2 2 -4 -4 z" fill="#6a5a48"/>`),
  acolchoada: I(`<path d="M16 10 l6 -4 h4 l6 4 4 4 -4 4 -2 -2 v22 h-12 v-22 l-2 2 -4 -4 z" fill="#7a6a50"/><path d="M20 14 l10 10 M28 14 l-10 10 M20 24 l10 10 M28 24 l-10 10" stroke="#5a4c38" stroke-width="1.5"/>`),
  couro: I(`<path d="M16 10 l6 -4 h4 l6 4 4 4 -4 4 -2 -2 v22 h-12 v-22 l-2 2 -4 -4 z" fill="${LEATHER}"/><path d="M24 8 v30 M18 20 h12" stroke="#4a321c" stroke-width="2"/>`),
  'couro-batido': I(`<path d="M16 10 l6 -4 h4 l6 4 4 4 -4 4 -2 -2 v22 h-12 v-22 l-2 2 -4 -4 z" fill="#8a6238"/><circle cx="20" cy="18" r="1.6" fill="#c8b090"/><circle cx="28" cy="18" r="1.6" fill="#c8b090"/><circle cx="20" cy="26" r="1.6" fill="#c8b090"/><circle cx="28" cy="26" r="1.6" fill="#c8b090"/><circle cx="24" cy="33" r="1.6" fill="#c8b090"/>`),
  brunea: I(`<path d="M16 10 l6 -4 h4 l6 4 4 4 -4 4 -2 -2 v22 h-12 v-22 l-2 2 -4 -4 z" fill="#5a5f6a"/><path d="M18 16 q6 4 12 0 M18 22 q6 4 12 0 M18 28 q6 4 12 0 M18 34 q6 4 12 0" stroke="#a8b0c0" stroke-width="2" fill="none"/>`),
  'cota-malha': I(`<path d="M16 10 l6 -4 h4 l6 4 4 4 -4 4 -2 -2 v22 h-12 v-22 l-2 2 -4 -4 z" fill="${METAL}"/><g stroke="#5a626e" stroke-width="1.6" fill="none"><circle cx="20" cy="18" r="3"/><circle cx="28" cy="18" r="3"/><circle cx="24" cy="23" r="3"/><circle cx="20" cy="28" r="3"/><circle cx="28" cy="28" r="3"/><circle cx="24" cy="33" r="3"/></g>`),
  placas: I(`<path d="M16 10 l6 -4 h4 l6 4 4 4 -4 4 -2 -2 v22 h-12 v-22 l-2 2 -4 -4 z" fill="#a8b0c0"/><path d="M16 10 l6 -4 h4 l6 4 4 4 -4 4" stroke="#d8e0ea" stroke-width="2" fill="none"/><path d="M18 22 h12 M18 28 h12" stroke="#5a626e" stroke-width="2"/>`),
  escudo: I(`<path d="M24 8 l13 5 v11 q0 10 -13 14 q-13 -4 -13 -14 v-11 z" fill="#5a4a30" stroke="#a8b0c0" stroke-width="2.5"/><path d="M24 12 v20 M15 18 h18" stroke="#c8b090" stroke-width="2"/>`),
  classe: I(`<path d="M14 22 q0 -12 10 -12 q10 0 10 12 l0 10 -8 4 -2 -4 -2 4 -8 -4 z" fill="${METAL}"/><path d="M18 22 h12" stroke="#3a424e" stroke-width="3"/><circle cx="20" cy="18" r="1.6" fill="#16161e"/><circle cx="28" cy="18" r="1.6" fill="#16161e"/>`),
};

export function armorUri(id: string): string {
  const key = `arm:${id}`;
  let u = cache.get(key);
  if (!u) { u = uri(ARMOR_ICONS[id] ?? ARMOR_ICONS.classe); cache.set(key, u); }
  return u;
}

// ---------- arte da tela de título ----------
export function titleArt(): string {
  const key = 'title';
  let s = cache.get(key);
  if (s) return uri(s);
  s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0b0b1e"/><stop offset="55%" stop-color="#1d1b3a"/><stop offset="100%" stop-color="#3a2543"/></linearGradient>
    <linearGradient id="mg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#141428"/><stop offset="100%" stop-color="#08081a"/></linearGradient>
    <radialGradient id="moon" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fff8e0"/><stop offset="70%" stop-color="#e8d8a8"/><stop offset="100%" stop-color="#e8d8a8" stop-opacity="0"/></radialGradient>
    <linearGradient id="glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ff9a3c"/><stop offset="100%" stop-color="#c03a1a"/></linearGradient>
  </defs>
  <rect width="800" height="450" fill="url(#sky)"/>
  ${Array.from({ length: 90 }, (_, i) => {
    const x = (i * 97) % 800, y = (i * 61) % 220, r = 0.4 + ((i * 7) % 10) / 12;
    return `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="#fff" opacity="${(0.3 + ((i * 13) % 60) / 100).toFixed(2)}"/>`;
  }).join('')}
  <circle cx="620" cy="90" r="52" fill="url(#moon)"/>
  <circle cx="620" cy="90" r="34" fill="#f5ecc8"/>
  <circle cx="608" cy="82" r="7" fill="#ddd0a8" opacity=".6"/><circle cx="632" cy="100" r="5" fill="#ddd0a8" opacity=".5"/>
  <path d="M0 300 L120 190 L200 280 L300 170 L400 290 L480 210 L560 300 L800 250 L800 450 L0 450 z" fill="url(#mg)"/>
  <path d="M0 330 L160 250 L280 330 L420 240 L560 340 L800 290 L800 450 L0 450 z" fill="#0a0a18"/>
  <path d="M560 450 L560 260 L600 230 L640 260 L640 450 z" fill="#12101f"/>
  <path d="M580 230 l20 -22 20 22 z" fill="#1d1b30"/>
  <rect x="590" y="280" width="8" height="14" rx="3" fill="url(#glow)" opacity=".9"/>
  <rect x="606" y="280" width="8" height="14" rx="3" fill="url(#glow)" opacity=".7"/>
  <rect x="598" y="330" width="8" height="14" rx="3" fill="url(#glow)" opacity=".8"/>
  <path d="M240 450 q60 -80 160 -90 q100 -10 160 -40 l0 130 z" fill="#0d0b1a"/>
  <path d="M180 120 q30 -12 40 6 q26 -8 34 10 q-30 6 -74 -2 z" fill="#000" opacity=".9"/>
  <path d="M196 128 q14 -4 18 4 q-12 2 -18 -4 z" fill="#000"/>
  <path d="M226 122 l26 -10 -14 14 z" fill="#000"/>
  <g opacity=".55">${Array.from({ length: 16 }, (_, i) => {
    const x = 100 + ((i * 47) % 620), y = 300 + ((i * 37) % 130);
    return `<circle cx="${x}" cy="${y}" r="${(0.8 + (i % 3) * 0.5).toFixed(1)}" fill="#ff9a3c" opacity="${(0.2 + (i % 5) * 0.12).toFixed(2)}"/>`;
  }).join('')}</g>
  <ellipse cx="400" cy="452" rx="420" ry="30" fill="#050510" opacity=".8"/>
</svg>`;
  cache.set(key, s);
  return uri(s);
}

// ---------- padrão de pergaminho para fundos ----------
export function parchmentUri(): string {
  const key = 'parchment';
  let s = cache.get(key);
  if (!s) {
    s = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2"/><feColorMatrix values="0 0 0 0 0.08 0 0 0 0 0.06 0 0 0 0 0.04 0 0 0 0.5 0"/></filter><rect width="120" height="120" filter="url(#n)"/></svg>`;
    cache.set(key, s);
  }
  return uri(s);
}
