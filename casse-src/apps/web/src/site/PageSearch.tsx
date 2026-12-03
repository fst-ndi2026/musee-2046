import { useEffect, useState, type KeyboardEvent } from 'react';
import { EFFECT_EVENT, type EffectEvent } from '../game/effects';
import { useI18n } from '../i18n';
import { clearHighlights, collectRanges, paintHighlights } from './search';

/** Recherche réelle dans la page. Cassée, elle disparaît et le surlignage s'éteint. */
export function PageSearch() {
  const { t, lang } = useI18n();
  const [query, setQuery] = useState('');
  const [ranges, setRanges] = useState<Range[]>([]);
  const [current, setCurrent] = useState(0);

  // Recalcule les résultats quand la recherche ou la langue change.
  useEffect(() => {
    const root = document.getElementById('site');
    if (!root) return;
    const found = collectRanges(root, query);
    setRanges(found);
    setCurrent(0);
    if (!found.length) clearHighlights();
  }, [query, lang]);

  useEffect(() => {
    if (!ranges.length) return;
    paintHighlights(ranges, current);
    ranges[current]?.startContainer.parentElement?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [ranges, current]);

  // Brique cassée : on efface tout.
  useEffect(() => {
    const onEffect = (e: Event) => {
      const { name, on } = (e as CustomEvent<EffectEvent>).detail;
      if (name === 'search' && on) {
        setQuery('');
        clearHighlights();
      }
    };
    window.addEventListener(EFFECT_EVENT, onEffect);
    return () => {
      window.removeEventListener(EFFECT_EVENT, onEffect);
      clearHighlights();
    };
  }, []);

  const go = (step: 1 | -1) => ranges.length && setCurrent((c) => (c + step + ranges.length) % ranges.length);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      go(e.shiftKey ? -1 : 1);
    } else if (e.key === 'Escape') {
      setQuery('');
    }
  };

  const status = query.trim().length < 2 ? '' : ranges.length ? t('search.count', { i: current + 1, n: ranges.length }) : t('search.none');

  return (
    <div className="search" role="search" data-brick data-effect="search" data-label="la recherche">
      <label htmlFor="page-search" className="sr-only">
        {t('search.label')}
      </label>
      <span aria-hidden="true">🔍</span>
      <input
        id="page-search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={t('search.placeholder')}
        autoComplete="off"
      />
      <span className="search-count" aria-live="polite">
        {status}
      </span>
      <button type="button" onClick={() => go(-1)} disabled={!ranges.length} aria-label={t('search.prev')}>
        ↑
      </button>
      <button type="button" onClick={() => go(1)} disabled={!ranges.length} aria-label={t('search.next')}>
        ↓
      </button>
    </div>
  );
}
