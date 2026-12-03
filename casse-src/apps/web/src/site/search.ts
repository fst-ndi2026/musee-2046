// Recherche dans la page avec la CSS Custom Highlight API : on surligne sans modifier le DOM
// (pas de <mark> injecté), donc aucun conflit avec React ni avec le moteur de démolition.

export const MIN_QUERY = 2;

/** Positions de chaque occurrence de `query` dans `text` (insensible à la casse). */
export function findMatches(text: string, query: string): number[] {
  const q = query.trim().toLocaleLowerCase();
  if (q.length < MIN_QUERY) return [];
  const s = text.toLocaleLowerCase();
  const out: number[] = [];
  for (let i = s.indexOf(q); i !== -1; i = s.indexOf(q, i + q.length)) out.push(i);
  return out;
}

type Registry = { set(name: string, h: unknown): void; delete(name: string): void };
type HighlightCtor = new (...ranges: Range[]) => unknown;

const registry = (): Registry | null => {
  const css = globalThis.CSS as unknown as { highlights?: Registry } | undefined;
  return css?.highlights ?? null;
};
const HighlightImpl = (globalThis as unknown as { Highlight?: HighlightCtor }).Highlight;

/** Ignore les zones cachées, cassées ou la recherche elle-même. */
const SKIP = '.brick-broken, .search, script, style, [aria-hidden="true"], .sr-only';

export function collectRanges(root: HTMLElement, query: string): Range[] {
  const q = query.trim();
  const ranges: Range[] = [];
  if (q.length < MIN_QUERY) return ranges;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      node.parentElement?.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  });
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? '';
    for (const i of findMatches(text, q)) {
      const r = document.createRange();
      r.setStart(node, i);
      r.setEnd(node, Math.min(i + q.length, text.length));
      ranges.push(r);
    }
  }
  return ranges;
}

export function paintHighlights(ranges: Range[], current: number): void {
  const reg = registry();
  if (!reg || !HighlightImpl) return;
  const others = ranges.filter((_, i) => i !== current);
  reg.set('search', new HighlightImpl(...others));
  if (ranges[current]) reg.set('search-current', new HighlightImpl(ranges[current]));
  else reg.delete('search-current');
}

export function clearHighlights(): void {
  const reg = registry();
  reg?.delete('search');
  reg?.delete('search-current');
}
