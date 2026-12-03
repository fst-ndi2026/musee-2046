// Ce qui casse vraiment quand une brique tombe. Chaque effet est réversible (Ctrl+Z, « Tout réparer »).
import type { Key } from '../i18n/dict';
import { music } from './music';

export const EFFECT_EVENT = 'casse-site:effect';
export type EffectEvent = { name: string; on: boolean };

type Effect = { apply: () => void; revert: () => void };

const html = () => document.documentElement;
const TITLE = "Casse-site · Nuit de l'Info 2026";
const FAVICON = `${import.meta.env.BASE_URL}favicon.svg`;
const BOOM_ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ctext y='26' font-size='26'%3E%F0%9F%92%A5%3C/text%3E%3C/svg%3E";

const noop = () => {};
const toggleClass = (cls: string): Effect => ({
  apply: () => html().classList.add(cls),
  revert: () => html().classList.remove(cls),
});

function setFavicon(href: string) {
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (link) link.href = href;
}

const EFFECTS: Record<string, Effect> = {
  stylesheet: {
    apply: () => html().classList.remove('styled'),
    revert: () => html().classList.add('styled'),
  },
  font: toggleClass('font-broken'),
  theme: {
    apply: () => {
      html().classList.add('chaos');
      html().style.setProperty('--chaos', `${60 + Math.round(Math.random() * 240)}deg`);
    },
    revert: () => {
      html().classList.remove('chaos');
      html().style.removeProperty('--chaos');
    },
  },
  title: {
    apply: () => {
      document.title = '💥 Casse-site';
      setFavicon(BOOM_ICON);
    },
    revert: () => {
      document.title = TITLE;
      setFavicon(FAVICON);
    },
  },
  music: {
    apply: () => music.setDetuned(true),
    revert: () => music.setDetuned(false),
  },
  foundations: toggleClass('collapse'),
  // Effets portés par les composants eux-mêmes (ils écoutent EFFECT_EVENT).
  lang: { apply: noop, revert: noop },
  search: { apply: noop, revert: noop },
  cookies: { apply: noop, revert: noop },
  nav: { apply: noop, revert: noop },
  hud: { apply: noop, revert: noop },
  leaderboard: { apply: noop, revert: noop },
};

/** Nombre de conséquences réelles affiché sur le site. */
export const EFFECT_COUNT = Object.keys(EFFECTS).length;

const applied = new Set<string>();

function announce(name: string, on: boolean) {
  window.dispatchEvent(new CustomEvent<EffectEvent>(EFFECT_EVENT, { detail: { name, on } }));
}

/** Applique l'effet et renvoie la clé du message à afficher. */
export function applyEffect(name: string | undefined): Key | null {
  if (!name || !EFFECTS[name]) return null;
  EFFECTS[name].apply();
  applied.add(name);
  announce(name, true);
  return `fx.${name}` as Key;
}

export function revertEffect(name: string | undefined, stillBroken: boolean): void {
  // Un effet n'est annulé que si plus aucune brique de ce type n'est cassée.
  if (!name || stillBroken || !EFFECTS[name]) return;
  EFFECTS[name].revert();
  applied.delete(name);
  announce(name, false);
}

export function revertAllEffects(): void {
  for (const name of applied) {
    EFFECTS[name].revert();
    announce(name, false);
  }
  applied.clear();
}
