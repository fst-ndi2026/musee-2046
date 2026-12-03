import { useCallback, useEffect, useRef, useState } from 'react';
import { Demolition, type Hud as HudState } from './game/Demolition';
import { sfx } from './game/sound';
import { useI18n } from './i18n';
import { CookieBanner } from './site/CookieBanner';
import { Hero } from './site/Hero';
import { Leaderboard } from './site/Leaderboard';
import { Principle } from './site/Principle';
import { Museum } from './site/Museum';
import { MusicDeck } from './site/MusicDeck';
import { SiteFooter } from './site/SiteFooter';
import { SiteHeader } from './site/SiteHeader';
import { Hud } from './ui/Hud';
import { NotFound } from './ui/NotFound';
import { ResultDialog } from './ui/ResultDialog';

const THEME_KEY = 'casse-site:theme';
const INTERACTIVE = 'a, button, input, textarea, select, label, summary, [role="dialog"]';

const readTheme = () => {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved) return saved === 'dark';
  } catch {
    /* stockage indisponible */
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const game = useRef<Demolition | null>(null);
  const [hud, setHud] = useState<HudState | null>(null);
  const [dark, setDark] = useState(readTheme);
  const [muted, setMuted] = useState(sfx.isMuted());
  const [boardKey, setBoardKey] = useState(0);
  const [brickCount, setBrickCount] = useState(0);
  const { t } = useI18n();
  const [toast, setToast] = useState<HudState['message']>(null);

  // Thème : fonctionne vraiment, et le choix est retenu.
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    try {
      localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
    } catch {
      /* stockage indisponible */
    }
  }, [dark]);

  // Moteur + commandes clavier / souris.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const g = new Demolition(canvas, setHud);
    game.current = g;

    const onKey = (down: boolean) => (e: KeyboardEvent) => {
      if (g.phase === 'off' || isTyping(e.target)) return;
      if (down && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        g.undo();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        g.setKey(e.key === 'ArrowLeft' ? 'left' : 'right', down);
      } else if (down && e.key === ' ') {
        e.preventDefault();
        g.primary();
      } else if (down && e.key === 'Escape') {
        g.togglePause();
      }
    };
    const keydown = onKey(true);
    const keyup = onKey(false);
    const move = (e: PointerEvent) => g.pointerTo(e.clientX);
    const down = (e: PointerEvent) => {
      g.pointerTo(e.clientX);
      if (g.phase === 'ready' && !(e.target as Element).closest(INTERACTIVE)) g.launch();
    };

    window.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerdown', down);
    return () => {
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      g.destroy();
    };
  }, []);

  const phase = hud?.phase ?? 'off';
  const active = phase !== 'off';

  useEffect(() => {
    document.documentElement.classList.toggle('demolition', active);
    document.documentElement.dataset.phase = phase;
  }, [active, phase]);

  // Messages du moteur : affichés quelques secondes et lus par les lecteurs d'écran.
  useEffect(() => {
    if (!hud?.message) return;
    setToast(hud.message);
    const t = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(t);
  }, [hud?.messageId, hud?.message]);

  const recount = useCallback(() => {
    requestAnimationFrame(() => setBrickCount(document.querySelectorAll('#site [data-brick]').length));
  }, []);

  const start = () => {
    (document.activeElement as HTMLElement | null)?.blur();
    game.current?.start();
  };

  const toggleMute = () => {
    sfx.setMuted(!muted);
    setMuted(!muted);
  };

  return (
    <>
      <a className="skip" href="#contenu">
        {t('skip')}
      </a>

      <div id="site">
        <CookieBanner />
        <SiteHeader dark={dark} onToggleTheme={() => setDark((d) => !d)} />
        <main id="contenu">
          <Hero onStart={start} brickCount={brickCount} />
          <Museum />
          <Principle />
          <Leaderboard refreshKey={boardKey} onLoaded={recount} />
          <MusicDeck />
        </main>
        <SiteFooter />
      </div>

      {hud && active && (
        <Hud
          hud={hud}
          muted={muted}
          onPause={() => game.current?.togglePause()}
          onUndo={() => game.current?.undo()}
          onMute={toggleMute}
          onRepair={() => game.current?.repairAll()}
          onQuit={() => game.current?.quit()}
        />
      )}
      {hud?.voidMode && active && <NotFound />}

      <canvas ref={canvasRef} className="playfield" aria-hidden="true" />

      <p className="toast" role="status" aria-live="polite" data-visible={toast ? 'true' : 'false'}>
        {toast && t(toast.key, toast.vars)}
      </p>

      {hud && (phase === 'won' || phase === 'lost') && (
        <ResultDialog
          key={`${phase}-${hud.elapsedMs}`}
          hud={hud}
          onReplay={start}
          onClose={() => {
            game.current?.repairAll();
            game.current?.quit();
          }}
          onSaved={() => setBoardKey((k) => k + 1)}
        />
      )}
    </>
  );
}
