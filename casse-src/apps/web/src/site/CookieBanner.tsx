import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';

const KEY = 'casse-site:cookies';
export const COOKIES_RESET_EVENT = 'casse-site:cookies-reset';

const read = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

/** Bannière fonctionnelle : le choix est vraiment enregistré, et « Gérer les cookies » la fait revenir. */
export function CookieBanner() {
  const { t } = useI18n();
  const [choice, setChoice] = useState<string | null>(read);

  useEffect(() => {
    const reset = () => setChoice(null);
    window.addEventListener(COOKIES_RESET_EVENT, reset);
    return () => window.removeEventListener(COOKIES_RESET_EVENT, reset);
  }, []);

  const decide = (value: 'acceptes' | 'refuses') => {
    try {
      localStorage.setItem(KEY, value);
    } catch {
      /* stockage indisponible : la bannière reviendra à la prochaine visite */
    }
    setChoice(value);
  };

  if (choice) return null;

  return (
    <div
      className="cookies"
      role="region"
      aria-label={t('cookies.label')}
      data-brick
      data-effect="cookies"
      data-power="multi"
      data-label="la bannière cookies"
    >
      <p>{t('cookies.text')}</p>
      <div className="cookies-actions">
        <button type="button" onClick={() => decide('acceptes')}>
          {t('cookies.accept')}
        </button>
        <button type="button" className="secondary" onClick={() => decide('refuses')}>
          {t('cookies.refuse')}
        </button>
      </div>
    </div>
  );
}
