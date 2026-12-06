/* Stats Lab · Varianzanalyse: gemeinsame Daten und Rechenwege für alle Stationen des Blocks
   Beispiel: Belastung pflegender Angehöriger (Zarit Burden Interview, 0 bis 88), drei Versorgungsformen, simuliert. */
(() => {
"use strict";
const { fmt, rng, rnorm, frame, mean, sd } = window.GM;
const { fcdf, tcdf, lgamma } = window.REG;
const NM = ["ohne Unterstützung", "Pflegeberatung", "Beratung + Angehörigengruppe"], NS = ["ohne", "Beratung", "Beratung + Gruppe"];
const COL = ["var(--kontrolle)", "var(--therapie)", "var(--beta-ink)"];
const n = 20, BASE = 40;
function anova(G) {
  const k = G.length, N = G.reduce((s, g) => s + g.length, 0), gm = mean(G.flat()), ms = G.map(mean);
  const qz = G.reduce((s, g, j) => s + g.length * (ms[j] - gm) ** 2, 0), qi = G.reduce((s, g, j) => s + g.reduce((a, v) => a + (v - ms[j]) ** 2, 0), 0);
  const d1 = k - 1, d2 = N - k, F = (qz / d1) / (qi / d2);
  return { gm, ms, qz, qi, F, p: 1 - fcdf(F, d1, d2), eta: qz / (qz + qi), mse: qi / d2, msb: qz / d1, d1, d2, N, k };
}
const t2 = (a, b) => { const s2 = ((a.length - 1) * sd(a) ** 2 + (b.length - 1) * sd(b) ** 2) / (a.length + b.length - 2), se = Math.sqrt(s2 * (1 / a.length + 1 / b.length)), t = (mean(a) - mean(b)) / se, df = a.length + b.length - 2; return { d: mean(a) - mean(b), se, t, df, p: 2 * (1 - tcdf(Math.abs(t), df)) }; };
// feste Zufallszahlen, je Gruppe auf Mittel 0 und SD 1 standardisiert: Gruppenmittel und SD folgen exakt den Reglern
const Z = (() => { const u = rng(42), z = rnorm(u); return [0, 1, 2].map(() => { const v = Array.from({ length: n }, () => z()), m = mean(v), s = sd(v); return v.map(x => (x - m) / s); }); })();
const groups = (eff, sw, k = 3) => { const mu = k === 2 ? [BASE, BASE - eff] : [BASE, BASE - eff / 2, BASE - eff]; return mu.map((m, j) => Z[j].map(x => m + sw * x)); };
const bar = (lab, v, max, col, val) => `<div class="row"><span>${lab}</span><div class="bar"><i style="width:${Math.min(100, v / max * 100).toFixed(1)}%;background:${col}"></i></div><span class="val">${val}</span></div>`;
const fdens = (x, a, b) => x <= 0 ? 0 : Math.exp(lgamma((a + b) / 2) - lgamma(a / 2) - lgamma(b / 2) + (a / 2) * Math.log(a / b) + (a / 2 - 1) * Math.log(x) - ((a + b) / 2) * Math.log(1 + a * x / b));
const finv = (p, a, b) => { let lo = 0, hi = 100; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (fcdf(m, a, b) < p) lo = m; else hi = m; } return (lo + hi) / 2; };
const tdens = (x, df) => Math.exp(lgamma((df + 1) / 2) - lgamma(df / 2) - 0.5 * Math.log(df * Math.PI) - ((df + 1) / 2) * Math.log(1 + x * x / df));
const fp = p => p < 0.001 ? "< 0,001" : fmt(p, 3);
const tz = x => String(x).replace(/\./g, "{.}").replace(/,/g, "{,}").replace(/−/g, "-");
/* Punktdiagramm mehrerer Gruppen mit Gruppenmitteln */
function dots(el, G, W, H, opt = {}) {
  const k = G.length, f = frame(W, H, -0.6, k - 0.4, 0, 88, { P: { L: 50, R: 12, T: 12, B: opt.lab ? 44 : 20 }, nx: 0, ny: opt.ny ?? 4, yl: opt.yl ?? "Belastung (ZBI)" });
  let s = f.s; const gm = mean(G.flat()), m0 = G[0].length, sp = Math.min(7, (W - 80) / k / (m0 + 12));
  if (opt.grand) s += `<line x1="${f.P.L}" x2="${W - f.P.R}" y1="${f.sy(gm)}" y2="${f.sy(gm)}" stroke="var(--beta-ink)" stroke-width="2" stroke-dasharray="7 5"/>`;
  G.forEach((g, j) => { const x0 = f.sx(j), m = mean(g), c = opt.cols ? opt.cols[j] : COL[j];
    g.forEach((v, i) => s += `<circle cx="${x0 - sp * m0 / 2 + (i + 0.5) * sp}" cy="${f.sy(v)}" r="${sp > 5 ? 3.4 : 2.8}" fill="${c}"/>`);
    s += `<line x1="${x0 - sp * m0 / 2 - 6}" x2="${x0 + sp * m0 / 2 + 6}" y1="${f.sy(m)}" y2="${f.sy(m)}" stroke="var(--fg)" stroke-width="3"/>`;
    if (opt.grand && Math.abs(m - gm) > 0.8) s += `<line x1="${x0 + sp * m0 / 2 + 12}" x2="${x0 + sp * m0 / 2 + 12}" y1="${f.sy(gm)}" y2="${f.sy(m)}" stroke="var(--fg)" stroke-width="2.5" marker-end="url(#ar-${el.id})"/>`;
    if (opt.lab) s += `<text x="${x0}" y="${H - 44 + 18}" text-anchor="middle" class="strong">${opt.lab[j]}</text><text x="${x0}" y="${H - 44 + 34}" text-anchor="middle">M = ${fmt(m, 1)}</text>`; });
  el.innerHTML = `<defs><marker id="ar-${el.id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--fg)"/></marker></defs>` + s;
  return f;
}
window.VA = { NM, NS, COL, n, BASE, anova, t2, Z, groups, bar, fdens, finv, tdens, fp, tz, dots };
})();
