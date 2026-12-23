/* Stats Lab · Varianzanalyse 1: Streuung sichtbar machen
   Zwölf Werte in drei Gruppen (runde Zahlen), Abweichungen als Quadrate: um das Gesamtmittel, Gruppenmittel um das Gesamtmittel,
   Werte um ihr Gruppenmittel. QS gesamt = QS zwischen + QS innerhalb. Eine Person zerlegt, Regler für Abstand und Streuung. */
(() => {
"use strict";
const $ = id => document.getElementById(id);
const { fmt, pick, mean } = window.GM;
const { NS, COL, tz } = window.VA;
const { tcdf, fcdf } = window.REG;
const TB = (t, fb) => window.katex ? texBlock(t) : fb;
const BASE = [[40, 42, 46, 48], [30, 35, 37, 42], [22, 27, 29, 34]], LET = ["A", "B", "C"];
const PEOPLE = BASE.flatMap((g, j) => g.map((v, i) => ({ j, i, id: `${LET[j]}${i + 1}` })));
// Werte mit Reglern: Gruppenabstand e und Streuung innerhalb w als Faktoren auf die Grunddaten
const data = (e = 1, w = 1) => { const gm0 = mean(BASE.flat()); return BASE.map(g => { const m = mean(g); return g.map(v => gm0 + e * (m - gm0) + w * (v - m)); }); };
function parts(G, groups = [0, 1, 2]) {
  const gm = mean(groups.flatMap(j => G[j])), ms = G.map(mean);
  const rows = PEOPLE.map((p, pk) => ({ ...p, pk })).filter(p => groups.includes(p.j)).map(p => { const y = G[p.j][p.i], t = y - gm, a = ms[p.j] - gm, b = y - ms[p.j]; return { ...p, y, t, a, b }; });
  const S = k => rows.reduce((s, r) => s + r[k] ** 2, 0);
  return { gm, ms, rows, groups, qt: S("t"), qz: S("a"), qi: S("b") };
}
const VIEW = [
  { key: "t", lab: "Abweichung vom Gesamtmittel", col: "var(--muted)", op: 0.2, name: "QS gesamt", st: "Gesamtstreuung" },
  { key: "a", lab: "Gruppenmittel minus Gesamtmittel", col: "var(--therapie)", op: 0.28, name: "QS zwischen", st: "Streuung zwischen den Gruppen" },
  { key: "b", lab: "Abweichung vom Gruppenmittel", col: "var(--kontrolle)", op: 0.4, name: "QS innerhalb", st: "Streuung innerhalb der Gruppen" }
];
let sel = 0;

/* Zeichnung: Punkte, Mittelwertlinien, Quadrate mit gleichem Maßstab in x und y */
function plot(el, P, v, y0, y1) {
  const W = 900, H = 470, L = 54, R = 20, T = 46, B = 56, pxu = (H - T - B) / (y1 - y0), sy = y => T + (y1 - y) * pxu;
  const k = P.groups.length, step = 58, gap = k === 2 ? 120 : 36, x0 = L + (W - L - R - (4 * k * step + (k - 1) * gap)) / 2 + 14, gi = j => P.groups.indexOf(j), sx = p => x0 + (gi(p.j) * 4 + p.i) * step + gi(p.j) * gap;
  let s = "";
  for (let y = Math.ceil(y0 / 10) * 10; y <= y1; y += 10) s += `<line x1="${L}" x2="${W - R}" y1="${sy(y)}" y2="${sy(y)}" stroke="var(--grid)"/><text x="${L - 8}" y="${sy(y) + 4}" text-anchor="end">${y}</text>`;
  s += `<text x="16" y="${(T + H - B) / 2}" transform="rotate(-90 16 ${(T + H - B) / 2})" text-anchor="middle">Belastung (ZBI)</text>`;
  const V = VIEW[v], qv = [P.qt, P.qz, P.qi][v];
  const TT = V.st + ": " + ["Abstand jedes Werts zum Gesamtmittel", "Abstand des Gruppenmittels zum Gesamtmittel, für jede Person", "Abstand jedes Werts zum eigenen Gruppenmittel"][v];
  s += `<rect x="${L}" y="6" width="14" height="14" rx="2" fill="${V.col}" fill-opacity="${Math.min(1, V.op * 2.2)}" stroke="${V.col}"/><text x="${L + 22}" y="18"><tspan class="strong" style="font-size:15px">${V.name} = ${fmt(qv, 0)}</tspan><tspan dx="12" style="fill:var(--muted)">${TT}</tspan></text>`;
  // Quadrate
  P.rows.forEach(r => {
    const d = r[V.key], top = v === 1 ? Math.max(P.gm, P.ms[r.j]) : v === 0 ? Math.max(r.y, P.gm) : Math.max(r.y, P.ms[r.j]), side = Math.abs(d) * pxu;
    if (side > 0.5) s += `<rect x="${sx(r)}" y="${sy(top)}" width="${side}" height="${side}" fill="${V.col}" fill-opacity="${V.op}" stroke="${V.col}" stroke-width="1"/>`;
  });
  // Mittelwerte
  s += `<line x1="${L}" x2="${W - R}" y1="${sy(P.gm)}" y2="${sy(P.gm)}" stroke="var(--beta-ink)" stroke-width="2" stroke-dasharray="7 5"/><text x="${W - R}" y="${sy(P.gm) - 6}" text-anchor="end" class="strong halo" style="fill:var(--beta-ink)">Gesamtmittel ${fmt(P.gm, 1)}</text>`;
  P.groups.forEach(j => { const xa = sx({ j, i: 0 }) - 16, xb = sx({ j, i: 3 }) + 16; s += `<line x1="${xa}" x2="${xb}" y1="${sy(P.ms[j])}" y2="${sy(P.ms[j])}" stroke="var(--fg)" stroke-width="3"/><text x="${(xa + xb) / 2}" y="${H - B + 20}" text-anchor="middle" class="strong">${NS[j]}</text><text x="${(xa + xb) / 2}" y="${H - B + 36}" text-anchor="middle">Gruppenmittel ${fmt(P.ms[j], 1)}</text>`; });
  // Abweichungsstrecken und Punkte
  P.rows.forEach((r, k) => {
    const x = sx(r), ref = v === 0 ? P.gm : P.ms[r.j];
    if (v !== 1) s += `<line x1="${x}" x2="${x}" y1="${sy(r.y)}" y2="${sy(ref)}" stroke="${V.col}" stroke-width="2"/>`;
    else s += `<line x1="${x}" x2="${x}" y1="${sy(P.ms[r.j])}" y2="${sy(P.gm)}" stroke="${V.col}" stroke-width="2"/>`;
    s += `<circle cx="${x}" cy="${sy(r.y)}" r="${r.pk === sel && el.id === "c1" ? 7 : 5}" fill="${COL[r.j]}" stroke="var(--surface)" stroke-width="1.5"/>`;
    if (el.id === "c1") s += `<text x="${x}" y="${sy(r.y) + (r.y >= P.ms[r.j] ? -10 : 18)}" text-anchor="middle" class="${r.pk === sel ? "strong" : ""} halo">${r.id}</text>`;
  });
  el.innerHTML = s;
}
/* Balken: QS gesamt oben, darunter derselbe Balken in zwei Anteile zerlegt; aktive Ansicht hervorgehoben */
const meter = (P, v) => {
  const t = P.qt || 1, pz = P.qz / t * 100, pi = P.qi / t * 100, on = k => v === k ? " on" : (v === 0 ? "" : " off");
  return `<div class="row${on(0)}"><span>QS gesamt</span><div class="bar"><i style="left:0;width:100%;background:var(--muted)"></i></div><span class="val">${fmt(P.qt, 0)}</span></div>` +
    `<div class="row"><span>zerlegt in</span><div class="bar stack"><i class="${on(1).trim()}" style="left:0;width:${pz.toFixed(1)}%;background:var(--therapie)">${pz > 12 ? fmt(P.qz, 0) : ""}</i><i class="${on(2).trim()}" style="left:${pz.toFixed(1)}%;width:${pi.toFixed(1)}%;background:var(--kontrolle)">${pi > 12 ? fmt(P.qi, 0) : ""}</i></div><span class="val">= ${fmt(P.qz + P.qi, 0)}</span></div>` +
    `<div class="mleg"><span class="${on(1).trim()}"><i style="background:var(--therapie)"></i>QS zwischen (Signal): ${fmt(P.qz, 0)} = ${fmt(pz, 0)} %</span><span class="${on(2).trim()}"><i style="background:var(--kontrolle)"></i>QS innerhalb (Rauschen): ${fmt(P.qi, 0)} = ${fmt(pi, 0)} %</span></div>`;
};

/* ---------- 1 Drei Arten zu streuen (wahlweise erst zwei Gruppen wie beim t-Test) ---------- */
let v1 = 0, g1 = 3;
const P1 = parts(data()), P1two = parts(data(), [0, 2]);
const nm = j => `„${NS[j]}“`;
function draw1() {
  const P = g1 === 2 ? P1two : P1, N = P.rows.length, k = P.groups.length;
  $("c1").setAttribute("aria-label", `${N} Werte in ${k} Gruppen mit Abweichungsquadraten`);
  plot($("c1"), P, v1, 15, 55);
  const V = VIEW[v1];
  $("leg1").innerHTML = `<span><i style="background:${V.col};opacity:.6"></i>Quadrat: ${V.lab}</span><span><i style="background:var(--fg);height:3px"></i>Gruppenmittel</span><span><i style="background:transparent;border-top:2px dashed var(--beta-ink);height:0;border-radius:0"></i>Gesamtmittel</span>`;
  $("m1").innerHTML = meter(P, v1);
  const dist = P.groups.map(j => { const d = P.ms[j] - P.gm; return Math.abs(d) < 0.01 ? `${nm(j)} liegt genau auf dem Gesamtmittel: 0` : `${nm(j)} liegt ${fmt(Math.abs(d), 0)} Punkte ${d > 0 ? "darüber" : "darunter"}: 4 Personen × ${fmt(Math.abs(d), 0)}² = ${fmt(4 * d * d, 0)}`; }).join(". ");
  $("cl1").innerHTML = [
    `Jeder der ${N} Werte liegt ein Stück vom Gesamtmittel ${fmt(P.gm, 0)} entfernt. Als Quadrat gezeichnet, ergeben alle ${N} Flächen zusammen die <b>Gesamtstreuung: QS gesamt = ${fmt(P.qt, 0)}</b>. Große Quadrate gehören zu Personen, die weit vom Durchschnitt aller liegen. Diese Gesamtstreuung wird jetzt in zwei Teile zerlegt.`,
    `Jetzt zählt nur, wo die <b>Gruppe</b> liegt: Jede Person bekommt das Quadrat des Abstands ihres Gruppenmittels zum Gesamtmittel. ${dist}. Zusammen ergibt das die <b>Streuung zwischen den Gruppen: QS zwischen = ${fmt(P.qz, 0)}</b>. Jede Person zählt mit, weil das Gruppenmittel für alle vier gilt. Das ist der Teil der Streuung, den die Versorgungsform erklärt: das <b>Signal</b>.`,
    `Jetzt zählt nur, wie weit jede Person von ihrem <b>eigenen Gruppenmittel</b> entfernt liegt. Die Quadrate sind viel kleiner. Zusammen ergeben sie die <b>Streuung innerhalb der Gruppen: QS innerhalb = ${fmt(P.qi, 0)}</b>. Das ist die Streuung, die die Gruppe nicht erklärt, etwa weil Angehörige unterschiedlich belastbar sind: das <b>Rauschen</b>. Und nun das Entscheidende: ${fmt(P.qz, 0)} + ${fmt(P.qi, 0)} = ${fmt(P.qt, 0)}. Die Gesamtfläche zerfällt genau in die beiden Teile.`
  ][v1];
  drawSN(P);
  const hl = c => (c === "t" && v1 === 0) || (c === "a" && v1 === 1) || (c === "b" && v1 === 2) ? ' class="hl"' : "";
  const sq = (c, x) => `<td${hl(c)}>${fmt(x, 0)}</td><td${hl(c) ? ' class="hl sq"' : ' class="sq"'}>${fmt(x * x, 0)}</td>`;
  $("t1").innerHTML = `<thead><tr><th>Person</th><th>Gruppe</th><th>Wert</th><th${hl("t")}>Wert − Gesamtmittel</th><th${hl("t")}>Quadrat</th><th${hl("a")}>Gruppenmittel − Gesamtmittel</th><th${hl("a")}>Quadrat</th><th${hl("b")}>Wert − Gruppenmittel</th><th${hl("b")}>Quadrat</th></tr></thead><tbody>` +
    P.rows.map(r => `<tr data-k="${r.pk}" class="${r.pk === sel ? "sel" : ""}" tabindex="0"><td>${r.id}</td><td>${NS[r.j]}</td><td>${fmt(r.y, 0)}</td>${sq("t", r.t)}${sq("a", r.a)}${sq("b", r.b)}</tr>`).join("") +
    `<tr class="tot"><td colspan="3">Summe der Quadrate</td><td${hl("t")}></td><td${hl("t")}>${fmt(P.qt, 0)}</td><td${hl("a")}></td><td${hl("a")}>${fmt(P.qz, 0)}</td><td${hl("b")}></td><td${hl("b")}>${fmt(P.qi, 0)}</td></tr></tbody>`;
}
/* Signal geteilt durch Rauschen: t-Test und Varianzzerlegung nebeneinander */
function drawSN(P) {
  const k = P.groups.length, N = P.rows.length, d1 = k - 1, d2 = N - k, mqz = P.qz / d1, mqi = P.qi / d2, F = mqz / mqi, pF = 1 - fcdf(F, d1, d2);
  $("sn-f").innerHTML = TB(String.raw`\begin{aligned} F &= \frac{\text{Signal}}{\text{Rauschen}} \\[8pt] &= \frac{MQ_{\text{zwischen}}}{MQ_{\text{innerhalb}}} \\[8pt] &= \frac{QS_{\text{zwischen}} / (k-1)}{QS_{\text{innerhalb}} / (N-k)} \\[8pt] &= \frac{${tz(fmt(P.qz, 0))} / ${d1}}{${tz(fmt(P.qi, 0))} / ${d2}} \\[8pt] &= \frac{${tz(fmt(mqz, 1))}}{${tz(fmt(mqi, 2))}} \\[8pt] &= ${tz(fmt(F, 2))} \end{aligned}`, `F = ${fmt(mqz, 1)} / ${fmt(mqi, 2)} = ${fmt(F, 2)}`);
  $("sn-fn").innerHTML = `Signal ist die Streuung der Gruppenmittel um das Gesamtmittel (QS zwischen geteilt durch k − 1 = ${d1}), Rauschen die Streuung der Werte um ihr Gruppenmittel (QS innerhalb geteilt durch N − k = ${d2}). p = ${fmt(pF, 4)}.`;
  if (k === 2) {
    const [a, b] = P.groups, diff = P.ms[a] - P.ms[b], se = Math.sqrt(mqi * (1 / 4 + 1 / 4)), t = diff / se, pt = 2 * (1 - tcdf(Math.abs(t), d2));
    $("sn-t").innerHTML = TB(String.raw`\begin{aligned} t &= \frac{\text{Signal}}{\text{Rauschen}} \\[8pt] &= \frac{\bar x_{\text{ohne}} - \bar x_{\text{B+G}}}{SE_{\text{Differenz}}} \\[8pt] &= \frac{${tz(fmt(P.ms[a], 0))} - ${tz(fmt(P.ms[b], 0))}}{${tz(fmt(se, 2))}} \\[8pt] &= ${tz(fmt(t, 2))} \end{aligned}`, `t = ${fmt(diff, 0)} / ${fmt(se, 2)} = ${fmt(t, 2)}`);
    $("sn-tn").innerHTML = `Signal ist die Differenz der beiden Gruppenmittel, Rauschen der Standardfehler dieser Differenz. Er stammt aus derselben Streuung innerhalb der Gruppen: √(MQ innerhalb × (1/4 + 1/4)) = √(${fmt(mqi, 0)} × 0,5) = ${fmt(se, 2)}. p = ${fmt(pt, 4)}.`;
    $("sn-t").closest("figure").classList.remove("off");
    $("cl-sn").innerHTML = `<b>Zwei Wege, ein Ergebnis.</b> t² = ${fmt(t, 2)}² = ${fmt(t * t, 2)} = F, und beide p-Werte sind gleich. Der t-Test misst das Signal als Abstand zweier Mittelwerte, die Varianzanalyse als Streuung der Gruppenmittel um das Gesamtmittel. Bei zwei Gruppen ist das dieselbe Information. Schalten Sie jetzt auf drei Gruppen um.`;
  } else {
    $("sn-t").innerHTML = `<span class="big">Welche Differenz?</span><span>${fmt(P.ms[0], 0)} − ${fmt(P.ms[1], 0)} = ${fmt(P.ms[0] - P.ms[1], 0)}</span><span>${fmt(P.ms[1], 0)} − ${fmt(P.ms[2], 0)} = ${fmt(P.ms[1] - P.ms[2], 0)}</span><span>${fmt(P.ms[0], 0)} − ${fmt(P.ms[2], 0)} = ${fmt(P.ms[0] - P.ms[2], 0)}</span>`;
    $("sn-tn").innerHTML = `Mit drei Gruppen gibt es drei Differenzen. Der t-Test kann jeweils nur eine prüfen; drei t-Tests nacheinander erhöhen die Gefahr eines Fehlalarms (siehe <a href="../gruppen-vergleichen/#acc-1">Welche Gruppen unterscheiden sich?</a>).`;
    $("sn-t").closest("figure").classList.add("off");
    $("cl-sn").innerHTML = `<b>Hier hört der t-Test auf, die Varianzanalyse nicht.</b> Das Signal ist jetzt nicht mehr eine Differenz, sondern die Streuung aller drei Gruppenmittel um das Gesamtmittel: QS zwischen. Das Rauschen bleibt dasselbe Prinzip: die Streuung innerhalb der Gruppen. Mit F = ${fmt(F, 2)} prüft ein einziger Test, ob sich irgendwo Gruppen unterscheiden. Mehr dazu in <a href="../signal-rauschen/">Signal und Rauschen: der F-Test</a>.`;
  }
}
$("g1").addEventListener("click", e => { const b = pick(e, $("g1")); if (!b) return; g1 = +b.dataset.g; draw1(); });
$("v1").addEventListener("click", e => { const b = pick(e, $("v1")); if (!b) return; v1 = +b.dataset.v; draw1(); });
const choose = k => { sel = k; $("p2").value = k; draw1(); draw2(); };
$("t1").addEventListener("click", e => { const tr = e.target.closest("tr[data-k]"); if (tr) choose(+tr.dataset.k); });
$("t1").addEventListener("keydown", e => { const tr = e.target.closest("tr[data-k]"); if (tr && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); choose(+tr.dataset.k); } });

/* ---------- 2 Eine Person, zwei Teile ---------- */
$("p2").innerHTML = P1.rows.map((r, k) => `<option value="${k}">${r.id} (${NS[r.j]}, Wert ${fmt(r.y, 0)})</option>`).join("");
$("p2").addEventListener("change", e => choose(+e.target.value));
function draw2() {
  const r = P1.rows[sel], W = 900, H = 380, T = 20, B = 30, y0 = 15, y1 = 55, pxu = (H - T - B) / (y1 - y0), sy = y => T + (y1 - y) * pxu, gm = P1.gm, m = P1.ms[r.j];
  let s = "";
  for (let y = 20; y <= 50; y += 10) s += `<line x1="40" x2="${W - 20}" y1="${sy(y)}" y2="${sy(y)}" stroke="var(--grid)"/><text x="32" y="${sy(y) + 4}" text-anchor="end">${y}</text>`;
  s += `<line x1="40" x2="${W - 20}" y1="${sy(gm)}" y2="${sy(gm)}" stroke="var(--beta-ink)" stroke-width="2" stroke-dasharray="7 5"/><text x="${W - 20}" y="${sy(gm) + 38}" text-anchor="end" class="strong halo" style="fill:var(--beta-ink)">Gesamtmittel ${fmt(gm, 0)}</text>`;
  s += `<line x1="60" x2="440" y1="${sy(m)}" y2="${sy(m)}" stroke="var(--fg)" stroke-width="3"/><text x="60" y="${sy(m) + (m >= gm ? -8 : 18)}" class="strong halo">Gruppenmittel ${fmt(m, 0)}</text>`;
  const ar = (x, ya, yb, col, lab) => Math.abs(ya - yb) < 0.01 ? `<circle cx="${x}" cy="${sy(ya)}" r="4" fill="${col}"/><text x="${x + 10}" y="${sy(ya) + 4}" class="halo" style="fill:${col}">${lab}: 0</text>` : `<line x1="${x}" x2="${x}" y1="${sy(ya)}" y2="${sy(yb)}" stroke="${col}" stroke-width="4" marker-end="url(#am)"/><text x="${x + 10}" y="${Math.abs(sy(ya) - sy(yb)) < 26 ? sy(yb) + (yb < ya ? 18 : -10) : (sy(ya) + sy(yb)) / 2 + 4}" class="strong halo" style="fill:${col}">${lab}: ${yb - ya > 0 ? "+" : ""}${fmt(yb - ya, 0)}</text>`;
  s += ar(190, gm, r.y, "var(--muted)", "gesamt") + ar(300, gm, m, "var(--therapie)", "a") + ar(400, m, r.y, "var(--kontrolle)", "b");
  s += `<line x1="140" x2="440" y1="${sy(r.y)}" y2="${sy(r.y)}" stroke="${COL[r.j]}" stroke-dasharray="3 3"/><circle cx="140" cy="${sy(r.y)}" r="7" fill="${COL[r.j]}" stroke="var(--surface)" stroke-width="2"/><text x="128" y="${sy(r.y) + 4}" text-anchor="end" class="strong halo">${r.id}: ${fmt(r.y, 0)}</text>`;
  // drei Quadrate nebeneinander
  let x = 500; const sqr = (d, col, lab) => { const side = Math.abs(d) * pxu, top = sy(gm) - side; const out = side > 0.5 ? `<rect x="${x}" y="${top}" width="${side}" height="${side}" fill="${col}" fill-opacity=".35" stroke="${col}"/>` : ""; const t = `<text x="${x + Math.max(side, 30) / 2}" y="${sy(gm) + 18}" text-anchor="middle" class="strong">${lab} = ${fmt(d * d, 0)}</text>`; x += Math.max(side, 60) + 40; return out + t; };
  s += sqr(r.t, "var(--muted)", "gesamt²") + sqr(r.a, "var(--therapie)", "a²") + sqr(r.b, "var(--kontrolle)", "b²");
  $("c2").innerHTML = `<defs><marker id="am" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke"/></marker></defs>` + s;
  const bs = BASE[r.j].map((v, i) => P1.rows.find(q => q.j === r.j && q.i === i).b);
  $("f2").innerHTML = TB(String.raw`\underbrace{${tz(fmt(r.t, 0))}}_{\text{gesamt}} = \underbrace{${tz(fmt(r.a, 0))}}_{a:\ \text{zwischen}} + \underbrace{${tz(fmt(r.b, 0))}}_{b:\ \text{innerhalb}} \qquad (${tz(fmt(r.t, 0))})^2 = ${tz(fmt(r.t ** 2, 0))} \;\;\text{aber}\;\; a^2 + b^2 = ${tz(fmt(r.a ** 2, 0))} + ${tz(fmt(r.b ** 2, 0))} = ${tz(fmt(r.a ** 2 + r.b ** 2, 0))}`, `${fmt(r.t, 0)} = ${fmt(r.a, 0)} + ${fmt(r.b, 0)}`);
  const mix = 2 * r.a * r.b;
  $("cl2").innerHTML = `Für <b>${r.id}</b> gilt: ${fmt(r.t, 0)} = ${fmt(r.a, 0)} + ${fmt(r.b, 0)}. Die Strecken addieren sich, die Quadrate einer einzelnen Person aber nicht: (a + b)² = a² + b² + 2ab, und der Mischterm 2ab ist hier ${fmt(mix, 0)}. ${Math.abs(mix) < 0.01 ? "Bei dieser Person ist er null, weil a oder b null ist. " : ""}Erst über alle Personen verschwinden die Mischterme: Innerhalb einer Gruppe ist a für alle gleich, und die Abweichungen b vom Gruppenmittel summieren sich immer zu null (hier ${bs.map(v => fmt(v, 0)).join(" + ").replace(/\+ −/g, "− ")} = 0). Deshalb gilt QS gesamt = QS zwischen + QS innerhalb nur für die Summen, nicht für einzelne Personen.`;
}

/* ---------- 3 Selbst verändern ---------- */
let v3 = 1;
function draw3() {
  const e = +$("e3").value, w = +$("w3").value, P = parts(data(e, w));
  $("e3-v").textContent = `${fmt(e * 100, 0)} %`; $("w3-v").textContent = `${fmt(w * 100, 0)} %`;
  plot($("c3"), P, v3, 0, 72);
  $("m3").innerHTML = meter(P, v3);
  const sh = P.qt ? P.qz / P.qt : 0;
  $("cl3").innerHTML = `Die Gruppen erklären ${fmt(sh * 100, 0)} % der Gesamtfläche (QS zwischen ${fmt(P.qz, 0)} von ${fmt(P.qt, 0)}). ${e === 0 ? "Ohne Abstand der Gruppen gibt es keine Fläche „zwischen“: Alles ist Rauschen." : w === 0 ? "Ohne Streuung innerhalb liegen alle Werte auf ihrem Gruppenmittel: Alles ist Signal." : "Mehr Abstand vergrößert die Fläche „zwischen“ mit dem Quadrat; mehr Streuung innerhalb vergrößert die Fläche „innerhalb“, ebenfalls mit dem Quadrat. Verdoppeln Sie einen Regler: Die zugehörige Fläche vervierfacht sich."}`;
}
["e3", "w3"].forEach(id => $(id).addEventListener("input", draw3));
$("v3").addEventListener("click", e => { const b = pick(e, $("v3")); if (!b) return; v3 = +b.dataset.v; draw3(); });

draw1(); draw2(); draw3();
})();
