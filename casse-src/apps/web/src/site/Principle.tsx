import { useI18n, type Key } from '../i18n';

const CARDS: { title: Key; text: Key; power?: string }[] = [
  { title: 'card1.title', text: 'card1.text' },
  { title: 'card2.title', text: 'card2.text', power: 'slow' },
  { title: 'card3.title', text: 'card3.text' },
  { title: 'card4.title', text: 'card4.text' },
];

export function Principle() {
  const { t } = useI18n();
  return (
    <section id="principe" className="section" aria-labelledby="principe-title">
      <h2 id="principe-title" data-brick data-label="le titre « Le principe »">
        {t('principle.title')}
      </h2>
      <div className="cards">
        {CARDS.map((c) => (
          <article key={c.title} className="card">
            <h3 data-brick data-power={c.power} data-label={`la carte ${c.title}`}>
              {t(c.title)}
            </h3>
            <p data-brick data-label={`le texte ${c.text}`}>
              {t(c.text)}
            </p>
          </article>
        ))}
      </div>
      <p className="controls-help" data-brick data-label="l’aide des commandes">
        <b>{t('controls.title')}</b> · {t('controls.paddle')} · <kbd>←</kbd> <kbd>→</kbd> · <kbd>Espace</kbd>{' '}
        {t('controls.launch')} · <kbd>Ctrl</kbd>+<kbd>Z</kbd> {t('controls.repair')} · <kbd>Échap</kbd>{' '}
        {t('controls.pause')}. {t('controls.scroll')}
      </p>
    </section>
  );
}
