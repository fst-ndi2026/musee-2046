import { useI18n } from '../i18n';
import { COOKIES_RESET_EVENT } from './CookieBanner';
import { Foundations } from './Foundations';

export const REPO_URL = 'https://github.com/mohamedElvadhel/ndi2026-casse-site';

export function SiteFooter() {
  const { t } = useI18n();
  return (
    <>
      <footer className="site-footer">
        <a href={REPO_URL} data-brick data-label="le lien du code source">
          {t('footer.code')}
        </a>
        <button
          type="button"
          className="linklike"
          onClick={() => window.dispatchEvent(new Event(COOKIES_RESET_EVENT))}
          data-brick
          data-label="le bouton « Gérer les cookies »"
        >
          {t('footer.cookies')}
        </button>
        <span data-brick data-label="le copyright">
          {t('footer.copyright')}
        </span>
      </footer>
      <Foundations />
    </>
  );
}
