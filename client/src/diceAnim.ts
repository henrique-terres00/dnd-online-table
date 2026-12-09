import type { RollEvent } from '@dnd/shared';
import { audio } from './audio';

interface FlyingDie {
  el: HTMLElement;
  x: number; y: number; vx: number; vy: number;
  rot: number; vr: number;
  value: number; sides: number; kept: boolean;
  face: number;
  settled: boolean;
  faceLocked?: boolean;
}

const SHAPES: Record<number, string> = {
  4: 'polygon(50% 6%, 94% 86%, 6% 86%)',
  6: 'inset(0 round 18%)',
  8: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)',
  10: 'polygon(50% 0, 100% 38%, 81% 100%, 19% 100%, 0 38%)',
  12: 'polygon(50% 0, 98% 35%, 79% 98%, 21% 98%, 2% 35%)',
  20: 'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)',
  100: 'polygon(50% 0, 100% 38%, 81% 100%, 19% 100%, 0 38%)',
};

export class DiceAnimator {
  private stage: HTMLElement | null = null;
  private queue: RollEvent[] = [];
  private playing = false;
  private skip = false;
  private raf = 0;
  onDone?: () => void;

  mount(el: HTMLElement) {
    this.stage = el;
    el.addEventListener('click', () => { this.skip = true; });
  }

  play(ev: RollEvent) {
    this.queue.push(ev);
    void this.pump();
  }

  private async pump() {
    if (this.playing) return;
    this.playing = true;
    while (this.queue.length) {
      const ev = this.queue.shift()!;
      await this.animate(ev);
      this.onDone?.();
    }
    this.playing = false;
  }

  private animate(ev: RollEvent): Promise<void> {
    return new Promise((resolve) => {
      const stage = this.stage;
      if (!stage) { resolve(); return; }
      this.skip = false;
      const rect = stage.getBoundingClientRect();
      const cx = rect.width / 2, cy = rect.height / 2;
      const R = Math.min(rect.width, rect.height) * 0.34;

      const isSecret = ev.result.total === -1;
      const dice = isSecret ? [{ sides: 20, value: 0, kept: true }] : ev.result.dice.slice(0, 24);
      const size = dice.length > 10 ? 40 : dice.length > 5 ? 48 : 58;

      stage.innerHTML = '';
      stage.classList.add('on');

      const label = document.createElement('div');
      label.className = 'dice-label';
      label.innerHTML = `<span class="dl-author" style="color:${ev.color}">${esc(ev.author)}</span><span class="dl-text">${esc(ev.label)}</span>`;
      stage.appendChild(label);

      const flying: FlyingDie[] = dice.map((d) => {
        const el = document.createElement('div');
        el.className = `die s${d.sides}${d.kept ? '' : ' dropped'}`;
        el.style.width = el.style.height = `${size}px`;
        el.style.fontSize = `${size * 0.42}px`;
        el.style.clipPath = SHAPES[d.sides] ?? 'inset(0 round 18%)';
        const face = 1 + Math.floor(Math.random() * d.sides);
        el.textContent = isSecret ? '?' : String(face);
        stage.appendChild(el);
        return {
          el, x: cx + (Math.random() - 0.5) * 200, y: -80 - Math.random() * 120,
          vx: (Math.random() - 0.5) * 700, vy: 500 + Math.random() * 500,
          rot: Math.random() * 360, vr: (Math.random() - 0.5) * 1400,
          value: d.value, sides: d.sides, kept: d.kept, face, settled: false,
        };
      });
      audio.play('dice');

      const dur = 1500;
      const start = performance.now();
      let last = start;
      let settledAll = 0;

      const step = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const t = (now - start) / dur;
        let allSettled = true;
        for (const d of flying) {
          if (!d.settled) {
            d.vy += 1900 * dt;
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            d.rot += d.vr * dt;
            // quicar na "bandeja" circular
            const dx = d.x - cx, dy = d.y - cy;
            const distC = Math.hypot(dx, dy);
            const maxR = R - size / 2;
            if (distC > maxR) {
              const nx = dx / distC, ny = dy / distC;
              const dot = d.vx * nx + d.vy * ny;
              d.vx -= 1.8 * dot * nx;
              d.vy -= 1.8 * dot * ny;
              d.vx *= 0.55; d.vy *= 0.55; d.vr *= 0.6;
              d.x = cx + nx * maxR; d.y = cy + ny * maxR;
              if (Math.random() < 0.4) audio.play('diceSettle');
            }
            if (t > 0.55) {
              d.vx *= Math.pow(0.02, dt); d.vy *= Math.pow(0.02, dt); d.vr *= Math.pow(0.01, dt);
            }
            if (t > 0.7 && !d.faceLocked) {
              d.faceLocked = true;
              d.el.textContent = isSecret ? '?' : String(d.value);
              if (!d.kept) d.el.classList.add('dropped');
            }
            if (t >= 1) {
              d.settled = true;
              d.el.classList.add('settled');
              if (d.value === 20) d.el.classList.add('nat20');
              if (d.value === 1 && d.sides === 20) d.el.classList.add('nat1');
            }
            allSettled = false;
          }
          const sc = d.settled ? 1 : 1 + Math.max(0, 1 - t * 1.3) * 0.4;
          d.el.style.transform = `translate(${d.x - size / 2}px, ${d.y - size / 2}px) rotate(${d.rot}deg) scaleX(${sc})`;
        }
        if (!allSettled || now - start < dur) {
          this.raf = requestAnimationFrame(step);
        } else if (settledAll++ > 20) {
          finish();
        } else {
          this.raf = requestAnimationFrame(step);
        }
      };
      this.raf = requestAnimationFrame(step);

      const finish = () => {
        cancelAnimationFrame(this.raf);
        const total = document.createElement('div');
        total.className = `dice-total${ev.result.crit ? ' crit' : ''}${ev.result.fumble ? ' fumble' : ''}`;
        const breakdown = ev.result.dice.filter((d) => d.kept).map((d) => d.value).join(' + ');
        const modTxt = ev.result.modifier ? ` ${ev.result.modifier > 0 ? '+' : '−'} ${Math.abs(ev.result.modifier)}` : '';
        let outcome = '';
        if (ev.outcome === 'critico') outcome = 'CRÍTICO!';
        else if (ev.outcome === 'acerto' || ev.outcome === 'sucesso') outcome = `${ev.outcome === 'acerto' ? 'Acerto' : 'Sucesso'}!`;
        else if (ev.outcome === 'erro' || ev.outcome === 'falha') outcome = ev.outcome === 'erro' ? 'Errou' : 'Falha';
        if (isSecret) {
          total.innerHTML = `<div class="dt-value">…</div><div class="dt-outcome">rolagem secreta</div>`;
        } else {
          total.innerHTML = `<div class="dt-value">${ev.result.total}</div>
            <div class="dt-breakdown">${breakdown}${modTxt}${ev.dc ? ` <em>vs CD ${ev.dc}</em>` : ''}</div>
            ${outcome ? `<div class="dt-outcome">${outcome}${ev.targetName ? ` · ${esc(ev.targetName)}` : ''}</div>` : ev.targetName ? `<div class="dt-outcome">${esc(ev.targetName)}</div>` : ''}`;
        }
        stage.appendChild(total);
        if (ev.result.crit) audio.play('critico');
        else if (ev.result.fumble) audio.play('falha');
        else audio.play('diceSettle');
        setTimeout(() => {
          stage.classList.remove('on');
          stage.innerHTML = '';
          resolve();
        }, this.skip ? 200 : 1700);
      };

      // permite pular a animação clicando
      const checkSkip = setInterval(() => {
        if (this.skip) {
          clearInterval(checkSkip);
          flying.forEach((d) => {
            if (!d.settled) {
              d.settled = true;
              d.el.textContent = isSecret ? '?' : String(d.value);
              d.el.classList.add('settled');
            }
          });
          finish();
        }
      }, 60);
    });
  }
}

const esc = (s: string) => s.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]!);
