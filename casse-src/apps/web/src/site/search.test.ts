import { describe, expect, it } from 'vitest';
import { findMatches } from './search';

describe('recherche dans la page', () => {
  it('trouve toutes les occurrences, sans tenir compte de la casse', () => {
    expect(findMatches('Casse-site : cassez le site', 'site')).toEqual([6, 23]);
    expect(findMatches('Le SITE et le site', 'site')).toEqual([3, 14]);
  });

  it('ignore les recherches trop courtes', () => {
    expect(findMatches('abc', 'a')).toEqual([]);
    expect(findMatches('abc', '  ')).toEqual([]);
  });

  it('fonctionne en arabe', () => {
    expect(findMatches('هذا الموقع يعمل. الموقع', 'الموقع')).toEqual([4, 17]);
  });
});
