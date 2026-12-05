/* Stats Lab · Einfaktorielle ANOVA: vom t-Test zur Varianzanalyse
   Pflegende Angehörige, Belastung (Zarit Burden Interview), drei Versorgungsformen, simuliert.
   1 t-Test als Signal/Rauschen, dritte Gruppe; 2 α-Inflation durch drei t-Tests; 3 neues Signal und Rauschen (Bild A/B, Streuungszerlegung);
   4 warum F unter H0 um 1 liegt, F-Verteilung; 5 zwei Gruppen: F = t²; 6 Bonferroni-Paarvergleiche. */
(() => {
"use strict";
const $ = id => document.getElementById(id);
const { fmt, rng, rnorm, frame, mean, sd, pick } = window.GM;
const { fcdf, tcdf, tinv, lgamma } = window.REG;
const TB = (t, fb) => window.katex ? texBlock(t) : fb;
const tz = x => String(x).replace(/\./g, "{.}").replace(/,/g, "{,}").replace(/−/g, "-");
const fp = p => p < 0.001 ? "< 0,001" : fmt(p, 3);
const NM = ["ohne Unterstützung", "Pflegeberatung", "Beratung + Angehörigengruppe"], COL = ["var(--kontrolle)", "var(--therapie)", "var(--beta-ink)"];
const n = 20, BASE = 40;
function anova(G) {
  const k = G.length, N = G.reduce((s, g) => s + g.length, 0), gm = mean(G.flat()), ms = G.map(mean);
  const qz = G.reduce((s, g, j) => s + g.length * (ms[j] - gm) ** 2, 0), qi = G.reduce((s, g, j) => s + g.reduce((a, v) => a + (v - ms[j]) ** 2, 0), 0);
  const d1 = k - 1, d2 = N - k, F = (qz / d1) / (qi / d2);
  return { gm, ms, qz, qi, F, p: 1 - fcdf(F, d1, d2), eta: qz / (qz + qi), mse: qi / d2, msb: qz / d1, d1, d2 };
}
const t2 = (a, b) => { const s2 = ((a.length - 1) * sd(a) ** 2 + (b.length - 1) * sd(b) ** 2) / (a.length + b.length - 2), se = Math.sqrt(s2 * (1 / a.length + 1 / b.length)), t = (mean(a) - mean(b)) / se, df = a.length + b.length - 2; return { d: mean(a) - mean(b), se, t, df, p: 2 * (1 - tcdf(Math.abs(t), df)) }; };
// feste Zufallszahlen, je Gruppe auf Mittel 0 und SD 1 standardisiert: Gruppenmittel und SD folgen exakt den Reglern
const Z = (() => { const u = rng(42), z = rnorm(u); return [0, 1, 2].map(() => { const v = Array.from({ length: n }, () => z()), m = mean(v), s = sd(v); return v.map(x => (x - m) / s); }); })();
const groups = (eff, sw, k = 3) => { const mu = k === 2 ? [BASE, BASE - eff] : [BASE, BASE - eff / 2, BASE - eff]; return mu.map((m, j) => Z[j].map(x => m + sw * x)); };
const bar = (lab, v, max, col, val) => `<div class="row"><span>${lab}</span><div class="bar"><i style="width:${Math.min(100, v / max * 100).toFixed(1)}%;background:${col}"></i></div><span class="val">${val}</span></div>`;

/* Punktdiagramm mehrerer Gruppen mit Gruppenmitteln (für Abschnitt 1 und Bild A/B) */
function dots(el, G, W, H, opt = {}) {
  const k = G.length, f = frame(W, H, -0.6, k - 0.4, 0, 88, { P: { L: 50, R: 12, T: 12, B: opt.lab ? 44 : 20 }, nx: 0, ny: opt.ny ?? 4, yl: opt.yl ?? "Belastung (ZBI)" });
  let s = f.s; const gm = mean(G.flat()), sp = Math.min(7, (W - 80) / k / (n + 12));
  if (opt.grand) s += `<line x1="${f.P.L}" x2="${W - f.P.R}" y1="${f.sy(gm)}" y2="${f.sy(gm)}" stroke="var(--beta-ink)" stroke-width="2" stroke-dasharray="7 5"/>`;
  G.forEach((g, j) => { const x0 = f.sx(j), m = mean(g), c = opt.cols ? opt.cols[j] : COL[j];
    g.forEach((v, i) => s += `<circle cx="${x0 - sp * n / 2 + (i + 0.5) * sp}" cy="${f.sy(v)}" r="${sp > 5 ? 3.4 : 2.8}" fill="${c}"/>`);
    s += `<line x1="${x0 - sp * n / 2 - 6}" x2="${x0 + sp * n / 2 + 6}" y1="${f.sy(m)}" y2="${f.sy(m)}" stroke="var(--fg)" stroke-width="3"/>`;
    if (opt.grand && Math.abs(m - gm) > 0.8) s += `<line x1="${x0 + sp * n / 2 + 12}" x2="${x0 + sp * n / 2 + 12}" y1="${f.sy(gm)}" y2="${f.sy(m)}" stroke="var(--fg)" stroke-width="2.5" marker-end="url(#ar-${el.id})"/>`;
    if (opt.lab) s += `<text x="${x0}" y="${H - 44 + 18}" text-anchor="middle" class="strong">${opt.lab[j]}</text><text x="${x0}" y="${H - 44 + 34}" text-anchor="middle">M = ${fmt(m, 1)}</text>`; });
  el.innerHTML = `<defs><marker id="ar-${el.id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--fg)"/></marker></defs>` + s;
  return f;
}

/* ---------- 1 Vom t-Test zu drei Gruppen ---------- */
let k1 = 2;
function draw1() {
  const d = +$("d1").value, sw = +$("s1").value; $("d1-v").textContent = `${d} Punkte`; $("s1-v").textContent = `${sw} Punkte`;
  const G = groups(d, sw, k1), labs = k1 === 2 ? [NM[0], NM[2]] : NM, cols = k1 === 2 ? [COL[0], COL[2]] : COL;
  dots($("c1"), G, 900, 320, { lab: labs, cols });
  const T = t2(G[0], G[G.length - 1]);
  if (k1 === 2) {
    const mx = Math.max(16, Math.abs(T.d), T.se);
    $("sn1").innerHTML = bar("Signal: Differenz der Mittel", Math.abs(T.d), mx, "var(--therapie)", fmt(Math.abs(T.d), 1)) + bar("Rauschen: Standardfehler", T.se, mx, "var(--kontrolle)", fmt(T.se, 2)) + bar("t = Signal ÷ Rauschen", Math.abs(T.t), Math.max(6, Math.abs(T.t)), "var(--fg)", fmt(Math.abs(T.t), 2));
    $("f1").innerHTML = TB(String.raw`t = \frac{\text{Signal}}{\text{Rauschen}} = \frac{\bar x_1 - \bar x_2}{SE} = \frac{${tz(fmt(T.d, 1))}}{${tz(fmt(T.se, 2))}} = ${tz(fmt(T.t, 2))}, \quad p = ${tz(fp(T.p))}`, `t = ${fmt(T.t, 2)}`);
    $("cl1").innerHTML = `Das Signal ist ${fmt(Math.abs(T.d), 1)} Punkte, das Rauschen ${fmt(T.se, 2)}: Das Signal ist ${fmt(Math.abs(T.t), 1)}-mal so groß wie das Rauschen${Math.abs(T.t) > 2.02 ? ", genug für Signifikanz (kritischer Wert bei 38 df etwa 2,02)" : ", zu wenig für Signifikanz (kritischer Wert bei 38 df etwa 2,02)"}. Mehr Streuung macht das Rauschen größer und t kleiner, auch wenn die Mittelwerte gleich bleiben. Nehmen Sie jetzt eine dritte Gruppe dazu.`;
  } else {
    const P = [[0, 1], [0, 2], [1, 2]].map(([a, b]) => ({ a, b, d: mean(G[a]) - mean(G[b]) }));
    const mx = Math.max(16, ...P.map(q => Math.abs(q.d)));
    $("sn1").innerHTML = P.map(q => bar(`Differenz ${q.a + 1} − ${q.b + 1}`, Math.abs(q.d), mx, "var(--therapie)", fmt(Math.abs(q.d), 1))).join("") + bar("Rauschen: Standardfehler", T.se, mx, "var(--kontrolle)", fmt(T.se, 2));
    $("f1").innerHTML = TB(String.raw`t = \frac{\;?\;}{SE} \qquad \text{drei Differenzen, aber nur ein Zähler}`, "t = ? / SE");
    $("cl1").innerHTML = `Mit drei Gruppen gibt es drei Differenzen (1 gegen 2, 1 gegen 3, 2 gegen 3). Welche davon ist das Signal? Der t-Test hat nur Platz für eine. Zwei Auswege liegen nahe: alle drei Paare einzeln testen (Abschnitt 2) oder ein neues Signal definieren, das alle Gruppen auf einmal erfasst (Abschnitt 3).`;
  }
  draw5();
}
["d1", "s1"].forEach(id => $(id).addEventListener("input", draw1));
$("k1").addEventListener("click", e => { const b = pick(e, $("k1")); if (!b) return; k1 = +b.dataset.k; draw1(); });

/* ---------- 2 α-Inflation ---------- */
let simN = 0, anyT = 0, anyF = 0, seed = 100;
function bar2(lab, v, col) { return `<div class="row"><span>${lab}</span><div class="bar"><i style="width:${Math.min(100, v * 100 / 0.3)}%;background:${col}"></i><b style="position:absolute;left:${0.05 * 100 / 0.3}%;top:-3px;bottom:-3px;width:2px;background:var(--fg)"></b></div><span class="val">${simN ? fmt(v * 100, 1) + " %" : "–"}</span></div>`; }
function draw2() {
  $("mt").innerHTML = bar2("mindestens ein t-Test signifikant", simN ? anyT / simN : 0, "var(--beta-ink)") + bar2("ANOVA signifikant", simN ? anyF / simN : 0, "var(--therapie)");
  $("sim-n").textContent = simN ? `${simN.toLocaleString("de-DE")} Studien, je 3 × 20 Personen; Strich bei 5 %` : "";
  $("tk").innerHTML = `<thead><tr><th>Gruppen k</th><th>Paarvergleiche</th><th>Chance auf mindestens einen Fehlalarm</th></tr></thead><tbody>${[2, 3, 4, 5, 6].map(g => { const m = g * (g - 1) / 2; return `<tr${g === 3 ? ' class="dd"' : ""}><td>${g}</td><td>${m}</td><td>${fmt((1 - 0.95 ** m) * 100, 1)} %</td></tr>`; }).join("")}</tbody>`;
  $("cl2s").innerHTML = simN ? `In ${fmt(anyT / simN * 100, 1)} % der Studien war mindestens einer der drei t-Tests signifikant, obwohl es keinen Unterschied gibt; die ANOVA lag bei ${fmt(anyF / simN * 100, 1)} %, also bei den vereinbarten 5 %. Die Tabelle zeigt die Faustrechnung 1 − 0,95<sup>m</sup> für m unabhängige Tests, bei drei Tests etwa 14 %. Weil sich die drei Paarvergleiche Gruppen teilen, liegt der simulierte Wert etwas darunter.` : "Bei drei Gruppen gibt es drei Paarvergleiche. Wie oft schlägt mindestens einer an, wenn es keinen Unterschied gibt? Starten Sie die Simulation.";
}
$("sim").addEventListener("click", () => {
  const u = rng(seed++), z = rnorm(u);
  for (let s = 0; s < 1000; s++) {
    const G = [0, 1, 2].map(() => Array.from({ length: n }, () => 30 + 12 * z()));
    if (t2(G[0], G[1]).p < 0.05 || t2(G[0], G[2]).p < 0.05 || t2(G[1], G[2]).p < 0.05) anyT++;
    if (anova(G).p < 0.05) anyF++;
    simN++;
  }
  draw2();
});
draw2();

/* ---------- 3 Neues Signal, neues Rauschen ---------- */
function drawAB() {
  const d = +$("dab").value; $("dab-v").textContent = `${d} Punkte`;
  const out = [["cA", "mA", 5], ["cB", "mB", 15]].map(([c, m, sw]) => { const G = groups(d, sw), A = anova(G); dots($(c), G, 440, 300, { grand: true, ny: 4 }); return { m, A }; });
  const mx = Math.max(...out.flatMap(o => [o.A.msb, o.A.mse]), 1);
  out.forEach(({ m, A }) => $(m).innerHTML = bar("Signal: MQ zwischen", A.msb, mx, "var(--therapie)", fmt(A.msb, 0)) + bar("Rauschen: MQ innerhalb", A.mse, mx, "var(--kontrolle)", fmt(A.mse, 0)) + `<div class="row"><span><b>F = Signal ÷ Rauschen</b></span><span></span><span class="val">${fmt(A.F, 2)}</span></div><div class="row"><span>p</span><span></span><span class="val">${fp(A.p)}</span></div>`);
  const [a, b] = out.map(o => o.A);
  $("clab").innerHTML = d === 0 ? "Ohne Abstand gibt es kein Signal; beide F-Werte liegen bei null. Ziehen Sie den Regler nach rechts." : `Das Signal ist in beiden Bildern gleich: MQ zwischen = ${fmt(a.msb, 0)}. In Bild A ist das Rauschen klein (${fmt(a.mse, 0)}), F = ${fmt(a.F, 1)}; in Bild B ist es neunmal so groß (${fmt(b.mse, 0)}, dreifache SD), F = ${fmt(b.F, 2)}. Entscheidend ist nicht das Signal allein, sondern sein Verhältnis zum Rauschen. Genau wie beim t-Test.`;
}
$("dab").addEventListener("input", drawAB);

let G = [], A = null;
function draw3() {
  const eff = +$("eff").value, sw = +$("sdw").value;
  $("eff-v").textContent = `${fmt(eff, 0)} Punkte`; $("sdw-v").textContent = `${fmt(sw, 0)} Punkte`;
  G = groups(eff, sw); A = anova(G);
  const f = frame(900, 380, -0.6, 2.6, 0, 88, { P: { L: 56, R: 16, T: 14, B: 46 }, nx: 0, ny: 8, yl: "Belastung (ZBI, 0 bis 88)" });
  let s = f.s;
  s += `<line x1="${f.P.L}" x2="${900 - f.P.R}" y1="${f.sy(A.gm)}" y2="${f.sy(A.gm)}" stroke="var(--beta-ink)" stroke-width="2" stroke-dasharray="7 5"/><text x="${f.P.L + 6}" y="${f.sy(A.gm) - 6}" style="fill:var(--beta-ink)" class="strong halo">Gesamtmittel ${fmt(A.gm, 1)}</text>`;
  G.forEach((g, j) => {
    const x0 = f.sx(j);
    g.forEach((v, i) => { const x = x0 - 70 + (i + 0.5) * 7; s += `<line x1="${x}" x2="${x}" y1="${f.sy(A.ms[j])}" y2="${f.sy(v)}" stroke="${COL[j]}" stroke-opacity=".35"/><circle cx="${x}" cy="${f.sy(v)}" r="3.4" fill="${COL[j]}"/>`; });
    s += `<line x1="${x0 - 80}" x2="${x0 + 80}" y1="${f.sy(A.ms[j])}" y2="${f.sy(A.ms[j])}" stroke="var(--fg)" stroke-width="3"/>`;
    if (Math.abs(A.ms[j] - A.gm) > 0.8) s += `<line x1="${x0 + 88}" x2="${x0 + 88}" y1="${f.sy(A.gm)}" y2="${f.sy(A.ms[j])}" stroke="var(--fg)" stroke-width="2.5" marker-end="url(#ar)"/>`;
    s += `<text x="${x0}" y="${380 - 46 + 18}" text-anchor="middle" class="strong">${NM[j]}</text><text x="${x0}" y="${380 - 46 + 34}" text-anchor="middle">M = ${fmt(A.ms[j], 1)}</text>`;
  });
  $("c2").innerHTML = `<defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--fg)"/></marker></defs>` + s;
  const qt = A.qz + A.qi, w = v => (v / qt * 100).toFixed(1);
  $("qs").innerHTML = `<div class="row"><span>zwischen den Gruppen (Signal)</span><div class="bar"><i style="width:${w(A.qz)}%;background:var(--therapie)"></i></div><span class="val">${fmt(A.qz / qt * 100, 0)} %</span></div><div class="row"><span>innerhalb der Gruppen (Rauschen)</span><div class="bar"><i style="width:${w(A.qi)}%;background:var(--kontrolle)"></i></div><span class="val">${fmt(A.qi / qt * 100, 0)} %</span></div>`;
  $("f2").innerHTML = TB(String.raw`F = \frac{\text{Signal}}{\text{Rauschen}} = \frac{MQ_{\text{zwischen}}}{MQ_{\text{innerhalb}}} = \frac{${tz(fmt(A.qz, 1))} / ${A.d1}}{${tz(fmt(A.qi, 1))} / ${A.d2}} = \frac{${tz(fmt(A.msb, 1))}}{${tz(fmt(A.mse, 1))}} = ${tz(fmt(A.F, 2))}, \qquad \eta^2 = \frac{QS_{\text{zwischen}}}{QS_{\text{gesamt}}} = ${tz(fmt(A.eta, 2))}`, `F = ${fmt(A.F, 2)}, η² = ${fmt(A.eta, 2)}`);
  $("t2").innerHTML = `<thead><tr><th>Quelle</th><th>Quadratsumme</th><th>df</th><th>Mittlere Quadratsumme</th><th>F</th><th>Sig.</th></tr></thead><tbody><tr><td>Zwischen den Gruppen</td><td>${fmt(A.qz, 1)}</td><td>${A.d1}</td><td>${fmt(A.msb, 1)}</td><td>${fmt(A.F, 2)}</td><td>${fp(A.p)}</td></tr><tr><td>Innerhalb der Gruppen</td><td>${fmt(A.qi, 1)}</td><td>${A.d2}</td><td>${fmt(A.mse, 1)}</td><td></td><td></td></tr><tr class="tot"><td>Gesamt</td><td>${fmt(qt, 1)}</td><td>${A.d1 + A.d2}</td><td></td><td></td><td></td></tr></tbody>`;
  $("cl2").innerHTML = `${A.p < 0.05 ? `Mit F = ${fmt(A.F, 2)} ist das Signal größer, als bei reinem Zufall zu erwarten wäre (p = ${fp(A.p)}).` : `Mit F = ${fmt(A.F, 2)} ist das Signal nicht größer, als bei reinem Zufall zu erwarten wäre (p = ${fp(A.p)}).`} η² = ${fmt(A.eta, 2)} heißt: ${fmt(A.eta * 100, 0)} % der Unterschiede in der Belastung gehen auf die Versorgungsform zurück. Die mittleren Quadratsummen sind Quadratsummen geteilt durch ihre Freiheitsgrade, also Varianzen: deshalb „Varianzanalyse“.`;
  draw3F(); draw6();
}
["eff", "sdw"].forEach(id => $(id).addEventListener("input", draw3));

/* ---------- 4 Warum F unter H0 um 1 liegt ---------- */
const fdens = (x, a, b) => x <= 0 ? 0 : Math.exp(lgamma((a + b) / 2) - lgamma(a / 2) - lgamma(b / 2) + (a / 2) * Math.log(a / b) + (a / 2 - 1) * Math.log(x) - ((a + b) / 2) * Math.log(1 + a * x / b));
const finv = (p, a, b) => { let lo = 0, hi = 100; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (fcdf(m, a, b) < p) lo = m; else hi = m; } return (lo + hi) / 2; };
let h4 = 0, S4 = null, seed4 = 500;
const SIG = 12;
$("f4").innerHTML = TB(String.raw`E(MQ_{\text{innerhalb}}) = \sigma^2 \qquad E(MQ_{\text{zwischen}}) = \sigma^2 + \frac{n \sum_j (\mu_j - \mu)^2}{k - 1} \qquad \text{unter } H_0: \; \mu_1 = \mu_2 = \mu_3 \;\Rightarrow\; F \approx \frac{\sigma^2}{\sigma^2} = 1`, "E(MQ innerhalb) = σ², E(MQ zwischen) = σ² + Signal");
function sim4() {
  const u = rng(seed4++), z = rnorm(u), mu = h4 ? [BASE, BASE - 5, BASE - 10] : [BASE, BASE, BASE], R = { w: [], b: [], F: [] };
  for (let s = 0; s < 1000; s++) { const A4 = anova(mu.map(m => Array.from({ length: n }, () => m + SIG * z()))); R.w.push(A4.mse); R.b.push(A4.msb); R.F.push(A4.F); }
  S4 = R; draw4();
}
function draw4() {
  const xm = h4 ? 2400 : 800, nb = 40, bw = xm / nb, hist = v => { const h = Array(nb).fill(0); v.forEach(x => { if (x < xm) h[Math.floor(x / bw)]++; }); return h; };
  const f = frame(900, 300, 0, xm, 0, 1, { P: { L: 30, R: 16, T: 14, B: 46 }, nx: 6, ny: 0, xl: "mittlere Quadratsumme in 1.000 simulierten Studien", fx: v => fmt(v, 0) });
  let s = f.s;
  if (S4) {
    const hw = hist(S4.w), hb = hist(S4.b), mx = Math.max(...hw, ...hb);
    const draw = (h, col, op) => h.map((c, i) => c ? `<rect x="${f.sx(i * bw) + 1}" y="${f.sy(c / mx)}" width="${f.sx(bw) - f.sx(0) - 2}" height="${f.sy(0) - f.sy(c / mx)}" fill="${col}" fill-opacity="${op}"/>` : "").join("");
    s += draw(hb, "var(--therapie)", 0.8) + draw(hw, "var(--kontrolle)", 0.6);
    const mw = mean(S4.w), mb = mean(S4.b), mF = mean(S4.F);
    s += `<line x1="${f.sx(mb)}" x2="${f.sx(mb)}" y1="${f.sy(0)}" y2="${f.sy(1)}" stroke="var(--therapie)" stroke-width="2.5"/><text x="${f.sx(mb) + 6}" y="${f.sy(0.74)}" class="strong halo" style="fill:var(--therapie)">Mittel zwischen ${fmt(mb, 0)}</text>`;
    s += `<text x="${f.sx(mw) + 6}" y="${f.sy(1.0) + 4}" class="strong halo" style="fill:var(--kontrolle-ink)">Mittel innerhalb ${fmt(mw, 0)}</text>`;
    $("cl4").innerHTML = h4 ? `Mit echtem Unterschied bleibt MQ innerhalb bei σ² (Mittel ${fmt(mw, 0)}), MQ zwischen wandert nach rechts (Mittel ${fmt(mb, 0)}): σ² plus das Signal 20 · (25 + 0 + 25) ÷ 2 = 500, zusammen etwa 644. Das mittlere F liegt bei ${fmt(mF, 2)}.` : `Ohne echten Unterschied liegen beide um σ² = 144: MQ innerhalb im Mittel bei ${fmt(mw, 0)}, MQ zwischen bei ${fmt(mb, 0)}. MQ zwischen streut stärker, weil sie nur auf drei Gruppenmitteln beruht; einzelne sehr große Werte liegen außerhalb der Achse. Das mittlere F über alle Studien: ${fmt(mF, 2)}.`;
  } else $("cl4").innerHTML = "Starten Sie die Simulation: 1.000 Studien mit je drei Gruppen à 20 Personen, Streuung σ = 12.";
  s += `<line x1="${f.sx(144)}" x2="${f.sx(144)}" y1="${f.sy(0)}" y2="${f.sy(1)}" stroke="var(--fg)" stroke-width="2" stroke-dasharray="6 4"/><text x="${f.sx(144) - 6}" y="${f.sy(0.55)}" text-anchor="end" class="strong halo">σ² = 144</text>`;
  $("c4").innerHTML = s;
}
$("h4").addEventListener("click", e => { const b = pick(e, $("h4")); if (!b) return; h4 = +b.dataset.h; if (S4) sim4(); else draw4(); });
$("sim4").addEventListener("click", sim4);

function draw3F() {
  const FK = finv(0.95, A.d1, A.d2), xm = Math.max(8, Math.ceil(A.F + 1));
  const f = frame(900, 300, 0, xm, 0, 1.05, { P: { L: 50, R: 16, T: 14, B: 46 }, nx: 8, ny: 0, xl: `F (df = ${A.d1} und ${A.d2})`, fx: v => fmt(v, 0) });
  const path = (a, b, close) => { let d = ""; for (let x = a; x <= b + 1e-9; x += (b - a) / 200) d += (d ? "L" : "M") + f.sx(x).toFixed(1) + "," + f.sy(fdens(x, A.d1, A.d2)).toFixed(1); return close ? `M${f.sx(a)},${f.sy(0)}L` + d.slice(1) + `L${f.sx(b)},${f.sy(0)}Z` : d; };
  let s = f.s + `<path d="${path(FK, xm, 1)}" fill="var(--alpha-fill)"/>`;
  if (A.F < xm) s += `<path d="${path(Math.max(A.F, 0.001), xm, 1)}" fill="var(--therapie)" fill-opacity=".55"/>`;
  s += `<path d="${path(0.001, xm)}" fill="none" stroke="var(--fg)" stroke-width="2"/>`;
  s += `<line x1="${f.sx(FK)}" x2="${f.sx(FK)}" y1="${f.sy(0)}" y2="${f.sy(0.55)}" stroke="var(--fg)" stroke-dasharray="5 4"/><text x="${f.sx(FK) + 6}" y="${f.sy(0.5)}" class="strong">kritischer Wert ${fmt(FK, 2)}</text>`;
  s += `<line x1="${f.sx(A.F)}" x2="${f.sx(A.F)}" y1="${f.sy(0)}" y2="${f.sy(0.9)}" stroke="var(--therapie)" stroke-width="3"/><text x="${f.sx(A.F) + (A.F > xm * 0.7 ? -6 : 6)}" y="${f.sy(0.85)}" text-anchor="${A.F > xm * 0.7 ? "end" : "start"}" class="strong">beobachtet F = ${fmt(A.F, 2)}, p = ${fp(A.p)}</text>`;
  $("c3").innerHTML = s;
  $("cl3").innerHTML = `Bei ${A.d1} und ${A.d2} Freiheitsgraden liegt der kritische Wert bei F = ${fmt(FK, 2)}. Das beobachtete F = ${fmt(A.F, 2)} liegt ${A.F > FK ? "im Ablehnungsbereich: H0 wird verworfen" : "darunter: H0 wird beibehalten"}. Die Verteilung hat ihren Schwerpunkt um 1, wie die Simulation oben gezeigt hat.`;
}

/* ---------- 5 Zwei Gruppen: F = t² ---------- */
const tdens = (x, df) => Math.exp(lgamma((df + 1) / 2) - lgamma(df / 2) - 0.5 * Math.log(df * Math.PI) - ((df + 1) / 2) * Math.log(1 + x * x / df));
function draw5() {
  const d = +$("d1").value, sw = +$("s1").value, G2 = groups(d, sw, 2), T = t2(G2[0], G2[1]), A2 = anova(G2);
  $("t5t").innerHTML = `<thead><tr><th></th><th>Wert</th></tr></thead><tbody><tr><td>Differenz der Mittel</td><td>${fmt(T.d, 2)}</td></tr><tr><td>Standardfehler</td><td>${fmt(T.se, 3)}</td></tr><tr><td>t</td><td>${fmt(T.t, 3)}</td></tr><tr><td>df</td><td>${T.df}</td></tr><tr class="tot"><td>p (zweiseitig)</td><td>${fp(T.p)}</td></tr></tbody>`;
  $("t5a").innerHTML = `<thead><tr><th>Quelle</th><th>QS</th><th>df</th><th>MQ</th><th>F</th></tr></thead><tbody><tr><td>zwischen</td><td>${fmt(A2.qz, 1)}</td><td>${A2.d1}</td><td>${fmt(A2.msb, 1)}</td><td>${fmt(A2.F, 3)}</td></tr><tr><td>innerhalb</td><td>${fmt(A2.qi, 1)}</td><td>${A2.d2}</td><td>${fmt(A2.mse, 1)}</td><td></td></tr><tr class="tot"><td>p (F-Test)</td><td colspan="4" style="text-align:right">${fp(A2.p)}</td></tr></tbody>`;
  $("f5").innerHTML = TB(String.raw`t^2 = ${tz(fmt(T.t, 3))}^2 = ${tz(fmt(T.t ** 2, 3))} = F, \qquad p_t = ${tz(fp(T.p))} = p_F`, `t² = ${fmt(T.t ** 2, 3)} = F`);
  // t zweiseitig gegen F rechtsseitig
  const ta = Math.abs(T.t), tm = Math.max(4, ta + 0.5);
  const ft = frame(440, 240, -tm, tm, 0, 0.42, { P: { L: 20, R: 12, T: 14, B: 40 }, nx: 4, ny: 0, xl: "t", fx: v => fmt(v, 0) });
  const pt = (a, b, close) => { let dd = ""; for (let x = a; x <= b + 1e-9; x += (b - a) / 120) dd += (dd ? "L" : "M") + ft.sx(x).toFixed(1) + "," + ft.sy(tdens(x, T.df)).toFixed(1); return close ? `M${ft.sx(a)},${ft.sy(0)}L` + dd.slice(1) + `L${ft.sx(b)},${ft.sy(0)}Z` : dd; };
  let s = ft.s + (ta < tm ? `<path d="${pt(ta, tm, 1)}" fill="var(--therapie)" fill-opacity=".6"/><path d="${pt(-tm, -ta, 1)}" fill="var(--therapie)" fill-opacity=".6"/>` : "") + `<path d="${pt(-tm, tm)}" fill="none" stroke="var(--fg)" stroke-width="2"/>`;
  s += `<text x="${ft.sx(0)}" y="${ft.sy(0.2)}" text-anchor="middle" class="strong halo">±${fmt(ta, 2)}</text>`;
  $("c5t").innerHTML = s;
  const F = T.t ** 2, fmx = Math.max(10, F + 2);
  const ff = frame(440, 240, 0, fmx, 0, 1.05, { P: { L: 20, R: 12, T: 14, B: 40 }, nx: 5, ny: 0, xl: "F (df = 1 und 38)", fx: v => fmt(v, 0) });
  const pf = (a, b, close) => { let dd = ""; for (let x = a; x <= b + 1e-9; x += (b - a) / 120) dd += (dd ? "L" : "M") + ff.sx(x).toFixed(1) + "," + ff.sy(Math.min(1.05, fdens(x, 1, T.df))).toFixed(1); return close ? `M${ff.sx(a)},${ff.sy(0)}L` + dd.slice(1) + `L${ff.sx(b)},${ff.sy(0)}Z` : dd; };
  s = ff.s + (F < fmx ? `<path d="${pf(Math.max(F, 0.02), fmx, 1)}" fill="var(--therapie)" fill-opacity=".6"/>` : "") + `<path d="${pf(0.02, fmx)}" fill="none" stroke="var(--fg)" stroke-width="2"/><text x="${ff.sx(Math.min(F, fmx * 0.8)) + 6}" y="${ff.sy(0.5)}" class="strong halo">F = ${fmt(F, 2)}</text>`;
  $("c5f").innerHTML = s;
  $("cl5").innerHTML = `Dieselben Daten, zwei Wege, ein Ergebnis: t = ${fmt(T.t, 3)}, t² = ${fmt(T.t ** 2, 3)}, F = ${fmt(A2.F, 3)}, und beide p-Werte sind ${fp(T.p)}. Die blau markierte Fläche ist links die Summe beider Ränder ab ±${fmt(ta, 2)}, rechts der eine Rand ab ${fmt(F, 2)}: dieselbe Zahl.`;
}

/* ---------- 6 Post-hoc ---------- */
function draw6() {
  const P = [[1, 0], [2, 0], [2, 1]], m = P.length, tc = tinv(1 - 0.05 / (2 * m), A.d2);
  const rows = P.map(([a, b]) => { const d = A.ms[a] - A.ms[b], se = Math.sqrt(A.mse * (2 / n)), p = Math.min(1, m * 2 * (1 - tcdf(Math.abs(d / se), A.d2))); return { a, b, d, lo: d - tc * se, hi: d + tc * se, p }; });
  $("t4").innerHTML = `<thead><tr><th>Vergleich</th><th>Differenz</th><th>95-%-KI (Bonferroni)</th><th>p (Bonferroni)</th></tr></thead><tbody>${rows.map(r => `<tr${r.p < 0.05 ? ' class="hl"' : ""}><td class="l">${NM[r.a]} − ${NM[r.b]}</td><td>${fmt(r.d, 1)}</td><td>${fmt(r.lo, 1)} bis ${fmt(r.hi, 1)}</td><td>${fp(r.p)}</td></tr>`).join("")}</tbody>`;
  const sig = rows.filter(r => r.p < 0.05);
  $("cl4b").innerHTML = A.p >= 0.05 ? "Die ANOVA ist nicht signifikant. Post-hoc-Vergleiche sind dann in der Regel nicht angezeigt; wer sie trotzdem rechnet, findet meist nichts oder sucht nach Zufallsbefunden." : sig.length ? `Signifikant nach Korrektur: ${sig.map(r => `${NM[r.a]} gegen ${NM[r.b]} (${fmt(r.d, 1)} Punkte)`).join("; ")}. Negative Differenzen heißen geringere Belastung.` : "Die ANOVA ist signifikant, aber kein Paarvergleich übersteht die Korrektur. Das kommt vor, wenn sich das Muster auf mehrere kleine Unterschiede verteilt.";
  $("rep").innerHTML = `„Die Belastung unterschied sich zwischen den Versorgungsformen ${A.p < 0.05 ? "" : "nicht "}signifikant, F(${A.d1}, ${A.d2}) = ${fmt(A.F, 2)}, p = ${fp(A.p)}, η² = ${fmt(A.eta, 2)}.${A.p < 0.05 && sig.length ? ` Paarvergleiche mit Bonferroni-Korrektur: ${sig.map(r => `${NM[r.a]} gegen ${NM[r.b]} ${fmt(r.d, 1)} Punkte (95-%-KI ${fmt(r.lo, 1)} bis ${fmt(r.hi, 1)})`).join("; ")}.` : ""}“`;
}

draw1(); drawAB(); draw3(); draw4();
})();
