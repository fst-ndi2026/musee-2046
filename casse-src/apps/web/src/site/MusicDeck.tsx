import { useSyncExternalStore } from 'react';
import { music, TRACKS } from '../game/music';
import { useI18n, type Key } from '../i18n';

const TRACK_KEYS: Key[] = ['music.t0', 'music.t1', 'music.t2'];

/** Lecteur réel (Web Audio). Casser la platine désaccorde la musique. */
export function MusicDeck() {
  const { t } = useI18n();
  const state = useSyncExternalStore(music.subscribe, music.getState);
  const name = t(TRACK_KEYS[state.track]);

  return (
    <section id="ambiance" className="section" aria-labelledby="ambiance-title">
      <h2 id="ambiance-title" data-brick data-label="le titre « Ambiance »">
        {t('music.title')}
      </h2>
      <p className="section-intro" data-brick data-label="l’intro de la musique">
        {t('music.intro')}
      </p>

      <div className="deck">
        <div
          className="deck-screen"
          data-playing={state.playing}
          data-detuned={state.detuned}
          data-brick
          data-hp="2"
          data-effect="music"
          data-label="la platine"
          role="img"
          aria-label={t('music.deck')}
        >
          <span className="deck-bars" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <i key={i} />
            ))}
          </span>
          <span className="deck-now">{state.playing ? t('music.now', { name }) : t('music.stopped')}</span>
        </div>

        <div className="deck-controls">
          <button
            type="button"
            className="cta small"
            onClick={() => music.toggle()}
            aria-pressed={state.playing}
            data-brick
            data-label="le bouton lecture"
          >
            {state.playing ? t('music.pause') : t('music.play')}
          </button>

          <div className="deck-tracks" role="radiogroup" aria-label={t('music.tracks')}>
            {TRACKS.map((_, i) => (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={state.track === i}
                onClick={() => music.setTrack(i)}
                data-brick
                data-label={`la boucle ${i + 1}`}
              >
                {t(TRACK_KEYS[i])}
              </button>
            ))}
          </div>

          <label className="deck-volume" data-brick data-label="le volume">
            <span>{t('music.volume')}</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={state.volume}
              onChange={(e) => music.setVolume(Number(e.target.value))}
            />
          </label>
        </div>
      </div>
    </section>
  );
}
