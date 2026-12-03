import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Hud } from '../game/Demolition';
import { useI18n, type Key } from '../i18n';
import { fmtDuration } from '../site/Leaderboard';
import { saveScore } from '../site/scores';

type Props = {
  hud: Hud;
  onReplay: () => void;
  onClose: () => void;
  onSaved: () => void;
};

export function ResultDialog({ hud, onReplay, onClose, onSaved }: Props) {
  const { t } = useI18n();
  const won = hud.phase === 'won';
  const [pseudo, setPseudo] = useState('');
  const [status, setStatus] = useState<'idle' | 'sent'>('idle');
  const [error, setError] = useState<Key | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const canSave = hud.broken > 0 && hud.elapsedMs >= 1000;

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  function save(e: FormEvent) {
    e.preventDefault();
    const result = saveScore({ pseudo, score: hud.score, bricks: hud.broken, durationMs: hud.elapsedMs });
    if (result !== 'ok') {
      setError(result === 'pseudo' ? 'err.pseudo' : 'err.generic');
      return;
    }
    setStatus('sent');
    setError(null);
    onSaved();
  }

  return (
    <div className="dialog-backdrop">
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="result-title">
        <h2 id="result-title">{won ? t('result.won') : t('result.lost')}</h2>
        <p className="dialog-stats">
          {t('result.stats', { s: hud.score, b: hud.broken, t: fmtDuration(hud.elapsedMs) })}
        </p>

        {canSave && status !== 'sent' && (
          <form onSubmit={save} className="dialog-form">
            <label htmlFor="result-pseudo">{t('result.pseudo')}</label>
            <div className="dialog-row">
              <input
                ref={inputRef}
                id="result-pseudo"
                value={pseudo}
                onChange={(e) => setPseudo(e.target.value)}
                maxLength={20}
                required
                autoComplete="nickname"
                dir="auto"
              />
              <button type="submit">{t('result.save')}</button>
            </div>
          </form>
        )}
        {status === 'sent' && <p role="status">{t('result.saved')}</p>}
        {error && (
          <p className="dialog-error" role="alert">
            {t(error)}
          </p>
        )}

        <div className="dialog-actions">
          <button type="button" onClick={onReplay}>
            {t('result.replay')}
          </button>
          <button type="button" className="secondary" onClick={onClose}>
            {won ? t('result.close') : t('result.closeRepair')}
          </button>
        </div>
      </div>
    </div>
  );
}
