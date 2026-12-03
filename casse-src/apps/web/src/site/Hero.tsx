import { EFFECT_COUNT } from '../game/effects';
import { useI18n } from '../i18n';

type Props = { onStart: () => void; brickCount: number };

export function Hero({ onStart, brickCount }: Props) {
  const { t } = useI18n();
  return (
    <section id="accueil" className="hero" aria-labelledby="hero-title">
      <p className="eyebrow" data-brick data-label="le sur-titre">
        {t('hero.eyebrow')}
      </p>
      <h1 id="hero-title" data-brick data-label="le grand titre">
        {t('hero.title1')}
        <br />
        {t('hero.title2')}
      </h1>
      <p className="lead" data-brick data-label="l’accroche">
        {t('hero.lead')}
      </p>
      <div className="hero-actions">
        <button type="button" className="cta" onClick={onStart} data-brick data-power="wide" data-label="le bouton de lancement">
          {t('hero.cta')}
        </button>
        <a href="#classement" className="ghost" data-brick data-label="le lien vers le classement">
          {t('hero.board')}
        </a>
      </div>
      <ul className="stats" aria-label={t('stats.label')}>
        <li data-brick data-label="le compteur d’éléments">
          <b>{brickCount || '…'}</b> {t('stats.bricks')}
        </li>
        <li data-brick data-label="le compteur de conséquences">
          <b>{EFFECT_COUNT}</b> {t('stats.effects')}
        </li>
        <li data-brick data-label="le compteur de boss">
          <b>1</b> {t('stats.boss')}
        </li>
      </ul>
    </section>
  );
}
