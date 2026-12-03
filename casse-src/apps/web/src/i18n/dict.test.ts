import { describe, expect, it } from 'vitest';
import { DICT, mixedLang, translate, type Key } from './dict';

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('traductions FR / AR', () => {
  const keys = Object.keys(DICT.fr) as Key[];

  it('chaque texte français a une traduction arabe non vide', () => {
    for (const k of keys) expect(DICT.ar[k]?.trim(), k).toBeTruthy();
  });

  it('les variables {…} sont les mêmes dans les deux langues', () => {
    for (const k of keys) expect(placeholders(DICT.ar[k]), k).toEqual(placeholders(DICT.fr[k]));
  });

  it('remplace les variables', () => {
    expect(translate('fr', 'result.stats', { s: 975, b: 21, t: '0:36' })).toBe('975 points · 21 éléments cassés · 0:36');
  });

  it('le mode mélangé utilise vraiment les deux langues, de façon stable', () => {
    const langs = new Set(keys.map(mixedLang));
    expect(langs).toEqual(new Set(['fr', 'ar']));
    expect(mixedLang('hero.cta')).toBe(mixedLang('hero.cta'));
  });
});
