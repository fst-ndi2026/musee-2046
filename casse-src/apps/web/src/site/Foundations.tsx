import { useI18n } from '../i18n';

/** Les fondations du site : 3 coups, et tout le reste s'effondre. */
export function Foundations() {
  const { t } = useI18n();
  return (
    <div className="foundations" data-brick data-hp="3" data-effect="foundations" data-label="les fondations">
      <span>{t('foundations')}</span>
    </div>
  );
}
