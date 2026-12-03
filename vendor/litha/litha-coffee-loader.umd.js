(function (root, factory) {
  if (typeof define === "function" && define.amd) define([], factory);
  else if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LithaCoffeeLoader = factory();
})(typeof self !== "undefined" ? self : this, function () {
"use strict";
/*!
 * litha-coffee-loader
 * Un indicateur de chargement en forme de machine à café Litha Espresso.
 * Zéro dépendance · animations légères (surtout transform / opacity) · accessible.
 * Licence MIT
 */

const STYLE_ID = "litha-coffee-loader-style";
const H = 72; // hauteur intérieure du verre (unités SVG)

/* Recettes : couches du haut (surface) vers le bas, en unités SVG, + taux de remplissage max */
const DRINKS = {
  espresso: { fill: 0.5, layers: [["crema", 4], ["coffee", H]] },
  lungo: { fill: 0.75, layers: [["crema", 3], ["coffee", H]] },
  cappuccino: { fill: 0.9, layers: [["foam", 12], ["crema", 3], ["coffee", H]] },
  latte: { fill: 0.95, layers: [["foam", 8], ["coffee", 14], ["milk", H]] },
};

const I18N = {
  fr: {
    title: "Votre café se prépare",
    ready: "Votre café est prêt !",
    enjoy: "Bonne dégustation, et bonne nuit de code.",
    taste: "Déguster",
    close: "Fermer",
    error: "Oups, la machine s'est grippée",
    errorStep: "Le chargement a échoué. Réessayez dans un instant.",
    steps: [
      [0, "Mouture des grains…"],
      [20, "Tassage du café…"],
      [45, "Extraction en cours…"],
      [80, "La crema se forme…"],
    ],
    tips: [
      "Nos cafés sont torréfiés avec des granulés de bois.",
      "Ce café a traversé l'océan à bord d'un voilier-cargo.",
      "Les producteurs sont rémunérés équitablement.",
      "Nos emballages sont biosourcés.",
      "Une bonne pause café, c'est aussi une pause pour l'équipe.",
    ],
  },
  en: {
    title: "Brewing your coffee",
    ready: "Your coffee is ready!",
    enjoy: "Enjoy, and happy coding.",
    taste: "Enjoy",
    close: "Close",
    error: "Oops, the machine jammed",
    errorStep: "Loading failed. Please try again in a moment.",
    steps: [
      [0, "Grinding the beans…"],
      [20, "Tamping…"],
      [45, "Extracting…"],
      [80, "Building the crema…"],
    ],
    tips: [
      "Our beans are roasted with wood pellets.",
      "This coffee crossed the ocean on a sailing cargo ship.",
      "Farmers are paid fairly.",
      "Our packaging is bio-based.",
    ],
  },
};

const DEFAULTS = {
  drink: "espresso", // espresso | lungo | cappuccino | latte
  lang: "fr",
  title: null,
  readyText: null,
  errorText: null, // titre affiché en cas d'échec
  steps: null,
  tips: null, // tableau de phrases, ou false pour masquer
  tipInterval: 4000,
  showPercent: true,
  closable: "done", // true | false | "done" (fermable seulement quand le café est prêt)
  autoClose: false, // false ou délai en ms après la fin
  container: null, // élément parent (document.body par défaut)
  theme: {}, // { body, accent, coffee, crema, foam, milk, card, ink }
  onDone: null,
  onError: null,
  onClose: null,
};

const CSS = `
.litha-ov{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:16px;
 background:rgba(20,12,8,.55);backdrop-filter:blur(3px);opacity:0;transition:opacity .3s}
.litha-ov.is-open{opacity:1}
.litha-card{--litha-body:#2b2d30;--litha-accent:#c8743b;--litha-coffee:#4a2c1a;--litha-crema:#c98b4f;
 --litha-foam:#efe1cf;--litha-milk:#e2c7a6;--litha-card:#fffdf9;--litha-ink:#24170f;
 box-sizing:border-box;width:min(360px,100%);max-height:100%;overflow:auto;background:var(--litha-card);color:var(--litha-ink);border-radius:22px;
 padding:22px 22px 18px;box-shadow:0 30px 80px rgba(0,0,0,.35);text-align:center;
 font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;transform:translateY(16px) scale(.97);
 transition:transform .35s cubic-bezier(.2,.9,.3,1.2)}
.litha-ov.is-open .litha-card{transform:none}
.litha-card:focus{outline:none}
.litha-t{margin:0 0 2px;font-size:19px;font-weight:700}
.litha-step{margin:0;min-height:1.45em;opacity:.8}
.litha-svg{display:block;width:100%;max-width:240px;margin:6px auto 4px;overflow:visible}
.litha-bar{height:8px;border-radius:8px;background:color-mix(in srgb,var(--litha-ink) 12%,transparent);overflow:hidden}
.litha-bar i{display:block;height:100%;width:100%;background:var(--litha-accent);transform-origin:left;transform:scaleX(0)}
.litha-meta{display:flex;justify-content:space-between;gap:8px;margin-top:6px;font-size:13px;opacity:.75}
.litha-tip{margin:12px 0 0;font-size:13px;min-height:2.9em;opacity:.85;transition:opacity .4s}
.litha-tip.is-out{opacity:0}
.litha-btn{margin-top:12px;min-height:44px;padding:0 22px;border:0;border-radius:999px;cursor:pointer;
 background:var(--litha-accent);color:#fff;font:600 15px system-ui,sans-serif;display:none}
.litha-btn:focus-visible,.litha-x:focus-visible{outline:3px solid var(--litha-ink);outline-offset:2px}
.litha-x{position:absolute;top:10px;right:10px;width:40px;height:40px;border:0;border-radius:50%;
 background:transparent;color:inherit;font-size:22px;cursor:pointer;display:none}
.litha-card{position:relative}
.litha-done .litha-btn,.litha-error .litha-btn,.litha-closable .litha-x,.litha-error .litha-x{display:inline-block}
.litha-error .litha-bar i{background:#b3261e}
.litha-error .litha-led{fill:#b3261e}
.litha-error .litha-tip{display:none}
.litha-liquid{transition:transform .25s linear}
.litha-stream{stroke-dasharray:6 6;animation:litha-flow .35s linear infinite;opacity:0;transition:opacity .3s}
.litha-pouring .litha-stream{opacity:1}
.litha-steam path{opacity:0}
.litha-done .litha-steam path{animation:litha-steam 2.4s ease-in-out infinite}
.litha-done .litha-steam path:nth-child(2){animation-delay:.8s}
.litha-done .litha-steam path:nth-child(3){animation-delay:1.6s}
.litha-led{transition:fill .3s}
.litha-pouring .litha-led{animation:litha-blink 1s steps(2) infinite}
.litha-cup{transition:transform .7s cubic-bezier(.3,.9,.3,1.15)}
.litha-done .litha-cup{transform:translateX(62px)}
.litha-pouring .litha-machine{animation:litha-hum .18s linear infinite}
@keyframes litha-flow{to{stroke-dashoffset:-12}}
@keyframes litha-steam{0%{opacity:0;transform:translateY(6px)}40%{opacity:.7}100%{opacity:0;transform:translateY(-18px)}}
@keyframes litha-blink{50%{fill:var(--litha-body)}}
@keyframes litha-hum{50%{transform:translateX(.6px)}}
@media (prefers-reduced-motion:reduce){
 .litha-ov,.litha-card,.litha-liquid,.litha-tip{transition:none}
 .litha-stream,.litha-steam path,.litha-led,.litha-machine{animation:none!important}
 .litha-cup{transition:none}
 .litha-done .litha-steam path{opacity:.5}
}`;

function injectStyle(doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const s = doc.createElement("style");
  s.id = STYLE_ID;
  s.textContent = CSS;
  doc.head.appendChild(s);
}

let uid = 0;

function machineSVG(id, drink) {
  const recipe = DRINKS[drink] || DRINKS.espresso;
  // couches empilées depuis la surface (y=150) vers le bas
  let y = 150;
  const layers = recipe.layers
    .map(([kind, h]) => {
      const r = `<rect x="80" y="${y}" width="80" height="${h}" fill="var(--litha-${kind})"/>`;
      y += h;
      return r;
    })
    .join("");
  return `<svg class="litha-svg" viewBox="0 0 240 250" aria-hidden="true" focusable="false">
  <defs><clipPath id="${id}-glass"><path d="M91 150h58l-6 72H97z"/></clipPath></defs>
  <g class="litha-machine">
    <rect x="34" y="14" width="172" height="104" rx="16" fill="var(--litha-body)"/>
    <rect x="34" y="14" width="172" height="22" rx="11" fill="#fff" opacity=".08"/>
    <rect x="52" y="44" width="56" height="30" rx="6" fill="#111"/>
    <text class="litha-pct" x="80" y="64" text-anchor="middle" font-size="13" font-family="monospace" fill="var(--litha-accent)">0%</text>
    <text x="164" y="64" text-anchor="middle" font-size="15" font-weight="700" letter-spacing="2" fill="#fff" opacity=".9" font-family="system-ui,sans-serif">LITHA</text>
    <text x="164" y="77" text-anchor="middle" font-size="7" letter-spacing="1.5" fill="#fff" opacity=".55" font-family="system-ui,sans-serif">ESPRESSO</text>
    <circle class="litha-led" cx="62" cy="96" r="5" fill="var(--litha-accent)"/>
    <circle cx="80" cy="96" r="5" fill="#fff" opacity=".2"/>
    <rect x="34" y="118" width="172" height="10" fill="var(--litha-body)" opacity=".85"/>
    <rect x="96" y="124" width="48" height="14" rx="4" fill="#9a9a9a"/>
    <rect x="160" y="126" width="34" height="6" rx="3" fill="#9a9a9a"/>
    <rect x="109" y="138" width="6" height="7" fill="#7d7d7d"/><rect x="125" y="138" width="6" height="7" fill="#7d7d7d"/>
  </g>
  <g fill="none" stroke="var(--litha-coffee)" stroke-width="3" stroke-linecap="round">
    <path class="litha-stream" d="M112 145V222"/><path class="litha-stream" d="M128 145V222"/>
  </g>
  <g class="litha-cup">
    <g clip-path="url(#${id}-glass)">
      <rect x="80" y="150" width="80" height="72" fill="#fff" opacity=".15"/>
      <g class="litha-liquid" style="transform:translateY(${H}px)">${layers}</g>
    </g>
    <path d="M91 150h58l-6 72H97z" fill="none" stroke="var(--litha-ink)" stroke-opacity=".55" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M97 156l-1 12" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>
  </g>
  <g class="litha-steam" fill="none" stroke="var(--litha-ink)" stroke-opacity=".35" stroke-width="3" stroke-linecap="round">
    <path d="M172 146q-4-4 0-8t0-8"/><path d="M182 146q-4-4 0-8t0-8"/><path d="M192 146q-4-4 0-8t0-8"/>
  </g>
  <rect x="26" y="224" width="188" height="10" rx="5" fill="var(--litha-body)"/>
  <rect x="40" y="234" width="160" height="6" rx="3" fill="var(--litha-body)" opacity=".6"/>
</svg>`;
}

class LithaLoader {
  constructor(options = {}) {
    this.opts = { ...DEFAULTS, ...options, theme: { ...DEFAULTS.theme, ...(options.theme || {}) } };
    this.t = I18N[this.opts.lang] || I18N.fr;
    this.progress = 0; // valeur cible (0-100)
    this.shown = 0; // valeur affichée (lissée)
    this.isOpen = false;
    this.isDone = false;
    this.isFailed = false;
    this._raf = 0;
    this._tipTimer = 0;
    this._simTimer = 0;
    this._closeTimer = 0;
    this._removeTimer = 0;
    this._lastFocus = null;
    this._onKey = this._onKey.bind(this);
  }

  /* ---------- API publique ---------- */

  show() {
    if (this.isOpen) return this;
    if (typeof document === "undefined") return this;
    this._build();
    clearTimeout(this._removeTimer); // une fermeture récente ne doit pas retirer la fenêtre rouverte
    this.isOpen = true;
    this.isDone = false;
    this.isFailed = false;
    this.progress = this.shown = 0;
    this.card.classList.remove("litha-done", "litha-pouring", "litha-error");
    if (this.opts.closable !== true) this.card.classList.remove("litha-closable");
    this.$.title.textContent = this.opts.title || this.t.title;
    this.$.btn.textContent = this.t.taste;
    this._paint();
    this._lastFocus = document.activeElement;
    (this.opts.container || document.body).appendChild(this.el);
    const el = this.el;
    requestAnimationFrame(() => { if (this.isOpen && this.el === el) el.classList.add("is-open"); });
    this.card.focus({ preventScroll: true });
    document.addEventListener("keydown", this._onKey);
    this._startTips();
    this._tick();
    return this;
  }

  setProgress(value) {
    if (this.isFailed) return this;
    const v = Math.max(0, Math.min(100, Number(value) || 0));
    this.progress = Math.max(this.progress, v); // le café ne remonte jamais dans la machine
    if (this.progress >= 100) this.done();
    else this._tick();
    return this;
  }

  done() {
    if (this.isFailed) return this;
    this.progress = 100;
    this._stopSim();
    this._tick();
    return this;
  }

  /** Échec : la machine s'arrête, un message d'erreur s'affiche et l'utilisateur peut toujours fermer. */
  fail(message) {
    if (!this.isOpen || this.isDone || this.isFailed) return this;
    this.isFailed = true;
    this._stopSim();
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    clearInterval(this._tipTimer);
    const o = this.opts;
    this.card.classList.remove("litha-pouring");
    this.card.classList.add("litha-error");
    this.$.title.textContent = o.errorText || this.t.error;
    this.$.step.textContent = message || this.t.errorStep;
    this.$.btn.textContent = this.t.close;
    this.$.btn.focus({ preventScroll: true });
    if (typeof o.onError === "function") o.onError(this);
    return this;
  }

  hide() {
    if (!this.isOpen) return this;
    this.isOpen = false;
    cancelAnimationFrame(this._raf);
    this._raf = 0; // sinon _tick() croit qu'une animation tourne encore et la réouverture reste bloquée à 0 %
    clearInterval(this._tipTimer);
    clearTimeout(this._closeTimer);
    this._stopSim();
    document.removeEventListener("keydown", this._onKey);
    const el = this.el;
    el.classList.remove("is-open");
    const remove = () => el.remove();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) remove();
    else this._removeTimer = setTimeout(remove, 300);
    if (this._lastFocus && this._lastFocus.focus) this._lastFocus.focus();
    if (typeof this.opts.onClose === "function") this.opts.onClose(this);
    return this;
  }

  destroy() {
    this.hide();
    this.el = null;
  }

  /** Mode indéterminé : la jauge avance seule, de plus en plus lentement, sans jamais atteindre 100. */
  simulate(expectedMs = 4000) {
    this.show();
    this._stopSim();
    const start = performance.now();
    this._simTimer = setInterval(() => {
      const x = (performance.now() - start) / expectedMs;
      this.setProgress(95 * (1 - Math.exp(-2.3 * x)));
    }, 120);
    return this;
  }

  /** Suit une promesse (ou un tableau de promesses : la progression suit le nombre de promesses résolues). */
  track(work, expectedMs) {
    this.show();
    const ok = (r) => { this.done(); return r; };
    const ko = (e) => { this.fail(); throw e; }; // l'erreur est affichée ET renvoyée à l'appelant
    if (Array.isArray(work)) {
      let n = 0;
      const total = work.length || 1;
      return Promise.all(
        work.map((p) =>
          Promise.resolve(p).then((r) => {
            this.setProgress((++n / total) * 100);
            return r;
          })
        )
      ).then(ok, ko);
    }
    this.simulate(expectedMs);
    return Promise.resolve(work).then(ok, ko);
  }

  /**
   * fetch() avec une vraie progression basée sur les octets reçus (Content-Length).
   * Réseau coupé : la fenêtre passe en erreur et la promesse est rejetée.
   * Réponse HTTP en erreur (404, 500…) : la fenêtre passe en erreur et la réponse est renvoyée (vérifiez res.ok).
   */
  async fetch(url, init) {
    this.show();
    try {
      const res = await fetch(url, init);
      if (!res.ok) {
        this.fail();
        return res;
      }
      const total = Number(res.headers.get("content-length")) || 0;
      let body;
      if (!res.body || !total) {
        this.simulate();
        body = await res.blob();
      } else {
        const reader = res.body.getReader();
        const chunks = [];
        let got = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          got += value.length;
          this.setProgress((got / total) * 100);
        }
        body = new Blob(chunks);
      }
      this.done();
      return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
    } catch (err) {
      this.fail();
      throw err;
    }
  }

  /* ---------- interne ---------- */

  _build() {
    if (this.el) return;
    injectStyle(document);
    const id = "litha" + ++uid;
    const o = this.opts;
    const el = document.createElement("div");
    el.className = "litha-ov";
    el.innerHTML = `<div class="litha-card" role="dialog" aria-modal="true" aria-labelledby="${id}-t" aria-describedby="${id}-s" tabindex="-1">
      <button type="button" class="litha-x" aria-label="${this.t.close}">×</button>
      <p class="litha-t" id="${id}-t"></p>
      <p class="litha-step" id="${id}-s" aria-live="polite"></p>
      ${machineSVG(id, o.drink)}
      <div class="litha-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-labelledby="${id}-t"><i></i></div>
      <div class="litha-meta"><span class="litha-drink"></span><span class="litha-num"></span></div>
      <p class="litha-tip"></p>
      <button type="button" class="litha-btn">${this.t.taste}</button>
    </div>`;
    this.el = el;
    this.card = el.firstElementChild;
    const q = (s) => el.querySelector(s);
    this.$ = {
      title: q(".litha-t"), step: q(".litha-step"), bar: q(".litha-bar"), fill: q(".litha-bar i"),
      num: q(".litha-num"), pct: q(".litha-pct"), liquid: q(".litha-liquid"), tip: q(".litha-tip"),
      btn: q(".litha-btn"), x: q(".litha-x"), drink: q(".litha-drink"),
    };
    this.$.title.textContent = o.title || this.t.title;
    this.$.drink.textContent = o.drink.charAt(0).toUpperCase() + o.drink.slice(1);
    if (!o.showPercent) this.$.num.hidden = true;
    for (const [k, v] of Object.entries(o.theme)) this.card.style.setProperty("--litha-" + k, v);
    if (o.closable === true) this.card.classList.add("litha-closable");
    this.$.btn.addEventListener("click", () => this.hide());
    this.$.x.addEventListener("click", () => this.hide());
  }

  _tick() {
    if (!this.isOpen || this.isFailed || this._raf) return;
    const loop = () => {
      this._raf = 0;
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const diff = this.progress - this.shown;
      this.shown = reduce || Math.abs(diff) < 0.3 ? this.progress : this.shown + diff * 0.12;
      this._paint();
      if (this.shown < this.progress) this._raf = requestAnimationFrame(loop);
      else if (this.progress >= 100 && !this.isDone) this._finish();
    };
    this._raf = requestAnimationFrame(loop);
  }

  _paint() {
    const p = this.shown;
    const r = Math.round(p);
    const recipe = DRINKS[this.opts.drink] || DRINKS.espresso;
    this.$.liquid.style.transform = `translateY(${(H * (1 - recipe.fill * (p / 100))).toFixed(2)}px)`;
    this.$.fill.style.transform = `scaleX(${p / 100})`;
    this.$.num.textContent = r + " %";
    this.$.pct.textContent = r + "%";
    this.$.bar.setAttribute("aria-valuenow", String(r));
    this.card.classList.toggle("litha-pouring", p > 0 && p < 100);
    if (!this.isDone) {
      const steps = this.opts.steps || this.t.steps;
      let label = steps[0][1];
      for (const [at, txt] of steps) if (p >= at) label = txt;
      if (this.$.step.textContent !== label) this.$.step.textContent = label;
    }
  }

  _finish() {
    this.isDone = true;
    const o = this.opts;
    this.card.classList.remove("litha-pouring");
    this.card.classList.add("litha-done");
    if (o.closable === "done" || o.closable === true) this.card.classList.add("litha-closable");
    this.$.title.textContent = o.readyText || this.t.ready;
    this.$.step.textContent = this.t.enjoy;
    if (o.closable !== false) this.$.btn.focus({ preventScroll: true });
    clearInterval(this._tipTimer);
    if (typeof o.onDone === "function") o.onDone(this);
    if (o.autoClose !== false) this._closeTimer = setTimeout(() => this.hide(), Number(o.autoClose) || 0);
  }

  _startTips() {
    const tips = this.opts.tips === false ? [] : this.opts.tips || this.t.tips;
    if (!tips.length) return;
    let i = Math.floor(Math.random() * tips.length);
    this.$.tip.textContent = tips[i];
    clearInterval(this._tipTimer);
    this._tipTimer = setInterval(() => {
      this.$.tip.classList.add("is-out");
      setTimeout(() => {
        i = (i + 1) % tips.length;
        this.$.tip.textContent = tips[i];
        this.$.tip.classList.remove("is-out");
      }, 400);
    }, this.opts.tipInterval);
  }

  _stopSim() {
    clearInterval(this._simTimer);
    this._simTimer = 0;
  }

  _onKey(e) {
    if (e.key === "Escape") {
      const c = this.opts.closable;
      // en cas d'échec on peut toujours fermer : l'utilisateur ne doit jamais rester bloqué
      if (c === true || this.isFailed || (c === "done" && this.isDone)) this.hide();
    } else if (e.key === "Tab") {
      // garde le focus dans la fenêtre
      const f = [...this.card.querySelectorAll("button")].filter((b) => b.offsetParent !== null);
      if (!f.length) { e.preventDefault(); this.card.focus(); return; }
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }
}

/* ---------- Web Component : <litha-coffee-loader open progress="40" drink="latte"> ---------- */
function defineElement(tag = "litha-coffee-loader") {
  if (typeof customElements === "undefined" || customElements.get(tag)) return;
  customElements.define(
    tag,
    class extends HTMLElement {
      static get observedAttributes() { return ["open", "progress"]; }
      connectedCallback() {
        this.loader = new LithaLoader({
          drink: this.getAttribute("drink") || "espresso",
          lang: this.getAttribute("lang") || "fr",
          title: this.getAttribute("title") || null,
          onDone: () => this.dispatchEvent(new CustomEvent("litha-done")),
          onError: () => this.dispatchEvent(new CustomEvent("litha-error")),
          onClose: () => { this.removeAttribute("open"); this.dispatchEvent(new CustomEvent("litha-close")); },
        });
        this.attributeChangedCallback();
      }
      attributeChangedCallback() {
        if (!this.loader) return;
        if (this.hasAttribute("open")) this.loader.show(); else this.loader.hide();
        if (this.hasAttribute("progress")) this.loader.setProgress(this.getAttribute("progress"));
      }
      disconnectedCallback() { this.loader && this.loader.destroy(); }
    }
  );
}

const drinks = Object.keys(DRINKS);


LithaLoader.LithaLoader = LithaLoader;
LithaLoader.defineElement = defineElement;
LithaLoader.drinks = drinks;
return LithaLoader;
});
