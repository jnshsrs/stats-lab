/* Stats Lab · Varianzanalyse: ANOVA als Regression
   1 Dummy-Kodierung, Koeffizienten als Mittelwertdifferenzen, R² = η²; 2 zwei Gruppen: t-Test, ANOVA und Regression, F = t². */
(() => {
"use strict";
const $ = id => document.getElementById(id);
const { fmt, rng, rnorm, frame, mean, sd, pick } = window.GM;
const { fcdf, tcdf, tinv, lgamma } = window.REG;
const { NM, NS, COL, n, BASE, anova, t2, groups, bar, fdens, finv, tdens, fp, tz, dots } = window.VA;
const TB = (t, fb) => window.katex ? texBlock(t) : fb;
/* ---------- 1 Dummy-Kodierung ---------- */
let ref = 0;
function draw1() {
  const eff = +$("eff").value, sw = +$("sdw").value;
  $("eff-v").textContent = `${eff} Punkte`; $("sdw-v").textContent = `${sw} Punkte`;
  const G = groups(eff, sw), A = anova(G), ot = [0, 1, 2].filter(j => j !== ref);
  const D = j => ot.map(o => +(o === j));
  // Ausschnitt der Datentabelle: je Gruppe zwei Personen
  $("tdum").innerHTML = `<thead><tr><th class="l">Person</th><th class="l">Gruppe</th><th>D<sub>1</sub>: ${NS[ot[0]]}</th><th>D<sub>2</sub>: ${NS[ot[1]]}</th><th>Belastung</th></tr></thead><tbody>${[0, 1, 2].flatMap(j => [0, 1].map(i => `<tr${j === ref ? ' class="dd"' : ""}><td class="l">${"ABC"[j]}${i + 1}</td><td class="l">${NM[j]}${j === ref ? " (Referenz)" : ""}</td><td>${D(j)[0]}</td><td>${D(j)[1]}</td><td>${fmt(G[j][i], 1)}</td></tr>`)).join("")}<tr><td colspan="5" class="l" style="color:var(--muted)">… insgesamt ${A.N} Personen</td></tr></tbody>`;
  // Regression mit Dummies: b0 = Referenzmittel, bj = Differenz zur Referenz
  const b = [A.ms[ref], ...ot.map(o => A.ms[o] - A.ms[ref])], se = [Math.sqrt(A.mse / n), Math.sqrt(A.mse * 2 / n), Math.sqrt(A.mse * 2 / n)];
  const R = b.map((v, i) => { const t = v / se[i]; return { v, se: se[i], t, p: 2 * (1 - tcdf(Math.abs(t), A.d2)) }; });
  const f = dots($("c1"), G, 900, 340, { lab: NM, ny: 4 });
  let s = "";
  const xr = f.sx(ref), yr = f.sy(A.ms[ref]);
  s += `<line x1="${f.P.L}" x2="${900 - f.P.R}" y1="${yr}" y2="${yr}" stroke="${COL[ref]}" stroke-width="1.5" stroke-dasharray="4 4"/><text x="${f.P.L + 6}" y="${yr + (ref !== 0 && A.ms[0] > A.ms[ref] ? 18 : -8)}" class="strong halo" style="fill:${COL[ref]}">b₀ = ${fmt(b[0], 1)} (Mittel der Referenz)</text>`;
  ot.forEach((o, i) => { const x = f.sx(o) + 92, y1 = f.sy(A.ms[o]); if (Math.abs(b[i + 1]) > 0.5) s += `<line x1="${x}" x2="${x}" y1="${yr}" y2="${y1}" stroke="var(--fg)" stroke-width="2.5" marker-end="url(#ar-c1)"/>`; s += `<text x="${o === 2 ? x - 8 : x + 8}" y="${(yr + y1) / 2 + 4}" text-anchor="${o === 2 ? "end" : "start"}" class="strong halo">b${["₁", "₂"][i]} = ${fmt(b[i + 1], 1)}</text>`; });
  $("c1").insertAdjacentHTML("beforeend", s);
  $("f1").innerHTML = TB(String.raw`\hat y = b_0 + b_1 D_1 + b_2 D_2 = ${tz(fmt(b[0], 1))} ${b[1] < 0 ? "-" : "+"} ${tz(fmt(Math.abs(b[1]), 1))}\cdot D_1 ${b[2] < 0 ? "-" : "+"} ${tz(fmt(Math.abs(b[2]), 1))}\cdot D_2`, `ŷ = ${fmt(b[0], 1)} + ${fmt(b[1], 1)}·D1 + ${fmt(b[2], 1)}·D2`);
  const lab = ["(Konstante)", `D<sub>1</sub> ${NS[ot[0]]}`, `D<sub>2</sub> ${NS[ot[1]]}`];
  $("treg").innerHTML = `<thead><tr><th></th><th>B</th><th>SE</th><th>t</th><th>Sig.</th></tr></thead><tbody>${R.map((r, i) => `<tr><td class="l">${lab[i]}</td><td>${fmt(r.v, 2)}</td><td>${fmt(r.se, 2)}</td><td>${fmt(r.t, 2)}</td><td>${fp(r.p)}</td></tr>`).join("")}</tbody>`;
  $("tmod").innerHTML = `<thead><tr><th></th><th>Regression</th><th>ANOVA</th></tr></thead><tbody><tr><td class="l">QS Modell / zwischen</td><td>${fmt(A.qz, 1)}</td><td>${fmt(A.qz, 1)}</td></tr><tr><td class="l">QS Residuen / innerhalb</td><td>${fmt(A.qi, 1)}</td><td>${fmt(A.qi, 1)}</td></tr><tr><td class="l">R² / η²</td><td>${fmt(A.eta, 3)}</td><td>${fmt(A.eta, 3)}</td></tr><tr class="tot"><td class="l">F(${A.d1}, ${A.d2})</td><td>${fmt(A.F, 2)}</td><td>${fmt(A.F, 2)}</td></tr><tr><td class="l">p</td><td>${fp(A.p)}</td><td>${fp(A.p)}</td></tr></tbody>`;
  $("cl1").innerHTML = `Die Konstante ist ${fmt(b[0], 1)}, das Mittel der Referenzgruppe „${NM[ref]}“. ${ot.map((o, i) => `b${["₁", "₂"][i]} = ${fmt(b[i + 1], 1)} ist der Abstand von „${NM[o]}“ zur Referenz`).join(", ")}. Wechseln Sie die Referenz: Die Koeffizienten ändern sich, weil sie andere Fragen beantworten. R² = ${fmt(A.eta, 3)} und F = ${fmt(A.F, 2)} bleiben gleich, denn das Modell sagt für jede Person weiterhin ihr Gruppenmittel vorher.`;
}
["eff", "sdw"].forEach(id => $(id).addEventListener("input", draw1));
$("ref").addEventListener("click", e => { const bt = pick(e, $("ref")); if (!bt) return; ref = +bt.dataset.r; draw1(); });

/* ---------- 2 Zwei Gruppen: F = t² ---------- */
function draw5() {
  const d = +$("d1").value, sw = +$("s1").value; $("d1-v").textContent = `${d} Punkte`; $("s1-v").textContent = `${sw} Punkte`;
  const G2 = groups(d, sw, 2), T = t2(G2[0], G2[1]), A2 = anova(G2);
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

["d1", "s1"].forEach(id => $(id).addEventListener("input", draw5));
draw1(); draw5();
})();
