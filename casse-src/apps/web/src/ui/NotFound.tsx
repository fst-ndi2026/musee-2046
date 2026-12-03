import { useI18n } from '../i18n';

/** Le boss final : apparaît quand tout le site est cassé. Casser les trois chiffres redémarre le site. */
export function NotFound() {
  const { t } = useI18n();
  return (
    <div className="void" aria-live="assertive">
      <div className="void-digits" aria-label={t('void.label')} dir="ltr">
        {['4', '0', '4'].map((d, i) => (
          <span key={i} data-brick data-final data-hp="2" data-label={`le chiffre ${d}`}>
            {d}
          </span>
        ))}
      </div>
      <p className="void-title">{t('void.title')}</p>
      <p className="void-hint">{t('void.hint')}</p>
    </div>
  );
}
