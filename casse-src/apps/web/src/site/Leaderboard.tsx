import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import { readScores, type Score } from './scores';

export const fmtDuration = (ms: number) =>
  `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

type Props = { refreshKey: number; onLoaded: () => void };

export function Leaderboard({ refreshKey, onLoaded }: Props) {
  const { t } = useI18n();
  const [scores, setScores] = useState<Score[] | null>(null);

  useEffect(() => {
    setScores(readScores());
  }, [refreshKey]);

  useEffect(() => {
    if (scores) onLoaded();
  }, [scores, onLoaded]);

  return (
    <section id="classement" className="section" aria-labelledby="classement-title">
      <h2 id="classement-title" data-brick data-label="le titre « Classement »">
        {t('board.title')}
      </h2>
      <p className="section-intro board-local" data-brick data-label="la note du classement local">
        {t('board.local')}
      </p>
      {scores && scores.length === 0 && (
        <p className="notice" data-brick data-label="le classement vide">
          {t('board.empty')}
        </p>
      )}
      {scores && scores.length > 0 && (
        <ol className="board">
          {scores.map((s, i) => (
            <li key={s.id} data-brick data-effect="leaderboard" data-label={`la ligne de ${s.pseudo}`}>
              <span className="rank">{i + 1}</span>
              <span className="who" dir="auto">
                {s.pseudo}
              </span>
              <span className="pts">{t('board.pts', { n: s.score })}</span>
              <span className="meta">{t('board.meta', { b: s.bricks, t: fmtDuration(s.durationMs) })}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
