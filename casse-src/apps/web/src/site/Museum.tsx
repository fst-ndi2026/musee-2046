import { useI18n } from '../i18n';

// Les salles du musée, en briques : leurs titres et leurs années restent en français, comme au musée.
const ROOMS = [
  ['2006 → 2012', 'Le monde se connecte'],
  ['2013 → 2019', 'Écouter l’Univers'],
  ['2020 → 2026', 'Le présent'],
  ['2027 → 2036', 'Le futur proche'],
  ['2037 → 2046', 'Le futur lointain'],
] as const;

export function Museum() {
  const { t } = useI18n();
  return (
    <section id="salles" className="section" aria-labelledby="salles-title">
      <h2 id="salles-title" data-brick data-label="le titre « Les salles du musée »">
        {t('museum.title')}
      </h2>
      <ol className="museum-rooms" lang="fr" dir="ltr">
        {ROOMS.map(([years, name]) => (
          <li key={years}>
            <b data-brick data-label={`les années ${years}`}>
              {years}
            </b>
            <span data-brick data-label={`la salle « ${name} »`}>
              {name}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
