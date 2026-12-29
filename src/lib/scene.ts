import type { KeyDef } from '../data/portfolio';
import { playJumpChimes } from './chime';
import { KeysRenderer } from './glass-keys';
import { SpaceBarRenderer } from './space-bar';

export interface HomeSceneOptions {
  root: HTMLElement;
  list: HTMLUListElement;
  keyEls: HTMLElement[];
  keys: KeyDef[];
  spaceButton: HTMLButtonElement;
  countEl: HTMLElement;
  isModalOpen: () => boolean;
}

export interface HomeScene {
  pressKey(index: number, down: boolean): void;
  pressSpace(down: boolean): void;
  portraitJump(): void;
  destroy(): void;
}

/**
 * One shared animation loop for the glass keys and the marbling space bar.
 * Each renderer keeps its own spring state and only draws when something moved.
 */
export function mountHomeScene(options: HomeSceneOptions): HomeScene {
  const { root, list, keyEls, keys: keyDefs, spaceButton, countEl, isModalOpen } = options;

  const abort = new AbortController();
  const timers = new Set<number>();
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const calm = () => reduced.matches;

  let destroyed = false;
  let keysAlive = false;
  let barAlive = false;
  let keysLive = false;
  let barLive = false;
  let rafId = 0;
  let running = false;
  let resizeRaf = 0;

  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      if (!destroyed) fn();
    }, ms);
    timers.add(id);
    return id;
  };

  const keys = new KeysRenderer({
    list,
    els: keyEls,
    keys: keyDefs,
    calm,
    isModalOpen,
    spaceButton,
    fullName: keyDefs.map((key) => key.letter).join(''),
    onSpaceDown: () => {
      if (barAlive) {
        bar.pressKeyboard();
        scheduleBarReveal();
      } else {
        spaceButton.classList.add('is-down');
      }
    },
    onSpaceUp: () => {
      if (barAlive) bar.releaseKeyboard();
      else spaceButton.classList.remove('is-down');
    },
    onFirstFrame: () => {
      if (!keysAlive) return;
      later(() => {
        if (!keysAlive || destroyed) return;
        keysLive = true;
        root.classList.add('keys-webgl');
        root.classList.remove('keys-fallback');
      }, 110);
    },
    onContextLost: () => {
      keysAlive = false;
      keysLive = false;
      root.classList.remove('keys-webgl');
      root.classList.add('keys-fallback');
    },
  });

  const bar = new SpaceBarRenderer({
    button: spaceButton,
    countEl,
    calm,
    onContextLost: () => {
      barAlive = false;
      barLive = false;
      root.dataset.barReady = '0';
      root.classList.remove('bar-webgl');
      root.classList.add('bar-fallback');
    },
    onFirstFrame: () => {},
  });

  const showBar = () => {
    if (!barAlive || barLive || destroyed) return;
    barLive = true;
    root.classList.add('bar-webgl');
    root.classList.remove('bar-fallback');
  };

  const scheduleBarReveal = () => {
    if (!barAlive || barLive) return;
    // Let the glass rise behind the plain fallback bar, then swap once it has shape.
    later(showBar, 150);
  };

  const keyXForBar = (index: number): number => {
    const barRect = spaceButton.getBoundingClientRect();
    const rect = keyEls[index]?.getBoundingClientRect();
    if (!rect || barRect.width < 1) return 0;
    const unit = Math.max(keys.getUnit(), 1);
    return (rect.left + rect.width / 2 - (barRect.left + barRect.width / 2)) / unit;
  };

  keys.onKeyImpulse = (index, down) => {
    if (!barAlive) return;
    bar.pulse(keyXForBar(index), down ? -3.4 : 2.1);
  };
  keys.onBarSplash = () => {
    if (barAlive) bar.splash();
  };
  bar.onNudge = (x, power) => {
    if (!keysAlive || !keysLive) return;
    keys.kickFromBar(x, Math.min(power, 12) * 0.3, spaceButton.getBoundingClientRect());
  };

  // Any touch on the bar should swap in the glass promptly.
  spaceButton.addEventListener(
    'pointerdown',
    () => {
      if (barAlive) scheduleBarReveal();
    },
    { signal: abort.signal },
  );

  const queueMeasure = () => {
    if (resizeRaf || destroyed) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      if (destroyed) return;
      if (keysAlive) keys.measure();
      if (barAlive) bar.measure();
    });
  };

  window.addEventListener('resize', queueMeasure, { passive: true, signal: abort.signal });
  window.addEventListener('orientationchange', queueMeasure, { signal: abort.signal });

  let observer: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(queueMeasure);
    observer.observe(root);
    observer.observe(list);
    observer.observe(spaceButton);
  }

  const frame = (now: number) => {
    rafId = 0;
    if (destroyed || !running) return;
    if (!document.hidden && !isModalOpen()) {
      if (keysAlive) keys.frame(now);
      if (barAlive) bar.frame(now);
    }
    rafId = requestAnimationFrame(frame);
  };

  const startLoop = () => {
    if (running || destroyed) return;
    running = true;
    rafId = requestAnimationFrame(frame);
  };

  const stopLoop = () => {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  };

  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) stopLoop();
      else startLoop();
    },
    { signal: abort.signal },
  );

  const boot = async () => {
    const [keysOk, barOk] = await Promise.all([keys.init(), bar.init()]);
    if (destroyed) return;
    keysAlive = keysOk;
    barAlive = barOk;
    root.dataset.barReady = barOk ? '1' : '0';
    if (keysOk) keys.startEntrance();
    if (barOk) {
      later(() => {
        if (!barAlive) return;
        bar.rise();
        later(showBar, 240);
      }, 520);
    }
    queueMeasure();
    if (!document.hidden) startLoop();
  };
  void boot();

  const pressKey = (index: number, down: boolean) => {
    if (destroyed) return;
    if (keysAlive) keys.press(index, down);
    else {
      const el = keyEls[index];
      if (el) el.classList.toggle('is-down', down);
    }
  };

  const pressSpace = (down: boolean) => {
    if (destroyed) return;
    if (barAlive) {
      if (down) {
        bar.pressKeyboard();
        scheduleBarReveal();
      } else bar.releaseKeyboard();
    } else {
      spaceButton.classList.toggle('is-down', down);
    }
  };

  const portraitJump = () => {
    if (destroyed) return;
    if (keysAlive) {
      keys.jump();
      return;
    }
    list.classList.remove('jump');
    void list.offsetWidth;
    list.classList.add('jump');
    later(() => list.classList.remove('jump'), 1000);
    playJumpChimes(keyDefs.length);
    if (barAlive) {
      bar.splash();
      scheduleBarReveal();
    }
  };

  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    stopLoop();
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = 0;
    abort.abort();
    observer?.disconnect();
    observer = null;
    timers.forEach((id) => window.clearTimeout(id));
    timers.clear();
    keys.destroy();
    bar.destroy();
    delete root.dataset.barReady;
    root.classList.remove('keys-webgl', 'keys-fallback', 'bar-webgl', 'bar-fallback');
  };

  return { pressKey, pressSpace, portraitJump, destroy };
}
