import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { EFFECT_EVENT, type EffectEvent } from '../game/effects';
import { mixedLang, translate, type Key, type Lang, type Vars } from './dict';

export type { Key, Lang } from './dict';

const KEY = 'casse-site:lang';

type I18n = {
  lang: Lang;
  mixed: boolean;
  setLang: (lang: Lang) => void;
  t: (key: Key, vars?: Vars) => string;
};

const Ctx = createContext<I18n | null>(null);

const readLang = (): Lang => {
  try {
    return localStorage.getItem(KEY) === 'ar' ? 'ar' : 'fr';
  } catch {
    return 'fr';
  }
};

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readLang);
  const [mixed, setMixed] = useState(false);

  // Le sélecteur de langue cassé (effet « lang ») mélange les deux langues.
  useEffect(() => {
    const onEffect = (e: Event) => {
      const { name, on } = (e as CustomEvent<EffectEvent>).detail;
      if (name === 'lang') setMixed(on);
    };
    window.addEventListener(EFFECT_EVENT, onEffect);
    return () => window.removeEventListener(EFFECT_EVENT, onEffect);
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const rtl = lang === 'ar';
    html.lang = lang;
    html.dir = (mixed ? !rtl : rtl) ? 'rtl' : 'ltr';
  }, [lang, mixed]);

  const setLang = useCallback((next: Lang) => {
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* stockage indisponible : le choix ne sera pas retenu */
    }
    setLangState(next);
  }, []);

  const value = useMemo<I18n>(
    () => ({
      lang,
      mixed,
      setLang,
      t: (key, vars) => translate(mixed ? mixedLang(key) : lang, key, vars),
    }),
    [lang, mixed, setLang],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useI18n doit être utilisé dans <LangProvider>');
  return ctx;
}
