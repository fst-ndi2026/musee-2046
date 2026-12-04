import { useI18n, type Key } from '../i18n';
import { PageSearch } from './PageSearch';

const LINKS: [string, Key][] = [
  ['#principe', 'nav.principe'],
  ['#classement', 'nav.classement'],
  ['#ambiance', 'nav.ambiance'],
];

type Props = { dark: boolean; onToggleTheme: () => void };

export function SiteHeader({ dark, onToggleTheme }: Props) {
  const { t, lang, setLang } = useI18n();
  return (
    <>
    {/* Bandeau du musée, au-dessus de l'en-tête : le retour (jamais une brique) et les fichiers de la page, en onglets. */}
    <div className="museum-strip">
      {/* Pas de data-brick : la balle ne doit jamais casser le chemin du retour. */}
      <a href="../" className="museum-back">
        {t('museum.back')}
      </a>
      <div className="file-tabs">
        <span className="file-chip" data-brick data-effect="stylesheet" data-label="style.css" dir="ltr">
          style.css
        </span>
        <span className="file-chip" data-brick data-effect="font" data-label="la police" dir="ltr">
          police.woff2
        </span>
      </div>
    </div>
    <header className="site-header">

      <a href="#accueil" className="logo" data-brick data-hp="2" data-effect="title" data-label="le logo">
        Casse<span aria-hidden="true">/</span>site
      </a>

      <nav aria-label={t('nav.label')}>
        <ul>
          {LINKS.map(([href, key]) => (
            <li key={href}>
              <a href={href} data-brick data-effect="nav" data-label={`le lien ${href}`}>
                {t(key)}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="header-tools">
        <PageSearch />
        <button
          type="button"
          className="lang-toggle"
          lang={lang === 'fr' ? 'ar' : 'fr'}
          aria-label={t('lang.switchLabel')}
          onClick={() => setLang(lang === 'fr' ? 'ar' : 'fr')}
          data-brick
          data-effect="lang"
          data-label="le sélecteur de langue"
        >
          {t('lang.switch')}
        </button>
        <button
          type="button"
          className="theme-toggle"
          aria-pressed={dark}
          onClick={onToggleTheme}
          data-brick
          data-effect="theme"
          data-label="le sélecteur de thème"
        >
          {dark ? t('theme.toLight') : t('theme.toDark')}
        </button>
      </div>
    </header>
    </>
  );
}
