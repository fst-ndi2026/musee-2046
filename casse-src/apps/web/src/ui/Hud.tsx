import { useLayoutEffect, useRef } from 'react';
import { REPAIR_COST, type Hud as HudState } from '../game/Demolition';
import { useI18n } from '../i18n';

type Props = {
  hud: HudState;
  muted: boolean;
  onPause: () => void;
  onUndo: () => void;
  onMute: () => void;
  onRepair: () => void;
  onQuit: () => void;
};

const scroll = (dir: 1 | -1) => window.scrollBy({ top: dir * window.innerHeight * 0.6, behavior: 'smooth' });

/** Tableau de bord : le score et les vies sont eux aussi des briques (+100 chacun, mais on joue à l'aveugle). */
export function Hud({ hud, muted, onPause, onUndo, onMute, onRepair, onQuit }: Props) {
  const { t } = useI18n();
  const paused = hud.phase === 'paused';
  const ref = useRef<HTMLDivElement>(null);

  // Mesure la hauteur réelle du tableau pour faire descendre le site juste en dessous.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const update = () => root.style.setProperty('--hud-h', `${el.offsetHeight}px`);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty('--hud-h');
    };
  }, []);

  return (
    <div ref={ref} className="hud" role="region" aria-label={t('hud.label')}>
      <span className="hud-item" data-brick data-bonus="100" data-effect="hud" data-label="le compteur de points">
        {t('hud.score')} <b>{hud.score}</b>
      </span>
      <span className="hud-item" data-brick data-bonus="100" data-effect="hud" data-label="le compteur de vies">
        {t('hud.lives')} <b aria-label={t('hud.livesLabel', { n: hud.lives })}>{'♥'.repeat(Math.max(hud.lives, 0)) || '–'}</b>
      </span>
      <span className="hud-item">
        {t('hud.combo')} <b>×{Math.min(Math.max(hud.combo, 1), 5)}</b>
      </span>
      <span className="hud-item">
        {t('hud.left')} <b>{hud.left}</b>
      </span>
      {hud.power && <span className="hud-power">{t(`power.${hud.power}`)}</span>}

      <span className="hud-actions">
        <button type="button" className="touch-only" onClick={() => scroll(-1)} aria-label={t('hud.up')}>
          ▲
        </button>
        <button type="button" className="touch-only" onClick={() => scroll(1)} aria-label={t('hud.down')}>
          ▼
        </button>
        <button type="button" onClick={onPause} disabled={hud.phase !== 'playing' && !paused}>
          {paused ? t('hud.resume') : t('hud.pause')}
        </button>
        <button type="button" onClick={onUndo} disabled={!hud.canRepair} title={t('hud.undoTitle', { c: REPAIR_COST })}>
          Ctrl+Z
        </button>
        <button type="button" onClick={onMute} aria-pressed={muted} aria-label={muted ? t('hud.soundOn') : t('hud.soundOff')}>
          {muted ? '🔇' : '🔊'}
        </button>
        <button type="button" onClick={onRepair}>
          {t('hud.repairAll')}
        </button>
        <button type="button" onClick={onQuit}>
          {t('hud.quit')}
        </button>
      </span>
    </div>
  );
}
