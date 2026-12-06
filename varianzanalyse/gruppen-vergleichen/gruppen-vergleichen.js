/* Stats Lab · Varianzanalyse: Welche Gruppen unterscheiden sich?
   α-Inflation durch Paarvergleiche, Bonferroni-Post-hoc, geplanter Kontrast, Voraussetzungen. */
(() => {
"use strict";
const $ = id => document.getElementById(id);
const { fmt, rng, rnorm, frame, mean, sd, pick } = window.GM;
const { fcdf, tcdf, tinv, lgamma } = window.REG;
const { NM, NS, COL, n, BASE, anova, t2, groups, bar, fdens, finv, tdens, fp, tz, dots } = window.VA;
const TB = (t, fb) => window.katex ? texBlock(t) : fb;
/* ---------- 1 α-Inflation ---------- */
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


/* ---------- 2 Geplanter Kontrast ---------- */
let G = [], A = null, ct = 0;
const CW = [[1, -0.5, -0.5], [0, 1, -1]], CN = ["ohne Unterstützung gegen Mittel beider Unterstützungsformen", "Pflegeberatung gegen Beratung + Angehörigengruppe"];
function drawC() {
  const c = CW[ct], L = c.reduce((s, w, j) => s + w * A.ms[j], 0), se = Math.sqrt(A.mse * c.reduce((s, w) => s + w * w, 0) / n), t = L / se, p = 2 * (1 - tcdf(Math.abs(t), A.d2)), tc = tinv(0.975, A.d2);
  const XN = ["\\bar x_{\\text{ohne}}", "\\bar x_{\\text{Beratung}}", "\\bar x_{\\text{B+G}}"];
  const ex = c.map((w, j) => w === 0 ? "" : (w < 0 ? "-" : "+") + (Math.abs(w) === 1 ? "" : "\\tfrac12\\,") + XN[j]).filter(Boolean).join(" ").replace(/^\+/, "");
  $("fc").innerHTML = TB(String.raw`L = ${ex} = ${tz(fmt(L, 2))}, \qquad SE = \sqrt{MQ_{\text{innerhalb}} \sum c_j^2 / n} = ${tz(fmt(se, 2))}`, `L = ${fmt(L, 2)}`);
  $("tc").innerHTML = `<thead><tr><th>Kontrast</th><th>Gewichte</th><th>Wert</th><th>SE</th><th>t (df ${A.d2})</th><th>p</th><th>95-%-KI</th></tr></thead><tbody><tr><td class="l">${CN[ct]}</td><td style="white-space:nowrap">${c.map(w => w === 0.5 ? "½" : w === -0.5 ? "−½" : fmt(w, 0)).join(" | ")}</td><td>${fmt(L, 2)}</td><td>${fmt(se, 2)}</td><td>${fmt(t, 2)}</td><td>${fp(p)}</td><td>${fmt(L - tc * se, 1)} bis ${fmt(L + tc * se, 1)}</td></tr></tbody>`;
  $("clc").innerHTML = ct === 0 ? `Ohne Unterstützung liegt die Belastung im Mittel ${fmt(L, 1)} Punkte höher als mit Unterstützung (Mittel beider Formen), p = ${fp(p)}. Ein Test, eine Frage, kein Korrekturfaktor.` : `Die Angehörigengruppe zusätzlich zur Beratung senkt die Belastung um ${fmt(-L, 1)} Punkte gegenüber Beratung allein, p = ${fp(p)}. Diese Frage hätte die ANOVA allein nicht beantwortet.`;
}
$("ct").addEventListener("click", e => { const b = pick(e, $("ct")); if (!b) return; ct = +b.dataset.c; drawC(); });

/* ---------- 3 Post-hoc, Voraussetzungen, berichten ---------- */
function draw3() {
  const eff = +$("eff").value, sw = +$("sdw").value;
  $("eff-v").textContent = `${eff} Punkte`; $("sdw-v").textContent = `${sw} Punkte`;
  G = groups(eff, sw); A = anova(G);
  dots($("c3"), G, 900, 340, { lab: NM, grand: true });
  $("ftext").innerHTML = `Erst der globale Test: F(${A.d1}, ${A.d2}) = ${fmt(A.F, 2)}, p = ${fp(A.p)}, η² = ${fmt(A.eta, 2)}. ${A.p < 0.05 ? "Irgendwo gibt es einen Unterschied. Die Paarvergleiche zeigen, wo." : "Kein Hinweis auf Unterschiede."}`;
  drawC(); draw6();
}
["eff", "sdw"].forEach(id => $(id).addEventListener("input", draw3));
function draw6() {
  const P = [[1, 0], [2, 0], [2, 1]], m = P.length, tc = tinv(1 - 0.05 / (2 * m), A.d2);
  const rows = P.map(([a, b]) => { const d = A.ms[a] - A.ms[b], se = Math.sqrt(A.mse * (2 / n)), p = Math.min(1, m * 2 * (1 - tcdf(Math.abs(d / se), A.d2))); return { a, b, d, lo: d - tc * se, hi: d + tc * se, p }; });
  $("t4").innerHTML = `<thead><tr><th>Vergleich</th><th>Differenz</th><th>95-%-KI (Bonferroni)</th><th>p (Bonferroni)</th></tr></thead><tbody>${rows.map(r => `<tr${r.p < 0.05 ? ' class="hl"' : ""}><td class="l">${NM[r.a]} − ${NM[r.b]}</td><td>${fmt(r.d, 1)}</td><td>${fmt(r.lo, 1)} bis ${fmt(r.hi, 1)}</td><td>${fp(r.p)}</td></tr>`).join("")}</tbody>`;
  const sig = rows.filter(r => r.p < 0.05);
  $("cl4b").innerHTML = A.p >= 0.05 ? "Die ANOVA ist nicht signifikant. Post-hoc-Vergleiche sind dann in der Regel nicht angezeigt; wer sie trotzdem rechnet, findet meist nichts oder sucht nach Zufallsbefunden." : sig.length ? `Signifikant nach Korrektur: ${sig.map(r => `${NM[r.a]} gegen ${NM[r.b]} (${fmt(r.d, 1)} Punkte)`).join("; ")}. Negative Differenzen heißen geringere Belastung.` : "Die ANOVA ist signifikant, aber kein Paarvergleich übersteht die Korrektur. Das kommt vor, wenn sich das Muster auf mehrere kleine Unterschiede verteilt.";
  $("rep").innerHTML = `„Die Belastung unterschied sich zwischen den Versorgungsformen ${A.p < 0.05 ? "" : "nicht "}signifikant, F(${A.d1}, ${A.d2}) = ${fmt(A.F, 2)}, p = ${fp(A.p)}, η² = ${fmt(A.eta, 2)}.${A.p < 0.05 && sig.length ? ` Paarvergleiche mit Bonferroni-Korrektur: ${sig.map(r => `${NM[r.a]} gegen ${NM[r.b]} ${fmt(r.d, 1)} Punkte (95-%-KI ${fmt(r.lo, 1)} bis ${fmt(r.hi, 1)})`).join("; ")}.` : ""}“`;
}


draw3();
})();
