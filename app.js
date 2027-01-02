"use strict";
const KEY = "forja.v1";
const APPV = "forja-v28"; // debe coincidir siempre con el CACHE de sw.js al publicar una versión
const MUSCLES = ["Pecho","Espalda","Hombros","Bíceps","Tríceps","Brazos","Piernas","Glúteos","Core","Full body"];
const EQUIP = ["Barra","Mancuernas","Máquina","Smith","Polea","Peso corporal","Banda","Trineo","Landmine","Trap bar","Accesorio"];
const KINDS = ["Fuerza","Potencia","Pliometría","Isométrico","Acarreo"];
const MODES = { wr: "kg × reps", wt: "kg × seg", r: "Reps" };
const PLATES = [20,15,10,5,2.5,1.25];
const $ = id => document.getElementById(id);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = v => Math.max(0, parseFloat(String(v).replace(",", ".")) || 0);
const fmt = n => (Math.round(n * 10) / 10).toLocaleString("es-DE");
const clock = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s % 60).padStart(2, "0"); };
const date = t => new Date(t).toLocaleDateString("es-DE");
const safeImg = u => typeof u === "string" && /^(data:image\/(jpeg|png|webp);base64,|https:\/\/)/.test(u) ? u : "";
const copyOf = o => JSON.parse(JSON.stringify(o));

function seed() {
  const d = { exercises: [], routines: [], workouts: [], active: null, restEnd: 0 };
  mergeCatalog(d); return d;
}
// ---------- Catálogo ----------  grupo | equipo | tipo | registro | nombres
const CATALOG = `
Pecho|Barra|Fuerza|wr|Press de banca;Press inclinado con barra;Press declinado con barra;Floor press con barra
Pecho|Mancuernas|Fuerza|wr|Press de banca con mancuernas;Press inclinado con mancuernas;Press declinado con mancuernas;Floor press con mancuernas;Aperturas con mancuernas;Aperturas inclinadas con mancuernas;Svend press
Pecho|Smith|Fuerza|wr|Press de banca en Smith;Press inclinado en Smith;Press declinado en Smith
Pecho|Máquina|Fuerza|wr|Press de pecho en máquina;Press inclinado en máquina;Press declinado en máquina;Pec deck
Pecho|Polea|Fuerza|wr|Aperturas en polea;Cruce de poleas de arriba abajo;Cruce de poleas de abajo arriba
Pecho|Peso corporal|Fuerza|r|Flexiones
Pecho|Peso corporal|Fuerza|wr|Flexiones lastradas;Fondos en paralelas lastrados
Pecho|Peso corporal|Pliometría|r|Flexiones pliométricas
Espalda|Peso corporal|Fuerza|r|Dominadas;Dominadas supinas;Dominadas agarre neutro;Dominadas agarre ancho;Remo invertido
Espalda|Peso corporal|Fuerza|wr|Dominadas lastradas
Espalda|Polea|Fuerza|wr|Jalón al pecho;Jalón agarre neutro;Jalón agarre supino;Remo en polea baja;Pullover en polea;Face pull
Espalda|Barra|Fuerza|wr|Remo con barra;Remo Pendlay;Remo en T;Peso muerto
Espalda|Mancuernas|Fuerza|wr|Remo con mancuerna a una mano;Remo chest-supported con mancuernas;Pullover con mancuerna
Espalda|Máquina|Fuerza|wr|Remo chest-supported en máquina
Espalda|Landmine|Fuerza|wr|Landmine row;Meadows row
Hombros|Barra|Fuerza|wr|Press militar;Push press;Encogimientos con barra
Hombros|Mancuernas|Fuerza|wr|Press de hombro con mancuernas;Arnold press;Elevaciones laterales;Elevaciones frontales;Pájaros;Encogimientos con mancuernas
Hombros|Máquina|Fuerza|wr|Press de hombro en máquina
Hombros|Polea|Fuerza|wr|Elevaciones laterales en polea
Hombros|Banda|Fuerza|r|Pull apart con banda
Hombros|Landmine|Fuerza|wr|Landmine press a una mano de pie;Landmine press arrodillado;Landmine press half-kneeling
Hombros|Landmine|Potencia|wr|Landmine press con banda
Core|Landmine|Potencia|wr|Rotación con landmine;Punch rotacional con landmine
Core|Landmine|Isométrico|wt|Hold antirrotación con landmine y banda
Piernas|Landmine|Isométrico|wt|Estocada isométrica con landmine
Full body|Landmine|Potencia|wr|Landmine squat to press;Landmine con banda squat to press
Bíceps|Barra|Fuerza|wr|Curl con barra;Curl predicador con barra
Bíceps|Mancuernas|Fuerza|wr|Curl con mancuernas;Curl martillo;Curl inclinado con mancuernas
Bíceps|Polea|Fuerza|wr|Curl en polea
Tríceps|Polea|Fuerza|wr|Extensión de tríceps en polea;Extensión de tríceps sobre la cabeza
Tríceps|Barra|Fuerza|wr|Press francés;Press cerrado
Tríceps|Peso corporal|Fuerza|r|Fondos
Piernas|Barra|Fuerza|wr|Sentadilla;Sentadilla frontal;Sentadilla a cajón;Peso muerto rumano;Zancadas con barra
Piernas|Trap bar|Fuerza|wr|Peso muerto con trap bar
Piernas|Trap bar|Potencia|wr|Salto con trap bar
Piernas|Mancuernas|Fuerza|wr|Sentadilla búlgara;Split squat
Piernas|Máquina|Fuerza|wr|Prensa;Hack squat;Curl femoral;Extensión de cuádriceps;Elevación de talones
Glúteos|Barra|Fuerza|wr|Hip thrust
Glúteos|Banda|Fuerza|r|Caminata lateral con banda
Piernas|Peso corporal|Fuerza|r|Nordic curl
Piernas|Trineo|Potencia|wr|Sled push;Sled pull
Piernas|Peso corporal|Pliometría|r|Box jump;Broad jump;Depth jump;Skater bounds;Salto vertical
Full body|Mancuernas|Acarreo|wt|Farmer's walk
Full body|Accesorio|Acarreo|wt|Yoke carry
Full body|Barra|Acarreo|wt|Zercher carry
Core|Peso corporal|Isométrico|wt|Plank;RKC plank;Side plank;Copenhagen plank
Core|Peso corporal|Fuerza|r|Dead bug;Elevación de piernas;Elevaciones de piernas colgado
Core|Accesorio|Fuerza|r|Ab wheel
Core|Polea|Fuerza|wr|Pallof press;Crunch en polea
Core|Banda|Isométrico|wt|Pallof hold con banda
`.trim().split("\n").flatMap(line => {
  const [muscle, equipment, kind, mode, names] = line.split("|");
  return names.split(";").map(name => ({ id: name, name, muscle, equipment, kind, mode, secondary: [], image: "", rest: kind !== "Fuerza" || ["Press de banca","Sentadilla","Peso muerto"].includes(name) ? 120 : 90, note: "" }));
});
function mergeCatalog(d) {
  d.exercises.forEach(e => {
    const c = CATALOG.find(x => x.id === e.id);
    e.kind ||= c?.kind || "Fuerza"; e.mode ||= c?.mode || "wr";
    if (e.muscle === "Otros") e.muscle = c?.muscle || "Full body";
    if (e.equipment === "Otro" || !e.equipment) e.equipment = c?.equipment || "Accesorio";
  });
  if (d.catalog >= 4) return;
  const have = new Set(d.exercises.flatMap(e => [e.id, e.name.toLowerCase()]));
  CATALOG.forEach(c => { if (!have.has(c.id) && !have.has(c.name.toLowerCase())) d.exercises.push({ ...c, secondary: [] }); });
  d.catalog = 4;
}

// ---------- Imágenes en IndexedDB ----------
const media = new Map();
let idb = null;
const request = r => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const mediaTx = (mode, fn) => new Promise((ok, ko) => {
  const tx = idb.transaction("media", mode), out = fn(tx.objectStore("media"));
  tx.oncomplete = () => ok(out); tx.onerror = tx.onabort = () => ko(tx.error);
});
const imgSrc = ref => typeof ref === "string" && ref.startsWith("idb:") ? media.get(ref) || "" : safeImg(ref);
const keepRef = ref => typeof ref === "string" && ref.startsWith("idb:") ? ref : safeImg(ref);
async function storeImage(value) { // devuelve la referencia; si falla, deja la imagen en línea
  if (!idb || !String(value).startsWith("data:")) return value;
  const ref = "idb:" + uid();
  try { await mediaTx("readwrite", s => s.put(value, ref)); media.set(ref, value); return ref; } catch { return value; }
}
const mediaSlots = d => [...d.exercises.map(e => [e, "image"]), ...d.workouts.map(w => [w, "photo"])];
async function offload(d) { for (const [o, k] of mediaSlots(d)) if (o[k]) o[k] = await storeImage(o[k]); }
function inlined(d) { const out = copyOf(d); mediaSlots(out).forEach(([o, k]) => { if (o[k]) o[k] = imgSrc(o[k]); }); return out; }
async function openMedia() {
  try {
    const open = indexedDB.open("forja", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("media");
    idb = await request(open);
    const tx = idb.transaction("media").objectStore("media");
    const [keys, values] = await Promise.all([request(tx.getAllKeys()), request(tx.getAll())]);
    keys.forEach((k, i) => media.set(k, values[i]));
    if (corrupt) return;
    await offload(db);
    if (save(true)) { // limpia imágenes que ya nadie usa
      const used = new Set(mediaSlots(db).map(([o, k]) => o[k]));
      const orphans = keys.filter(k => !used.has(k));
      if (orphans.length) await mediaTx("readwrite", s => orphans.forEach(k => s.delete(k)));
    }
  } catch { idb = null; }
}

const itemsOk = a => Array.isArray(a) && a.every(i => i && typeof i.ex === "string");
const valid = d => !!d && Array.isArray(d.exercises) && d.exercises.every(e => e && typeof e.name === "string")
  && Array.isArray(d.routines) && d.routines.every(r => itemsOk(r.items))
  && Array.isArray(d.workouts) && d.workouts.every(w => itemsOk(w.items) && w.items.every(i => Array.isArray(i.sets)))
  && (!d.active || (itemsOk(d.active.items) && d.active.items.every(i => Array.isArray(i.sets))));
function normalize(d) {
  d.exercises.forEach(e => { e.id ||= e.name; e.secondary = Array.isArray(e.secondary) ? e.secondary : []; e.equipment ||= "Otro"; e.image = keepRef(e.image); e.rest = num(e.rest); e.note ||= ""; e.muscle ||= "Otros"; });
  const sets = i => i.sets.forEach(s => { s.kg = num(s.kg); s.reps = num(s.reps); s.sec = num(s.sec); s.rpe = num(s.rpe); s.type = ["N","W","D","F"].includes(s.type) ? s.type : "N"; });
  d.workouts.forEach(w => { w.items.forEach(sets); w.photo = keepRef(w.photo); w.start = num(w.start); w.end = num(w.end); w.pausedMs = num(w.pausedMs); });
  d.active?.items.forEach(sets);
  d.routines.forEach(r => r.items.forEach(i => { i.sets = Math.min(12, Math.max(1, num(i.sets) || 3)); }));
  d.restEnd = num(d.restEnd);
  mergeCatalog(d);
  return d;
}

let db, corrupt = false;
try { const raw = localStorage.getItem(KEY); db = raw ? JSON.parse(raw) : seed(); if (!valid(db)) throw 0; normalize(db); }
catch { db = seed(); corrupt = !!localStorage.getItem(KEY); }
let full = false;
function save(quiet) {
  if (corrupt) return false; // nunca sobrescribir datos ilegibles
  try { localStorage.setItem(KEY, JSON.stringify(db)); full = false; return true; }
  catch { if (!quiet && !full) { full = true; notify("Almacenamiento lleno: los cambios no se están guardando. Exporta un respaldo y elimina fotos."); } return false; }
}

const ui = { tab: "workout", muscle: "Todos", exercise: null, workout: null, editing: null, form: null, summary: null, equip: "", kind: "", month: new Date(), stat: "", dist: "sets", range: 0, prs: new Set() }; // prs: claves «i.j» con PR en vivo (solo memoria, no se guarda)
const exo = id => db.exercises.find(e => e.id === id) || { id, name: id, muscle: "Otros", secondary: [], equipment: "Otro", image: "", rest: 90, note: "", kind: "Fuerza", mode: "wr" };
const library = () => db.exercises.filter(e => !e.hidden).sort((a, b) => a.name.localeCompare(b.name, "es"));
const working = item => item.sets.filter(s => s.done && s.type !== "W");
const modeOf = it => it.mode || exo(it.ex).mode || "wr";
const lifts = it => modeOf(it) === "wr" ? working(it) : [];
const volume = w => w.items.reduce((a, i) => a + lifts(i).reduce((b, s) => b + s.kg * s.reps, 0), 0);
const setCount = w => w.items.reduce((a, i) => a + working(i).length, 0);
const orm = s => s.reps > 1 ? s.kg * (1 + s.reps / 30) : s.reps === 1 ? s.kg : 0; // Epley
const has1rm = it => modeOf(it) === "wr" && !["Pliometría","Potencia","Isométrico"].includes(exo(it.ex).kind);
const duration = w => ((w.end || w.pausedAt || Date.now()) - w.start - (w.pausedMs || 0)) / 1000;
const sorted = () => [...db.workouts].sort((a, b) => b.start - a.start);
function previous(ex, mode) { for (const w of sorted()) { const s = w.items.filter(x => x.ex === ex && modeOf(x) === mode).flatMap(x => x.sets); if (s.length) return s; } return []; }
const comma = v => String(v).replace(".", ",");
const describe = (s, mode) => mode === "r" ? `${s.reps} reps` : mode === "wt" ? `${comma(s.kg)}kg × ${s.sec}s` : `${comma(s.kg)}kg × ${s.reps}`;
// Valor fantasma: calentamientos y series efectivas no se mezclan
function ghost(it, j) {
  const warm = it.sets[j]?.type === "W", same = s => (s.type === "W") === warm;
  const last = previous(it.ex, modeOf(it)).filter(same)[it.sets.slice(0, j).filter(same).length] || {};
  const before = it.sets.slice(0, j).reverse().find(s => same(s) && (s.done || s.kg || s.reps || s.sec)) || {};
  return { kg: before.kg || (warm ? 0 : it.kg) || last.kg || 0, reps: before.reps || last.reps || 0, sec: before.sec || last.sec || 0 };
}
function records(w) {
  const out = [];
  w.items.filter((it, i) => w.items.findIndex(x => x.ex === it.ex && modeOf(x) === modeOf(it)) === i).forEach(it => {
    const mode = modeOf(it), sets = o => o.items.filter(i => i.ex === it.ex && modeOf(i) === mode).flatMap(working);
    const old = db.workouts.filter(o => o.id !== w.id && o.start < w.start).flatMap(sets), now = sets(w);
    if (!old.length || !now.length) return;
    const tests = mode === "r" ? [["Reps", s => s.reps, ""]] : mode === "wt" ? [["Peso", s => s.kg, " kg"], ["Tiempo", s => s.sec, " s"]]
      : [["Peso", s => s.kg, " kg"], ...(has1rm(it) ? [["1RM", orm, " kg"]] : [])];
    tests.forEach(([label, f, unit]) => { const v = Math.max(...now.map(f)); if (v > Math.max(...old.map(f))) out.push(`${exo(it.ex).name}: ${label} ${fmt(v)}${unit}`); });
  });
  return out;
}
// Celebración en vivo de un PR (v27): records() solo lo contaba al final; aquí se detecta al
// completar la serie, con las mismas pruebas y baseline que records() (sesiones anteriores a la
// actual). El listón suma además las series ya completadas de esta sesión en ese ejercicio y
// métrica, así dos picos en la misma sesión (100 kg y luego 102,5 kg) celebran dos veces y el
// resumen final sigue cuadrando con records(). Devuelve los textos de las métricas batidas.
function livePR(it, s) {
  if (s.type === "W" || !db.active) return [];
  const mode = modeOf(it), w = db.active;
  const sets = o => o.items.filter(x => x.ex === it.ex && modeOf(x) === mode).flatMap(working);
  const old = db.workouts.filter(o => o.start < w.start).flatMap(sets);
  if (!old.length) return [];
  const session = sets(w).filter(x => x !== s);
  const tests = mode === "r" ? [["Reps", x => x.reps, ""]] : mode === "wt" ? [["Peso", x => x.kg, " kg"], ["Tiempo", x => x.sec, " s"]]
    : [["Peso", x => x.kg, " kg"], ...(has1rm(it) ? [["1RM", orm, " kg"]] : [])];
  return tests.filter(([, f]) => f(s) > Math.max(...old.map(f), ...session.map(f)))
    .map(([label, f, unit]) => label === "Reps" ? `${fmt(f(s))} reps` : `${label} ${fmt(f(s))}${unit}`);
}
function prChime() { // dos tonos ascendentes, distinto del pitido único de fin de descanso
  try {
    if (!audio) return;
    const t = audio.currentTime;
    [[987.77, 0, .14], [1318.51, .13, .34]].forEach(([f, dt, d]) => { const o = audio.createOscillator(); o.frequency.value = f; o.connect(audio.destination); o.start(t + dt); o.stop(t + dt + d); });
  } catch { /* sin audio */ }
  navigator.vibrate?.(120);
}
let prTimer = 0;
function celebratePR(it, texts) {
  const el = $("pr"); if (!el) return;
  el.innerHTML = `<span class="cup">${icon("trophy")}</span><span class="prtxt"><b>¡Nuevo PR!</b><small>${esc(exo(it.ex).name)} · ${texts.map(esc).join(" · ")}</small></span>`;
  el.hidden = false;
  clearTimeout(prTimer);
  prTimer = setTimeout(() => { el.hidden = true; }, 3500);
  prChime();
}
// Superseries: "link" une un bloque con el anterior
function groups(items) {
  const sizes = []; items.forEach((it, i) => { if (i && it.link) sizes[sizes.length - 1]++; else sizes.push(1); });
  const out = []; let letter = 0;
  sizes.forEach(n => { const L = n > 1 ? String.fromCharCode(65 + letter++) : ""; for (let k = 0; k < n; k++) out.push(L ? { label: L + (k + 1), color: (letter - 1) % 3, last: k === n - 1 } : null); });
  return out;
}

// Borrar o subir no debe mover un ejercicio a otra superserie
function dropItem(list, k) { const [gone] = list.splice(k, 1); if (!gone.link && list[k]) list[k].link = false; }
function swapUp(list, k) {
  const a = !!list[k - 1].link, b = !!list[k].link;
  [list[k - 1], list[k]] = [list[k], list[k - 1]];
  list[k - 1].link = a; list[k].link = b;
}

// ---------- Diálogos propios (alert/confirm se bloquean en algunas vistas) ----------
function ask(message, confirmable = true) {
  return new Promise(resolve => {
    const d = document.createElement("dialog"); d.className = "alert";
    d.innerHTML = `<p>${esc(message)}</p><div class="seg">${confirmable ? `<button type="button" data-q="0">Cancelar</button>` : ""}<button type="button" data-q="1" class="primary">Aceptar</button></div>`;
    const end = ok => { d.close(); d.remove(); resolve(ok); };
    d.addEventListener("click", ev => { const b = ev.target.closest("[data-q]"); if (b) end(b.dataset.q === "1"); });
    d.addEventListener("cancel", ev => { ev.preventDefault(); end(false); });
    document.body.append(d); d.showModal();
  });
}
const notify = message => { ask(message, false); };

// ---------- Iconos ----------
const PATHS = {
  gear: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>', plate: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.5"/>',
  left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  star: '<path d="M12 4l2.4 5 5.4.7-4 3.8 1 5.4-4.8-2.6-4.8 2.6 1-5.4-4-3.8 5.4-.7z"/>', play: '<path d="M8 5.5l11 6.5-11 6.5z"/>', stop: '<rect x="7" y="7" width="10" height="10" rx="2"/>',
  dumbbell: '<path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"/>',
  trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 5.5H4.2A2.8 2.8 0 0 0 7 10M17 5.5h2.8A2.8 2.8 0 0 1 17 10"/><path d="M12 14v3"/><path d="M8.5 20h7"/><path d="M10.2 20l.9-3h1.8l.9 3"/>' };
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${PATHS[n]}</svg>`;

// ---------- Esquemas de movimiento: 2 poses SVG (inicio / final) por patrón ----------
// Figura en un lienzo 100×100. Cada pose: h cabeza, n hombros, p cadera,
// a brazos [[codo, mano]…], l piernas [[rodilla, pie]…]; el primer par es el lado cercano.
const P = (h, n, p, a, l, extra = "") => ({ h, n, p, a, l, extra });
const line = (pts, cls) => `<polyline class="${cls}" points="${pts.map(q => q.join(",")).join(" ")}"/>`;
const rail = (...pts) => line(pts, "gear");
const cable = (...pts) => line(pts, "cable");
const plate = ([x, y], r = 8) => `<circle class="load" cx="${x}" cy="${y}" r="${r}"/><circle class="hub" cx="${x}" cy="${y}" r="2"/>`;
const bell = ([x, y]) => `<rect class="load" x="${x - 6}" y="${y - 3.5}" width="12" height="7" rx="3"/>`;
const bench = (x1, y1, x2, y2) => rail([x1, y1], [x2, y2]) + rail([(x1 + x2) / 2, (y1 + y2) / 2], [(x1 + x2) / 2, 92]);
const stand = P([50, 17], [50, 29], [50, 57], [[[47, 43], [48, 56]]], [[[50, 74], [52, 91]], [[46, 74], [44, 91]]]);
const front = (a, legs = [[[42, 74], [40, 91]], [[58, 74], [60, 91]]]) => P([50, 16], [50, 30], [50, 57], a, legs);
const sit = (a, extra = "") => P([43, 25], [42, 37], [42, 64], a, [[[62, 65], [63, 91]]], bench(32, 68, 54, 68) + rail([35, 66], [34, 34]) + extra);

const PATTERNS = {
  empuje_horizontal: ["Empuje horizontal", () => {
    const at = (elbow, hand) => P([22, 57], [33, 62], [62, 64], [[elbow, hand]], [[[76, 52], [80, 90]]], bench(16, 68, 66, 68) + plate(hand));
    return [at([46, 66], [39, 52]), at([34, 46], [34, 28])];
  }],
  empuje_vertical: ["Empuje vertical", () => [[[54, 40], [52, 28]], [[53, 17], [52, 5]]].map(([e, h]) => sit([[e, h]], plate(h, 6.5)))],
  apertura: ["Apertura / aducción de brazos", () => [[[[24, 30], [12, 24]], [[76, 30], [88, 24]]], [[[36, 40], [47, 34]], [[64, 40], [53, 34]]]].map(a => {
    const s = front(a, [[[36, 66], [36, 90]], [[64, 66], [64, 90]]]); s.extra = rail([50, 22], [50, 66]) + rail([34, 66], [66, 66]) + a.map(([, h]) => plate(h, 4.5)).join(""); return s; })],
  elevacion: ["Elevación de brazos", () => [[[[41, 44], [38, 57]], [[59, 44], [62, 57]]], [[[33, 29], [18, 27]], [[67, 29], [82, 27]]]].map(a => { const s = front(a); s.extra = a.map(([, h]) => bell(h)).join(""); return s; })],
  tiron_vertical: ["Tirón vertical", () => [[[[37, 17], [33, 5]], [[63, 17], [67, 5]]], [[[33, 46], [35, 31]], [[67, 46], [65, 31]]]].map(a => {
    const y = a[0][1][1], s = P([50, 20], [50, 33], [50, 62], a, [[[41, 72], [40, 91]], [[59, 72], [60, 91]]]);
    s.extra = cable([50, 0], [50, y]) + rail([27, y], [73, y]) + rail([36, 66], [64, 66]); return s; })],
  tiron_horizontal: ["Tirón horizontal", () => [[[[52, 46], [66, 48]], [34, 36]], [[[27, 57], [43, 53]], [34, 36]]].map(([[e, h]]) =>
    P([35, 23], [35, 36], [34, 66], [[e, h]], [[[52, 60], [68, 76]]], rail([22, 70], [48, 70]) + rail([72, 66], [72, 92]) + cable(h, [94, 50]) + plate(h, 3.5)))],
  curl: ["Flexión de codo", () => [[[52, 44], [56, 57]], [[53, 43], [60, 31]]].map(([e, h]) => ({ ...stand, a: [[e, h]], extra: bell(h) }))],
  triceps: ["Extensión de codo", () => [[[53, 43], [63, 33]], [[52, 44], [56, 58]]].map(([e, h]) => ({ ...stand, a: [[e, h]], extra: cable([66, 2], h) + plate(h, 3.5) }))],
  sentadilla: ["Sentadilla", () => [
    P([50, 17], [48, 29], [47, 57], [[[55, 37], [54, 29]]], [[[49, 74], [50, 91]]], plate([44, 29])),
    P([52, 34], [47, 45], [34, 69], [[[55, 52], [53, 44]]], [[[58, 70], [50, 91]]], plate([43, 45]))]],
  unilateral: ["Unilateral (una pierna)", () => [
    P([48, 18], [47, 30], [45, 56], [[[46, 45], [48, 59]]], [[[57, 73], [62, 91]], [[34, 70], [18, 68]]], rail([8, 71], [24, 71]) + rail([16, 71], [16, 92]) + bell([48, 59])),
    P([50, 32], [47, 43], [39, 68], [[[47, 57], [49, 71]]], [[[64, 72], [62, 91]], [[30, 84], [18, 68]]], rail([8, 71], [24, 71]) + rail([16, 71], [16, 92]) + bell([49, 71]))]],
  bisagra: ["Bisagra de cadera", () => [
    P([50, 17], [49, 29], [48, 57], [[[50, 43], [51, 57]]], [[[50, 74], [51, 91]]], plate([51, 57])),
    P([72, 45], [62, 49], [34, 57], [[[60, 63], [59, 76]]], [[[49, 73], [50, 91]]], plate([59, 76]))]],
  rodilla_ext: ["Extensión de rodilla", () => [[[62, 90], [62, 84]], [[89, 62], [84, 57]]].map(([f, pad]) => ({ ...sit([[[46, 52], [50, 64]]]), l: [[[64, 65], f]], extra: bench(30, 68, 56, 68) + rail([35, 66], [34, 34]) + plate(pad, 4) }))],
  rodilla_flex: ["Flexión de rodilla", () => [[[88, 68], [85, 62]], [[72, 40], [68, 44]]].map(([f, pad]) =>
    P([20, 57], [31, 63], [56, 65], [[[30, 76], [20, 74]]], [[[73, 67], f]], bench(24, 70, 70, 71) + plate(pad, 4)))],
  gemelo: ["Elevación de talones", () => [[84, 0], [76, 8]].map(([y, up]) =>
    P([50, 17 - up], [49, 29 - up], [49, 57 - up], [[[52, 42 - up], [53, 55 - up]]], [[[50, 72 - up], [49, y]]], rail([36, 90], [52, 90]) + line([[49, y], [57, 86]], "far") + bell([53, 55 - up])))],
  cadera: ["Separar / juntar piernas", () => [[[[45, 76], [44, 91]], [[55, 76], [56, 91]]], [[[30, 72], [22, 89]], [[70, 72], [78, 89]]]].map(l => {
    const s = front([[[38, 44], [42, 57]], [[62, 44], [58, 57]]], l); s.extra = rail([34, 60], [66, 60]) + l.map(([k]) => plate(k, 3.5)).join(""); return s; })],
  puente: ["Empuje de cadera", () => [
    P([22, 56], [30, 63], [52, 83], [[[42, 76], [52, 80]]], [[[68, 66], [72, 91]]], bench(12, 70, 32, 70) + plate([52, 80])),
    P([20, 58], [31, 62], [55, 63], [[[44, 58], [55, 60]]], [[[73, 64], [72, 91]]], bench(12, 70, 32, 70) + plate([55, 60]))]],
  core: ["Flexión de tronco / cadera", () => [
    P([17, 80], [28, 82], [56, 84], [[[30, 74], [20, 76]]], [[[72, 66], [84, 86]]]),
    P([36, 56], [41, 66], [56, 84], [[[48, 60], [39, 53]]], [[[72, 62], [84, 86]]])]],
  elevacion_piernas: ["Elevación de piernas", () => [[[[52, 72], [53, 89]]], [[[70, 52], [86, 55]]]].map(l =>
    P([50, 21], [49, 32], [49, 56], [[[49, 18], [50, 6]]], l, rail([32, 5], [68, 5])))],
  anti_rotacion: ["Anti-rotación (no girar)", () => [[[[34, 45], [47, 40]], [[62, 46], [53, 40]]], [[[39, 36], [49, 33]], [[61, 36], [51, 33]]]].map((a, i) => {
    const s = front(a, [[[40, 73], [34, 91]], [[60, 73], [66, 91]]]), hand = [50, i ? 33 : 40]; s.extra = cable([4, hand[1]], hand) + rail([4, 8], [4, 92]) + plate(hand, i ? 7 : 4); return s; })],
  isometrico: ["Isométrico (mantener)", () => [
    P([20, 76], [31, 80], [56, 84], [[[31, 90], [18, 90]]], [[[74, 86], [90, 89]]]),
    P([20, 66], [31, 70], [57, 74], [[[31, 90], [18, 90]]], [[[74, 80], [90, 89]]])]],
  acarreo: ["Acarreo (caminar cargado)", () => [[[[57, 73], [66, 90]], [[42, 74], [33, 89]]], [[[50, 74], [50, 91]], [[60, 70], [46, 80]]]].map(l => ({ ...stand, l, extra: bell([48, 56]) }))],
  landmine: ["Press / giro con landmine", () => [[[56, 42], [56, 30]], [[60, 25], [68, 13]]].map(([e, h]) => ({ ...stand, a: [[e, h]], extra: rail([95, 91], h) + plate([h[0] + (95 - h[0]) * .18, h[1] + (91 - h[1]) * .18], 7) }))],
  salto: ["Salto", () => [
    P([54, 40], [49, 50], [40, 72], [[[38, 60], [28, 68]]], [[[58, 74], [50, 91]]]),
    P([52, 9], [50, 21], [48, 48], [[[58, 12], [62, 2]]], [[[53, 64], [48, 80]]], rail([30, 91], [70, 91]))]],
  brazos_rectos: ["Tirón con brazos rectos", () => [[[62, 17], [73, 6]], [[55, 45], [58, 59]]].map(([el, h]) => ({ ...stand, a: [[el, h]], extra: cable([86, 0], h) + plate(h, 3.5) }))],
  encogimiento: ["Encogimiento de hombros", () => [0, 7].map(up => { const s = front([[[37, 44 - up], [36, 58 - up]], [[63, 44 - up], [64, 58 - up]]]); s.n = [50, 30 - up]; s.extra = bell([36, 58 - up]) + bell([64, 58 - up]); return s; })],
  trineo: ["Empujar o arrastrar trineo", () => [[[[56, 72], [58, 91]], [[30, 76], [16, 89]]], [[[45, 76], [33, 90]], [[56, 70], [52, 86]]]].map(l => P([55, 37], [47, 46], [32, 63], [[[59, 50], [70, 50]]], l, rail([72, 40], [72, 90], [94, 90]) + plate([83, 80], 8)))],
  cuello: ["Cuello", () => [[20, 66], [29, 57]].map(h => P(h, [34, 68], [60, 69], [[[44, 76], [54, 67]]], [[[74, 54], [82, 68]]], bench(30, 74, 68, 74)))],
  muneca: ["Muñeca", () => [[66, 68], [66, 54]].map(h => ({ ...sit([[[46, 60], h]]), extra: bench(32, 68, 54, 68) + rail([35, 66], [34, 34]) + plate(h, 6) }))]
};

// La primera regla que coincide decide el patrón (nombre sin acentos y en minúsculas)
const PATTERN_RULES = [
  ["anti_rotacion", /pallof|antirrotacion|anti rotacion/], ["cuello", /cuello/], ["muneca", /muneca/],
  ["landmine", /landmine|meadows/], ["trineo", /sled|trineo/], ["acarreo", /carry|farmer|acarreo/], ["salto", /jump|salto|bound|pliometric/],
  ["isometrico", /plank|plancha|isometric|hold|dead bug|ab wheel/], ["elevacion_piernas", /elevacion(es)? de piernas|rodillas al pecho/],
  ["core", /crunch|abdominal/], ["unilateral", /bulgara|split squat|zancada|estocada|lunge|caminata lateral/],
  ["cadera", /abduccion|aduccion/], ["puente", /hip thrust|empuje de cadera|puente/], ["gemelo", /gemelo|pantorrilla|talon|calf/],
  ["rodilla_flex", /curl femoral|curl de pierna|nordic/], ["rodilla_ext", /extension de cuadriceps/],
  ["bisagra", /peso muerto|rumano|hinge|buenos dias|extension de espalda|hiperextension/],
  ["sentadilla", /sentadilla|squat|prensa|press de piernas/],
  ["muneca", /wrist/], ["curl", /curl/], ["apertura", /apertura|pec deck|cruce|svend|pull apart/],
  ["encogimiento", /encogimiento|shrug/], ["elevacion", /elevacion|pajaros|vuelos/], ["triceps", /triceps|frances|fondos(?! en paralelas)/],
  ["brazos_rectos", /brazos rectos|pullover en polea/], ["triceps", /jalon de triceps/], ["tiron_vertical", /dominada|jalon|pullover/], ["tiron_horizontal", /remo|face pull|row/],
  ["empuje_vertical", /hombro|militar|arnold|push press/], ["empuje_horizontal", /press|flexiones|fondos|push/]
];
const BY_MUSCLE = { Pecho: "empuje_horizontal", Espalda: "tiron_horizontal", Hombros: "empuje_vertical", "Bíceps": "curl", Brazos: "curl", "Tríceps": "triceps", Piernas: "sentadilla", "Glúteos": "puente", Core: "core", "Full body": "acarreo" };
function patternOf(e) {
  const name = plain(e.name), rule = PATTERN_RULES.find(([, re]) => re.test(name));
  if (rule) return rule[0];
  if (e.kind === "Isométrico") return "isometrico";
  if (e.kind === "Acarreo") return "acarreo";
  if (e.kind === "Pliometría") return "salto";
  if (e.equipment === "Landmine") return "landmine";
  return BY_MUSCLE[e.muscle] || "sentadilla";
}
function poseSvg(pose) {
  const limbs = (list, from) => list.map(([mid, end], i) => line([from, mid, end], i ? "far" : "limb")).reverse().join("");
  return `<svg class="pose" viewBox="0 0 100 100" aria-hidden="true"><path class="floor" d="M4 94H96"/>${limbs(pose.l, pose.p)}${line([pose.n, pose.p], "torso")}<circle class="head" cx="${pose.h[0]}" cy="${pose.h[1]}" r="7"/>${pose.extra}${limbs(pose.a, pose.n)}</svg>`;
}
const posesOf = e => { const [label, make] = PATTERNS[patternOf(e)]; return { label, poses: make().map(poseSvg) }; };

// ---------- Piezas ----------
const btn = (a, label, v = "", cls = "") => `<button type="button" class="${cls}" data-a="${a}" data-v="${esc(v)}">${label}</button>`;
// Mapa anatómico propio: se dibuja media figura y se refleja
const BODY = {
  base: ['<path d="M17.6 11.5h4.8v3.6l5 1.4H12.6l5-1.400Z"/>', '<path d="M20 16h-7.400Q10 24 13 31q1.400 6 .9 11L13 49.500h7Z"/>', '<path d="M10.500 19q-4 2-4.500 9L4.800 37.500 3.200 50q-.3 4.500 1.800 5t2.8-3.500L9.6 40l2.400-9 .8-11Z"/>', '<path d="M13 48.500h7l-.6 7-1 13.500.2 5-1.300 12.500q1.200 2.500-.5 3h-3.300q-.8-1 .3-3.500L12.6 73l1-5q-2.200-10-.6-19.500Z"/>'],
  front: [["Hombros", '<path d="M14.5 17q-6.500-.3-7.300 9.500 3.800-.3 6.300-3.500Z"/>'], ["Pecho", '<path d="M19.6 18.500h-5q-2.800 3.800-2 8.800 2.800 3.200 7 1.200Z"/>'], ["Bíceps Brazos", '<path d="M10.8 26.500q-3.800 1.500-4.400 10.500 3.600 1 4.900-4.500Z"/>'], ["Brazos", '<path d="M8.600 39q-3.600 1-4.700 11.500l2.300.7q3-6 3.300-11Z"/>'],
    ["Core", '<path d="M19.6 30.500h-3.400l-.4 4.300h3.800ZM19.6 36h-3.800l-.1 4.300h3.900ZM19.6 41.500h-3.900l.6 6.5 3.3 2.500Z"/>'], ["Piernas", '<path d="M14.3 50q-2 8.500-.1 17.5l3 .6q2-7.600 1.700-13.600Z"/>'], ["Piernas", '<path d="M14 71q-1.200 5.500.9 11.500l1.700-.2q1.200-6.300.6-11.100Z"/>']],
  back: [["Hombros", '<path d="M14.5 17.500q-6.500-.3-7.300 9 3.800-.2 6.700-3.300Z"/>'], ["Espalda", '<path d="M19.6 15.500 14.800 18l1.400 5 3.4 7ZM14.200 23.500q-2.600 1.500-1.700 6 1.400 6.500 3.200 10l3.900-2.500V32.500Z"/>'], ["Tríceps Brazos", '<path d="M11 25.500q-4.200 2-4.700 11.500 3.400 1.200 4.900-4Z"/>'], ["Brazos", '<path d="M8.600 39q-3.600 1-4.700 11.500l2.300.7q3-6 3.300-11Z"/>'],
    ["Core", '<path d="M19.6 39l-3.200 2.200-.3 5.3h3.5Z"/>'], ["Glúteos", '<path d="M19.6 48.500h-5.800q-1.700 6 1.200 9.5 3 1.800 4.6-1Z"/>'], ["Piernas", '<path d="M14 59.500q2.500 1.700 5.300.1l-1.1 8.9h-3.900Z"/>'], ["Piernas", '<path d="M14.4 70.500q-2.200 4.500 0 9.5l2.4.1q1.800-5 .7-9.6Z"/>']] };
const sideOf = e => ["Espalda", "Tríceps", "Glúteos"].includes(e.muscle) ? "back" : "front";
function anatomy(e, side, box = "0 0 40 90") {
  const cls = names => e.muscle === "Full body" ? "all" : names.split(" ").includes(e.muscle) ? "on" : names.split(" ").some(n => (e.secondary || []).includes(n)) ? "sec" : "";
  const half = BODY.base.join("") + BODY[side].map(([n, shape]) => shape.replace("/>", ` class="z ${cls(n)}"/>`)).join("");
  return `<svg class="anat" viewBox="${box}" aria-hidden="true"><ellipse cx="20" cy="6.500" rx="4.3" ry="5.3"/><g>${half}</g><g transform="matrix(-1 0 0 1 40 0)">${half}</g></svg>`;
}
const bodyMap = e => `<div class="card bodymap" role="group" aria-label="Músculo principal: ${esc(e.muscle)}">${["front", "back"].map(s => `<figure>${anatomy(e, s)}<figcaption>${s === "front" ? "Frente" : "Espalda"}</figcaption></figure>`).join("")}</div>`;
const crop = e => ["Piernas", "Glúteos"].includes(e.muscle) ? "5 44 30 40" : e.muscle === "Full body" ? "0 0 40 90" : "4 11 32 40";
// Visuales por prioridad: 1) foto propia 2) ilustración de guia.js 3) esquema de 2 poses 4) mapa muscular.
// Si una imagen falla (URL sin red, archivo dañado) se pasa al siguiente nivel.
const broken = new Set();
function guideOf(e) {
  const g = window.GUIA, hit = g?.m?.[plain(e.name)], art = hit && g.img?.[hit[0]];
  return art && !broken.has(art[1]) && !broken.has(art[2]) ? { title: art[0], start: art[1], end: art[2], variant: !!hit[1], repdb: !/^\d+$/.test(hit[0]) } : null;
}
const ownImg = e => { const src = imgSrc(e.image); return src && !broken.has(src) ? src : ""; };
const external = src => src.startsWith("https:") ? ' referrerpolicy="no-referrer"' : "";
const figures = (start, end) => `<div class="pair">${[["Inicio", start], ["Final", end]].map(([label, art]) => `<figure>${art}<figcaption>${label}</figcaption></figure>`).join("")}</div>`;
const credit = 'Ilustración: Everkinetic, CC BY-SA 4.0 (colores invertidos y tamaño reducido)';
const creditRepDB = 'Ilustración: Exercise data by RepDB (repdb.co)';
function guideBlock(e, g) {
  if (g) {
    const img = (src, pos) => `<img class="ink" src="${src}" alt="${esc(e.name)}: posición ${pos}" data-fallback="${esc(e.id)}">`;
    return `<div class="guia">${g.variant ? `<span class="variant">Variante</span>` : ""}${figures(img(g.start, "inicial"), img(g.end, "final"))}<p>${g.variant ? "Ejercicio parecido, no idéntico: fíjate en el movimiento general. " : ""}${esc(g.title)} · ${g.repdb ? creditRepDB : credit}</p></div>`;
  }
  const s = posesOf(e);
  return `<div class="guia">${figures(...s.poses)}<p>Esquema del patrón: ${esc(s.label.toLowerCase())}. Orienta el movimiento; no representa tu máquina ni sustituye la técnica.</p></div>`;
}
const visual = e => `${ownImg(e) ? `<img class="photo" src="${esc(ownImg(e))}" alt="Tu foto de ${esc(e.name)}" data-fallback="${esc(e.id)}"${external(ownImg(e))}>` : ""}<div data-visual="${esc(e.id)}">${guideBlock(e, guideOf(e))}</div>`;
function guideSheet(id) {
  const e = exo(id);
  sheet(`<h2>${esc(e.name)}</h2>${visual(e)}<h3>Músculos</h3>${bodyMap(e)}`, true);
}
function thumb(e) {
  const own = ownImg(e), g = own ? null : guideOf(e);
  if (own) return `<img class="thumb" src="${esc(own)}" alt="" data-fallback="${esc(e.id)}" data-thumb${external(own)}>`;
  if (g) return `<span class="thumb"><img class="ink" src="${g.end}" alt="" data-fallback="${esc(e.id)}" data-thumb></span>`;
  return `<span class="thumb">${posesOf(e).poses[1]}</span>`;
}
document.addEventListener("error", ev => {
  const t = ev.target; if (!t?.dataset?.fallback) return;
  const e = exo(t.dataset.fallback); broken.add(t.getAttribute("src"));
  if (t.hasAttribute("data-thumb")) { (t.closest("span.thumb") || t).outerHTML = thumb(e); return; }
  if (t.classList.contains("photo")) { t.remove(); return; }
  const box = t.closest("[data-visual]"); if (box) box.innerHTML = guideBlock(e, guideOf(e));
}, true);
const ibtn = (a, name, label, v = "", cls = "") => `<button type="button" class="icon ${cls}" data-a="${a}" data-v="${esc(v)}" aria-label="${label}">${icon(name)}</button>`;
const GROUPS = { Todos: null, Pecho: ["Pecho"], Espalda: ["Espalda"], Pierna: ["Piernas", "Glúteos"], Hombro: ["Hombros"], Brazos: ["Brazos", "Bíceps", "Tríceps"], Core: ["Core"], "Full body": ["Full body"] };
const plain = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const today = () => new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
const title = (text, conFecha = false) => `<header class="head-main"><div class="brandrow"><img class="brandlogo" src="logo.png" alt="" aria-hidden="true"><span class="brandword">BULLDECK <em>FIT</em></span><span class="grow"></span>${ibtn("settings", "gear", "Ajustes")}</div><div>${conFecha ? `<span class="eyebrow">${today()}</span>` : ""}<h1>${text}</h1></div></header>`;
const options = (list, cur) => list.map(o => `<option ${o === cur ? "selected" : ""}>${esc(o)}</option>`).join("");

// ---------- Entrenamiento ----------
const noteRows = t => Math.min(5, Math.max(1, Math.ceil(String(t || "").length / 34)));
function setRow(it, i, s, j, n, p) {
  const mode = modeOf(it), k = `${i}.${j}`, g = ghost(it, j), hold = db.active.hold;
  const field = (f, label, decimal) => `<input inputmode="${decimal ? "decimal" : "numeric"}" aria-label="${label}" data-f="${f}" data-i="${i}" data-j="${j}" value="${comma(s[f] || "")}" placeholder="${comma(g[f] || "")}" ${f === "sec" && hold?.k === k ? "readonly" : ""}>`;
  const second = mode === "wt" ? `<span class="hold">${field("sec", "segundos")}${ibtn("hold", hold?.k === k ? "stop" : "play", "Cronómetro de serie", k, "blue")}</span>` : field("reps", "reps");
  const pr = s.done && ui.prs.has(k) ? ` <span class="badge">PR</span>` : "";
  return `<div class="set">${btn("delat", icon("trash"), k, "del")}<div class="grid ${mode} ${s.done ? "done" : ""} ${ui.flash === k ? "pop" : ""}">${btn("type", s.type === "N" ? n : s.type, k, "badge-set " + s.type)}
    ${p ? btn("copy", `<span class="prevIn">${describe(p, mode)}${pr}</span>`, k, "prev") : `<span class="prev"><span class="prevIn">–${pr}</span></span>`}
    ${mode === "r" ? "<span></span>" : field("kg", "kg", true)}${second}
    <button type="button" class="ok" data-a="done" data-v="${k}" aria-label="Completar serie" aria-pressed="${s.done}">${icon("check")}</button></div></div>
    ${db.showRpe ? `<div class="rpe">RPE <select data-rpe="${k}" aria-label="RPE"><option value="0">–</option>${[6,6.5,7,7.5,8,8.5,9,9.5,10].map(v => `<option value="${v}" ${s.rpe === v ? "selected" : ""}>${v}</option>`).join("")}</select></div>` : ""}`;
}
function activeView() {
  const w = db.active, gs = groups(w.items);
  return `<div class="top"><div class="row"><img class="toplogo" src="logo.png" alt="" aria-hidden="true"><input id="wname" value="${esc(w.name)}" aria-label="Nombre de la sesión">${ibtn("smenu", "more", "Opciones de la sesión")}</div>
  <div class="stats"><span>${w.pausedAt ? "En pausa" : "Duración"}<b id="dur">${clock(duration(w))}</b></span><span>Volumen<b id="vol"></b></span><span>Series<b id="cnt"></b></span><span>Mejor 1RM<b id="orm"></b></span>${btn("finish", "Finalizar", "", "pill")}</div></div>
  ${w.items.map((it, i) => {
    const e = exo(it.ex), mode = modeOf(it), prev = previous(it.ex, mode), sg = gs[i]; let n = 0;
    return `<section class="card ${sg ? "ss c" + sg.color : ""}">${sg ? `<span class="sslabel">${sg.label}</span>` : ""}<div class="row"><button type="button" class="peek" data-a="guide" data-v="${esc(e.id)}" aria-label="Ver guía del ejercicio">${thumb(e)}</button><div class="grow">${btn("open", esc(e.name), e.id, "name")}<div class="mut">${[esc(e.muscle), e.kind !== "Fuerza" ? `<em>${esc(e.kind)}</em>` : "", it.kg ? "objetivo " + fmt(it.kg) + " kg" : "", it.target ? esc(it.target) : ""].filter(Boolean).join(" · ")}</div></div>${ibtn("menu", "more", "Opciones", i)}</div>
    <textarea class="note" data-note="${i}" rows="${noteRows(it.note ?? e.note)}" placeholder="Añadir nota" aria-label="Nota">${esc(it.note ?? e.note)}</textarea>
    <div class="grid head ${mode} ${mode === "r" ? "" : "crowded"}"><span>SET</span><span class="hcell"><span class="hlabel">ANTERIOR</span><span class="tools">${btn("mode", MODES[mode], i, "chip")}${mode === "r" ? "" : btn("plates", "Discos", i, "chip")}</span></span>${mode === "r" ? "<span></span>" : btn("plates", "KG", i, "kgh")}<span>${mode === "wt" ? "SEG" : "REPS"}</span><span>✓</span></div>
    ${it.sets.map((s, j) => { if (s.type === "N") n++; return setRow(it, i, s, j, n, prev[j]); }).join("")}
    <div class="actions">${btn("addset", "+ Añadir serie", i, "add")}<button type="button" class="less" data-a="delset" data-v="${i}" aria-label="Eliminar última serie">Quitar última</button></div></section>`;
  }).join("")}
  <div class="foot">${btn("pick", "+ Añadir ejercicio", "active", "solid")}</div>`;
}
function routineEditor() {
  const r = ui.editing, gs = groups(r.items);
  return `<div class="row">${btn("rcancel", "Cancelar", "", "link")}<b>Rutina</b>${btn("rsave", "Guardar", "", "link")}</div>
  <label>Nombre de la rutina</label><input id="rname" value="${esc(r.name)}" placeholder="Ej. Torso A">
  ${r.items.map((it, i) => { const sg = gs[i], field = (f, label, mode, ph) => `<span><label>${label}</label><input inputmode="${mode}" aria-label="${label}" data-r="${f}" data-i="${i}" value="${esc(it[f] || "")}" placeholder="${ph}"></span>`;
    return `<section class="card routine ${sg ? "ss c" + sg.color : ""}">${sg ? `<span class="sslabel">${sg.label}</span>` : ""}<div class="row">${thumb(exo(it.ex))}<b class="grow">${esc(exo(it.ex).name)}</b>${ibtn("rup", "up", "Subir", i)}${ibtn("rdel", "trash", "Quitar", i, "danger")}</div>
    <div class="cfg">${field("sets", "Series", "numeric", "3")}${field("kg", "Kg", "decimal", "–")}${field("target", "Reps / seg", "text", "8-12")}${field("rest", "Descanso", "numeric", "90")}</div>
    <textarea class="note" data-r="note" data-i="${i}" rows="${noteRows(it.note)}" placeholder="Notas fijas" aria-label="Notas">${esc(it.note)}</textarea>
    ${i ? btn("rlink", it.link ? "Separar de la superserie" : "Superserie con el anterior", i, "chip") : ""}</section>`; }).join("")}
  <div class="foot">${btn("pick", "+ Ejercicio", "routine", "soft")}${btn("rsave", "Guardar rutina", "", "solid")}</div>`;
}
// Estimación: 40 s por serie más su descanso, redondeada a 5 min
const estimate = r => Math.max(5, Math.round(r.items.reduce((t, i) => t + num(i.sets) * (40 + num(i.rest ?? exo(i.ex).rest)), 0) / 300) * 5);
function lastRun(r) {
  const w = sorted().find(x => x.name === r.name); if (!w) return "Sin estrenar";
  const day = t => new Date(t).setHours(0, 0, 0, 0), d = Math.round((day(Date.now()) - day(w.start)) / 864e5);
  return "Última vez " + (d < 1 ? "hoy" : d === 1 ? "ayer" : `hace ${d} días`);
}
function routineCard(r) {
  const gs = groups(r.items), list = r.items.map(i => exo(i.ex));
  const tags = [...new Set(list.map(e => e.muscle))].slice(0, 4).map(m => `<span class="tag">${esc(m)}</span>`).join("")
    + [...new Set(list.map(e => e.kind).filter(k => k !== "Fuerza"))].map(k => `<span class="tag kind">${esc(k)}</span>`).join("");
  const line = (it, i) => `<li><span class="idx">${gs[i] ? gs[i].label : i + 1}</span><span class="grow">${esc(exo(it.ex).name)}</span><span class="mut">${num(it.sets)} ${num(it.sets) === 1 ? "serie" : "series"}</span></li>`;
  return `<section class="card routine-card"><div class="row"><div class="grow"><b class="rtitle">${esc(r.name)}</b><div class="mut">${r.items.length} ej · ~${estimate(r)} min · ${lastRun(r)}</div></div>${ibtn("rmenu", "more", "Opciones de rutina", r.id)}</div>
  <div class="tags">${tags}</div><ul class="plan">${r.items.map(line).join("")}</ul>
  <div class="row cta"><div class="stack">${list.slice(0, 4).map(thumb).join("")}</div>${btn("start", "Empezar " + icon("play"), r.id, "solid")}</div></section>`;
}
function workoutView() {
  if (db.active) return activeView();
  if (ui.editing) return routineEditor();
  if (!db.routines.length) return `${title("Entrenamiento", true)}<section class="onboard"><h2>Monta tu primera rutina</h2>
  <ol><li><b>Elige ejercicios</b><span>Del catálogo o creados por ti.</span></li><li><b>Define series y descansos</b><span>Une superseries si las usas.</span></li><li><b>Entrena y compara</b><span>Cada sesión guarda tu referencia para la siguiente.</span></li></ol>
  <div class="foot">${btn("rnew", "Crear rutina", "", "solid")}${btn("start", "Entrenar sin rutina", "", "link")}</div></section>`;
  return `${title("Entrenamiento", true)}<div class="quick">${btn("start", "Sesión libre", "", "soft")}${btn("rnew", "+ Rutina", "", "soft")}</div>
  ${db.routines.map(routineCard).join("")}`;
}

// ---------- Compartir (historia estilo Strava, 1080×1920) ----------
const loadImg = src => new Promise(res => { if (!src) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
// Selector temporal de foto: solo para la tarjeta, no se guarda en los datos
const pickPhoto = () => new Promise(res => {
  const inp = document.createElement("input");
  inp.type = "file"; inp.accept = "image/*"; inp.style.display = "none";
  let done = false;
  const finish = v => { if (done) return; done = true; inp.remove(); res(v); };
  inp.addEventListener("change", () => {
    const f = inp.files && inp.files[0];
    if (!f) return finish(null);
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => { URL.revokeObjectURL(url); finish(im); };
    im.onerror = () => { URL.revokeObjectURL(url); finish(null); };
    im.src = url;
  });
  // Si cancela el selector, el foco vuelve a la ventana sin archivo elegido
  window.addEventListener("focus", () => setTimeout(() => { if (!inp.files || !inp.files.length) finish(null); }, 900), { once: true });
  document.body.appendChild(inp);
  inp.click();
});
// Tarjeta ya generada, en memoria: la hoja la comparte con un gesto fresco (sin awaits previos)
let pendingShare = null;
function shareSheet(planB) {
  if (!pendingShare) return;
  const can = !planB && !!navigator.canShare && navigator.canShare({ files: [pendingShare.file] });
  sheet(`<h2>Tu historia está lista</h2>
  <img class="photo" src="${pendingShare.url}" alt="Tarjeta del entrenamiento lista para compartir">
  ${can ? btn("doshare", "Compartir", "", "primary wide")
    : `${btn("dlshare", "Descargar imagen", "", "primary wide")}<p class="mut">O mantén pulsada la imagen para guardarla directamente en Fotos.</p>`}
  ${btn("close", "Cerrar", "", "link wide")}`);
}
async function shareCard(id) {
  const w = db.workouts.find(x => x.id === id);
  if (!w) return;
  try {
    let photo = await loadImg(imgSrc(w.photo));
    if (!photo) photo = await pickPhoto();
    const W = 1080, H = 1920, X = 72, CW = W - 2 * X;
    const FG = "#F5F5F3", MUT = "#8E8E93", DONE = "#7D9B76", DARK = "#10130C", HAIR = "rgba(245,245,243,.14)";
    const SOFT = "rgba(245,245,243,.8)";
    const FONT = `-apple-system, system-ui, "Segoe UI", Roboto, sans-serif`;
    const DISPLAY = `"Avenir Next Condensed","Helvetica Neue Condensed","Arial Narrow Bold","Roboto Condensed","Arial Narrow",sans-serif`;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const c = cv.getContext("2d");
    c.fillStyle = "#0A0A0B"; c.fillRect(0, 0, W, H);
    const logo = await loadImg("logo.png"); // pitbull con fondo transparente, sin caja
    const pr = records(w);
    const fecha = new Date(w.start).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const fechaTxt = fecha.charAt(0).toUpperCase() + fecha.slice(1);
    const stats = [["DURACIÓN", clock(duration(w))], ["VOLUMEN", fmt(volume(w)) + " kg"], ["SERIES", String(setCount(w))]];
    // Envuelve el nombre a un máximo de líneas según el ancho disponible
    const wrap = (size, maxW, maxLines) => {
      c.font = `700 ${size}px ${DISPLAY}`;
      const words = String(w.name).split(/\s+/), lines = [];
      let line = "";
      for (const word of words) {
        const t = line ? line + " " + word : word;
        if (c.measureText(t).width > maxW && line) { lines.push(line); line = word; if (lines.length === maxLines) { line = ""; break; } } else line = t;
      }
      if (line && lines.length < maxLines) lines.push(line);
      if (lines.length === maxLines && words.join(" ") !== lines.join(" ")) lines[maxLines - 1] = lines[maxLines - 1].replace(/[\s,·-]+$/, "") + "…";
      return lines;
    };
    const tracking = px => { try { c.letterSpacing = px; } catch {} };
    const badgeW = () => { c.font = `700 27px ${FONT}`; return c.measureText(`${pr.length} PR`).width + 38; };
    const badge = (x, y) => { // insignia salvia «N PR», devuelve su ancho
      const tag = `${pr.length} PR`, tw = badgeW();
      c.save(); c.shadowColor = "transparent";
      c.fillStyle = "rgba(125,155,118,.17)"; c.beginPath(); c.roundRect(x, y - 25, tw, 50, 10); c.fill();
      c.fillStyle = DONE; c.textBaseline = "middle"; c.fillText(tag, x + 19, y + 1);
      c.restore();
      return tw;
    };
    const statRow = (y, align) => { // etiquetas pequeñas encima de cifras grandes
      stats.forEach(([label, val], k) => {
        const colW = CW / 3, sx = align === "center" ? X + colW * k + colW / 2 : X + colW * k;
        c.textAlign = align;
        c.fillStyle = photo ? SOFT : MUT; c.font = `600 23px ${FONT}`; tracking("3px");
        c.fillText(label, sx, y);
        tracking("0px");
        c.fillStyle = FG; c.font = `700 58px ${FONT}`;
        c.fillText(val, sx, y + 58);
        c.textAlign = "left";
      });
    };
    // Marca protagonista: pitbull en línea blanca sobre el wordmark, centrado abajo
    const brand = (logoW, wmSize, wmY) => {
      if (logo) {
        const lh = logoW * logo.height / logo.width;
        c.save(); c.shadowColor = "transparent";
        c.drawImage(logo, (W - logoW) / 2, wmY - 66 - lh, logoW, lh);
        c.restore();
      }
      c.fillStyle = FG; c.font = `700 ${wmSize}px ${DISPLAY}`; tracking("12px");
      c.textAlign = "center"; c.fillText("BULLDECK FIT", W / 2, wmY); c.textAlign = "left";
      tracking("0px");
    };
    c.textBaseline = "middle";
    if (photo) {
      // Foto a pantalla completa (cover, recorte centrado)
      const s = Math.max(W / photo.width, H / photo.height), dw = photo.width * s, dh = photo.height * s;
      c.drawImage(photo, (W - dw) / 2, (H - dh) / 2, dw, dh);
      const g = c.createLinearGradient(0, H * 0.34, 0, H);
      g.addColorStop(0, "rgba(10,10,11,0)"); g.addColorStop(0.52, "rgba(10,10,11,.58)"); g.addColorStop(1, "rgba(10,10,11,.93)");
      c.fillStyle = g; c.fillRect(0, Math.round(H * 0.34), W, Math.round(H * 0.66));
      c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 14; c.shadowOffsetY = 2;
      // Zona baja: nombre, fecha + PR, cifras; la marca cierra abajo en el centro
      const logoH = logo ? 190 * logo.height / logo.width : 0;
      const statsY = H - 80 - 66 - logoH - 118;
      const metaY = statsY - 100;
      const lines = wrap(78, CW, 2), lh = 94;
      let y = metaY - 56 - lines.length * lh;
      c.fillStyle = FG; c.font = `700 78px ${DISPLAY}`;
      lines.forEach(l => { c.fillText(l, X, y + lh / 2); y += lh; });
      let fx = X;
      if (pr.length) fx += badge(fx, metaY) + 26;
      c.fillStyle = SOFT; c.font = `400 30px ${FONT}`;
      c.fillText(fechaTxt, fx, metaY + 1);
      statRow(statsY, "left");
      brand(190, 58, H - 80);
      c.shadowColor = "transparent"; c.shadowBlur = 0; c.shadowOffsetY = 0;
    } else {
      // Póster sin foto: composición centrada sobre negro
      c.strokeStyle = HAIR; c.lineWidth = 2; c.strokeRect(36, 36, W - 72, H - 72);
      c.textAlign = "center";
      c.fillStyle = MUT; c.font = `600 27px ${FONT}`; tracking("5px");
      c.fillText(fechaTxt.toUpperCase(), W / 2, 520);
      tracking("0px");
      const lines = wrap(92, CW, 2), lh = 108;
      c.fillStyle = FG; c.font = `700 92px ${DISPLAY}`;
      let y = 612;
      lines.forEach(l => { c.fillText(l, W / 2, y + lh / 2); y += lh; });
      c.textAlign = "left";
      if (pr.length) { badge((W - badgeW()) / 2, y + 56); y += 112; }
      statRow(y + 104, "center");
      brand(210, 62, H - 84);
    }
    const blob = await new Promise(res => cv.toBlob(res, "image/png"));
    if (!blob) throw new Error("canvas");
    if (pendingShare) URL.revokeObjectURL(pendingShare.url);
    pendingShare = { file: new File([blob], "bulldeck-fit-historia.png", { type: "image/png" }), url: URL.createObjectURL(blob) };
    shareSheet(false); // vista previa en la app; el share sale del botón de la hoja, con gesto fresco
  } catch { notify("No se pudo crear la imagen para compartir."); }
}

// ---------- Historial ----------
function historyView() {
  const w = db.workouts.find(x => x.id === ui.workout);
  if (w) {
    const pr = records(w);
    return `${btn("hback", icon("left") + "Historial", "", "link")}<span class="eyebrow">${date(w.start)}</span><h1>${esc(w.name)}</h1><div class="stats"><span>Duración<b>${clock(duration(w))}</b></span><span>Volumen<b>${fmt(volume(w))} kg</b></span><span>Series<b>${setCount(w)}</b></span></div>
    ${pr.map(p => `<p><span class="badge">PR</span> ${esc(p)}</p>`).join("")}${imgSrc(w.photo) ? `<img class="photo wphoto" src="${esc(imgSrc(w.photo))}" alt="Foto de la sesión">` : ""}
    ${w.items.map(i => `<section class="card">${btn("open", esc(exo(i.ex).name), i.ex, "name")}${i.note ? `<div class="mut">${esc(i.note)}</div>` : ""}${i.sets.map((s, j) => `<div class="row"><span class="mut ${s.type}">${s.type === "N" ? i.sets.slice(0, j + 1).filter(x => x.type === "N").length : s.type}</span><span>${describe(s, modeOf(i))}${s.rpe ? ` · RPE ${s.rpe}` : ""}</span></div>`).join("")}</section>`).join("")}
    ${btn("share", "Compartir", w.id, "solid wide")}
    ${btn("wrm", "Eliminar entrenamiento", w.id, "link danger wide")}`;
  }
  let month = "";
  return `${title("Historial")}${sorted().map(x => {
    const n = records(x).length, m = new Date(x.start).toLocaleDateString("es-ES", { month: "long", year: "numeric" }), head = m !== month ? `<h3>${month = m}</h3>` : "";
    return head + btn("wopen", `<span class="day"><b>${new Date(x.start).getDate()}</b>${new Date(x.start).toLocaleDateString("es-ES", { weekday: "short" })}</span><span class="grow"><b>${esc(x.name)}</b> ${n ? `<span class="badge">${n} PR</span>` : ""}<br><span class="mut">${clock(duration(x))} · ${fmt(volume(x))} kg · ${setCount(x)} ${setCount(x) === 1 ? "serie" : "series"}</span></span>${icon("right")}`, x.id, "tap");
  }).join("") || `<p class="mut">Aún no hay entrenamientos. Al guardar uno aparecerá aquí.</p>`}`;
}

// ---------- Ejercicios ----------
function exercisesView() {
  if (ui.exercise) {
    const e = exo(ui.exercise), real = db.exercises.includes(e);
    return `${btn("back", icon("left") + "Ejercicios", "", "link")}<h1>${esc(e.name)}</h1><p class="mut">${esc([e.muscle, ...e.secondary].join(", "))} · ${esc(e.equipment)} · descanso ${e.rest} s</p>
    ${visual(e)}<h3>Músculos</h3>${bodyMap(e)}
    ${real ? `<div class="seg">${btn("fav", e.fav ? "Quitar favorito" : "Favorito", e.id, e.fav ? "on" : "")}${btn("editex", "Editar", e.id)}${btn("rmex", "Eliminar", e.id, "danger")}</div>` : ""}${statsFor(e.id)}`;
  }
  const groups = ["Todos", ...MUSCLES.filter(m => library().some(e => e.muscle === m))];
  return `${title("Ejercicios")}${btn("newex", icon("plus") + "Crear ejercicio", "lib", "primary wide")}
  <div class="chips" style="margin-top:10px">${groups.map(g => btn("muscle", g, g, g === ui.muscle ? "on" : "")).join("")}</div>
  <div class="list card">${library().filter(e => ui.muscle === "Todos" || e.muscle === ui.muscle).map(e => btn("open", `${thumb(e)}<span class="grow">${esc(e.name)}<br><span class="mut">${esc(e.muscle)} · ${esc(e.equipment)}</span></span>`, e.id)).join("") || `<p class="mut">Sin ejercicios.</p>`}</div>`;
}

// ---------- Progreso ----------
const RANGES = [["4 sem", 28], ["3 m", 91], ["6 m", 182], ["1 año", 365], ["Todo", 0]];
let chartId = 0;
function chart(pts, label, unit) {
  const vs = pts.map(p => p.v), lo = Math.min(...vs), hi = Math.max(...vs), id = "area" + ++chartId;
  const xy = pts.map((p, i) => [pts.length > 1 ? 8 + i * 304 / (pts.length - 1) : 160, hi === lo ? 55 : 100 - (p.v - lo) / (hi - lo) * 90]);
  return `<section class="card chart"><div class="row"><b>${label}</b><span class="mut">máx. ${fmt(hi)} ${unit}</span></div>
  <svg viewBox="0 0 320 112" role="img" aria-label="${label}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7BA7D9" stop-opacity=".28"/><stop offset="1" stop-color="#7BA7D9" stop-opacity="0"/></linearGradient></defs>
  <path class="gridline" d="M8 10H312M8 55H312M8 100H312"/>${pts.length > 1 ? `<path fill="url(#${id})" d="M${xy[0][0]} 108L${xy.join("L")}L${xy.at(-1)[0]} 108Z"/>` : ""}<polyline points="${xy.join(" ")}" fill="none" stroke="#7BA7D9" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${xy.at(-1)[0]}" cy="${xy.at(-1)[1]}" r="3.5" fill="#7BA7D9"/></svg>
  <div class="row mut small"><span>${date(pts[0].t)}</span><span>${date(pts.at(-1).t)}</span></div></section>`;
}
function statsFor(ex) {
  const e = exo(ex), all = sorted().reverse().map(w => ({ t: w.start, items: w.items.filter(i => i.ex === ex && working(i).length) })).filter(h => h.items.length);
  if (!all.length) return `<p class="mut">Sin datos todavía para este ejercicio.</p>`;
  const mode = modeOf(all.at(-1).items[0]);
  const hist = all.map(h => ({ t: h.t, s: h.items.filter(i => modeOf(i) === mode).flatMap(working) })).filter(h => h.s.length);
  const top = f => s => Math.max(...s.map(f)), sum = f => s => s.reduce((a, x) => a + f(x), 0);
  const metrics = mode === "r" ? [[top(x => x.reps), "Repeticiones máximas", "reps"], [sum(x => x.reps), "Repeticiones por sesión", "reps"]]
    : mode === "wt" ? [[top(x => x.kg), "Peso máximo", "kg"], [top(x => x.sec), "Tiempo máximo", "s"]]
    : [[top(x => x.kg), "Peso máximo", "kg"], ...(has1rm({ ex: e.id, mode }) ? [[top(orm), "1RM estimado", "kg"]] : []), [sum(x => x.kg * x.reps), "Volumen por sesión", "kg"], [top(x => x.reps), "Repeticiones máximas", "reps"]];
  const prs = `<div class="prs">${metrics.map(([f, label, unit]) => `<div><span>${label}</span><b>${fmt(Math.max(...hist.map(h => f(h.s))))} <small>${unit}</small></b></div>`).join("")}</div>`;
  const shown = ui.range ? hist.filter(h => h.t >= Date.now() - ui.range * 864e5) : hist;
  const pills = `<div class="range" role="group" aria-label="Periodo">${RANGES.map(([l, d]) => btn("range", l, d, d === ui.range ? "on" : "")).join("")}</div>`;
  return `<h2>Récords</h2>${prs}<h2>Evolución</h2>${pills}${shown.length ? metrics.map(([f, label, unit]) => chart(shown.map(h => ({ t: h.t, v: f(h.s) })), label, unit)).join("") : `<p class="mut">Sin sesiones en este periodo.</p>`}`;
}
const monday = t => { const d = new Date(t); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; };
function streak() {
  const weeks = new Set(db.workouts.map(w => monday(w.start).toDateString()));
  const d = monday(Date.now()); let n = 0;
  if (!weeks.has(d.toDateString())) d.setDate(d.getDate() - 7); // la semana en curso aún puede cumplirse
  while (weeks.has(d.toDateString())) { n++; d.setDate(d.getDate() - 7); }
  return n;
}
function progressView() {
  const y = ui.month.getFullYear(), m = ui.month.getMonth();
  const hits = new Set(db.workouts.map(w => new Date(w.start).toDateString()));
  const offset = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  const used = [...new Set(sorted().flatMap(w => w.items.map(i => i.ex)))];
  if (!used.includes(ui.stat)) ui.stat = used[0] || "";
  const dist = {};
  db.workouts.filter(w => w.start > Date.now() - 30 * 864e5).forEach(w => w.items.forEach(i => {
    const k = exo(i.ex).muscle; const v = ui.dist === "sets" ? working(i).length : working(i).reduce((a, s) => a + (modeOf(i) === "wr" ? s.kg * s.reps : 0), 0);
    if (v) dist[k] = (dist[k] || 0) + v; }));
  const max = Math.max(1, ...Object.values(dist));
  return `${title("Progreso")}<section class="card"><div class="row streak"><span>Racha semanal</span><b>${streak()} ${streak() === 1 ? "semana" : "semanas"}</b></div>
  <div class="row">${ibtn("month", "left", "Mes anterior", -1, "blue")}<b>${ui.month.toLocaleDateString("es-ES", { month: "long", year: "numeric" })}</b>${ibtn("month", "right", "Mes siguiente", 1, "blue")}</div>
  <div class="cal">${["L","M","X","J","V","S","D"].map(d => `<span class="mut">${d}</span>`).join("")}${"<span></span>".repeat(offset)}
  ${Array.from({ length: days }, (_, d) => `<span class="${hits.has(new Date(y, m, d + 1).toDateString()) ? "hit" : ""}">${d + 1}</span>`).join("")}</div></section>
  <h2>Músculos, últimos 30 días</h2><div class="seg">${btn("dist", "Series", "sets", ui.dist === "sets" ? "on" : "")}${btn("dist", "Volumen", "vol", ui.dist === "vol" ? "on" : "")}</div>
  <section class="card">${Object.entries(dist).sort((a, b) => b[1] - a[1]).map(([k, v]) => btn("gomuscle", `<span>${esc(k)}</span><span><i style="width:${v / max * 100}%"></i></span><span>${fmt(v)}${ui.dist === "vol" ? " kg" : ""}</span>`, k, "bar")).join("") || `<p class="mut">Sin series en los últimos 30 días.</p>`}</section>
  <h2>Por ejercicio</h2>${used.length ? `<select id="stat">${used.map(x => `<option value="${esc(x)}" ${x === ui.stat ? "selected" : ""}>${esc(exo(x).name)}</option>`).join("")}</select>${statsFor(ui.stat)}` : `<p class="mut">Guarda un entrenamiento para ver gráficas.</p>`}`;
}

// ---------- Render y modales ----------
function render() {
  $("app").innerHTML = corrupt
    ? `<h1>Datos ilegibles</h1><p>No se ha sobrescrito nada. Descarga la copia en bruto y después importa un respaldo.</p>${btn("raw", "Descargar copia en bruto", "", "wide")}${btn("settings", "Ajustes", "", "primary wide")}`
    : { workout: workoutView, history: historyView, exercises: exercisesView, progress: progressView }[ui.tab]();
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on", b.dataset.v === ui.tab));
  totals();
}
function totals() {
  if (!db.active || !$("vol")) return;
  $("vol").textContent = fmt(volume(db.active)) + " kg";
  $("cnt").textContent = setCount(db.active);
  const best = Math.max(0, ...db.active.items.filter(has1rm).flatMap(i => working(i).map(orm)));
  $("orm").textContent = best ? fmt(best) + " kg" : "—";
}
function sheet(html, tall) {
  const d = $("sheet"), keep = d.open ? d.querySelector(".body")?.scrollTop : 0;
  d.classList.toggle("tall", !!tall); d.style.transform = "";
  const m = html.match(/^\s*<h2>([\s\S]*?)<\/h2>/), title = m ? m[1] : "", rest = m ? html.slice(m[0].length) : html;
  d.innerHTML = `<div class="handle"></div><div class="shead"><h2>${title}</h2>${ibtn("close", "x", "Cerrar")}</div><div class="body">${rest}</div>`;
  if (!d.open) d.showModal();
  d.querySelector(".body").scrollTop = keep || 0;
}
const close = () => { if ($("sheet").open) $("sheet").close(); };
function filterPicker() {
  const q = plain($("search")?.value || ""), group = GROUPS[ui.group];
  let shown = 0;
  document.querySelectorAll("#sheet .list [data-a=choose]").forEach(b => {
    b.parentElement.hidden = (!!group && !group.includes(b.dataset.m)) || !plain(b.dataset.k).includes(q)
      || (!!ui.equip && b.dataset.e !== ui.equip) || (!!ui.kind && b.dataset.t !== ui.kind);
    if (!b.parentElement.hidden) shown++;
  });
  document.querySelectorAll("#sheet .lhead").forEach(head => {
    let row = head.nextElementSibling, any = false;
    while (row?.classList.contains("pickrow")) { any ||= !row.hidden; row = row.nextElementSibling; }
    head.hidden = !any;
  });
  if ($("none")) $("none").hidden = shown > 0;
}

function exerciseForm() {
  const f = ui.form;
  sheet(`<h2>${f.isNew ? "Nuevo" : "Editar"} ejercicio</h2>
  <label>Nombre</label><input data-x="name" value="${esc(f.name)}">
  <label>Grupo principal</label><select data-x="muscle">${options(MUSCLES, f.muscle)}</select>
  <label>Músculos secundarios</label><div class="checks">${MUSCLES.map(m => btn("sec", m, m, f.secondary.includes(m) ? "on" : "")).join("")}</div>
  <label>Equipo</label><select data-x="equipment">${options(EQUIP, f.equipment)}</select>
  <label>Modalidad</label><select data-x="kind">${options(KINDS, f.kind)}</select>
  <label>Registro</label><select data-x="mode">${Object.entries(MODES).map(([k, v]) => `<option value="${k}" ${f.mode === k ? "selected" : ""}>${v}</option>`).join("")}</select>
  <label>Descanso (segundos)</label><input inputmode="numeric" data-x="rest" value="${num(f.rest)}">
  <label>Foto (se comprime)</label><input type="file" accept="image/*" id="ximg">
  <label>o URL https (necesita conexión)</label><input data-x="url" value="${esc(f.image.startsWith("https:") ? f.image : "")}">
  ${f.image ? `<img class="photo" src="${esc(imgSrc(f.image))}" alt="">${btn("noimg", "Quitar imagen", "", "link danger wide")}` : ""}
  ${btn("saveex", "Guardar ejercicio", "", "primary wide")}`);
}
function pickSheet(mode) {
  ui.pick = mode; ui.group = "Todos"; ui.equip = ui.kind = "";
  const recent = [...new Set(sorted().flatMap(w => w.items.map(i => i.ex)))].slice(0, 8);
  const rank = e => e.fav ? -1 : recent.includes(e.id) ? recent.indexOf(e.id) : 99;
  const filter = (id, label, list) => `<select id="${id}" aria-label="${label}"><option value="">${label}: todo</option>${options(list, "")}</select>`;
  sheet(`<h2>Elegir ejercicio</h2><div class="search">${icon("search")}<input id="search" type="search" placeholder="Buscar" aria-label="Buscar"></div>
  <div class="chips">${Object.keys(GROUPS).map(g => btn("group", g, g, g === "Todos" ? "on" : "")).join("")}</div>
  <div class="seg filters">${filter("fequip", "Equipo", EQUIP)}${filter("fkind", "Modalidad", KINDS)}</div>
  <div class="list scroll">${(() => {
    let section = "";
    return library().sort((a, b) => rank(a) - rank(b)).map(e => {
      const s = e.fav ? "Favoritos" : recent.includes(e.id) ? "Recientes" : "Todos", head = s !== section ? `<p class="lhead">${section = s}</p>` : "";
      return `${head}<div class="pickrow"><button type="button" data-a="choose" data-v="${esc(e.id)}" data-m="${esc(e.muscle)}" data-e="${esc(e.equipment)}" data-t="${esc(e.kind)}" data-k="${esc(e.name)}">${thumb(e)}<span class="grow">${esc(e.name)}<br><span class="mut">${esc(e.muscle)} · ${esc(e.equipment)}</span></span></button>${ibtn("fav", "star", "Favorito", e.id, e.fav ? "fav" : "")}</div>`;
    }).join("");
  })()}<p class="mut" id="none" hidden>No hay coincidencias.</p></div>
  <div class="foot">${btn("newex", "+ Crear ejercicio", mode, "soft")}</div>`, true);
}
function summarySheet() {
  const w = ui.summary, pr = records(w);
  if (!w.items.length) return sheet(`<h2>Sin series marcadas</h2><p>Duración: ${clock(duration(w))}. Para guardar, marca con ✓ las series que hiciste.</p>${btn("close", "Volver y marcar series", "", "primary wide")}${btn("discard", "Descartar entrenamiento", "", "link danger wide")}`);
  sheet(`<h2>Resumen</h2><label>Título</label><input data-s="name" value="${esc(w.name)}">
  <div class="stats"><span>Duración<b>${clock(duration(w))}</b></span><span>Volumen<b>${fmt(volume(w))} kg</b></span><span>Series<b>${setCount(w)}</b></span></div>
  ${pr.map(p => `<p><span class="badge">Nuevo PR</span> ${esc(p)}</p>`).join("") || `<p class="mut">Sin récords nuevos en esta sesión.</p>`}
  <label>Foto de la sesión (opcional)</label><input type="file" accept="image/*" id="wimg">
  ${w.photo ? `<img class="photo" src="${esc(w.photo)}" alt="">${btn("nophoto", "Quitar foto", "", "link danger wide")}` : ""}
  ${btn("commit", "Guardar Entrenamiento", "", "primary wide")}${btn("discard", "Descartar entrenamiento", "", "link danger wide")}`);
}
function plateSheet(kg) {
  sheet(`<h2>Calculadora de discos</h2><label>Peso total (kg)</label><input inputmode="decimal" id="pkg" value="${kg || ""}"><label>Barra (kg)</label><input inputmode="decimal" id="pbar" value="20"><div id="pout"></div>`);
  plates();
}
function plates() {
  const total = num($("pkg").value), bar = num($("pbar").value);
  let side = (total - bar) / 2; const use = [];
  PLATES.forEach(p => { const n = Math.floor((side + 1e-9) / p); if (n > 0) { use.push(`${n} × ${p.toLocaleString("es-DE")} kg`); side -= n * p; } });
  $("pout").innerHTML = total < bar ? `<p>El peso es menor que la barra.</p>`
    : `<p class="mut">En cada lado:</p><h2>${use.join("<br>") || "Solo la barra"}</h2>${side > 0.001 ? `<p class="F">No exacto: faltan ${Math.round(side * 2000) / 1000} kg en total.</p>` : ""}`;
}
function settingsSheet() {
  const used = ((localStorage.getItem(KEY) || "").length / 1e6).toFixed(2);
  const photos = ([...media.values()].reduce((a, v) => a + v.length, 0) / 1e6).toFixed(2);
  const blocked = inViewer() && !downloads;
  const r1 = n => Math.round(n * 10) / 10;
  const dockEl = $("dock"), navEl = dockEl ? dockEl.querySelector("nav") : null, restEl = $("rest");
  const dRect = dockEl ? dockEl.getBoundingClientRect() : null, nRect = navEl ? navEl.getBoundingClientRect() : null;
  const rootCS = getComputedStyle(document.documentElement);
  const geo = `App: ${APPV} · innerH: ${window.innerHeight} · vvH: ${window.visualViewport ? r1(window.visualViewport.height) : "n/d"} · bodyH: ${r1(document.body.getBoundingClientRect().height)}<br>` +
    `dock top: ${dRect ? r1(dRect.top) : "n/d"} · bottom: ${dRect ? r1(dRect.bottom) : "n/d"} · h: ${dRect ? r1(dRect.height) : "n/d"} · bottomCSS: ${dockEl ? getComputedStyle(dockEl).bottom : "n/d"} · navH: ${nRect ? r1(nRect.height) : "n/d"}<br>` +
    `--sab: ${rootCS.getPropertyValue("--sab").trim() || "vacío"} · --sat: ${rootCS.getPropertyValue("--sat").trim() || "vacío"} · rest: ${restEl ? (restEl.hidden ? "hidden" : getComputedStyle(restEl).display) : "n/d"} · ios-sa: ${document.documentElement.classList.contains("ios-sa") ? "sí" : "no"}`;
  sheet(`<h2>Ajustes</h2><p class="mut">Todo se guarda solo en este iPhone. Exporta un respaldo de vez en cuando para no perder tu historial.</p>
  <h3>Respaldo</h3>${blocked ? `<p class="warn" role="alert">En el visor de Claude la descarga de archivos no está disponible. Copia el JSON o usa la versión en GitHub Pages para descargar el respaldo y restaurar <b>forja-mis-datos.json</b>.</p>` : inViewer() ? `<p class="mut">En el visor de Claude, al exportar se pedirá tu confirmación.</p>` : ""}
  ${btn("export", "Exportar JSON", "", "primary wide")}${btn("copyjson", "Copiar JSON al portapapeles", "", "soft wide")}<div id="copyout" role="status"></div>
  <label>Importar historial de Hevy (CSV)</label><input type="file" id="hevy" accept=".csv,text/csv"><label>Restaurar respaldo (JSON)</label><input type="file" id="imp" accept=".json,application/json">
  <label for="paste">o pega aquí el JSON copiado</label><textarea id="paste" rows="3" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="{ … }"></textarea>${btn("pasteimp", "Restaurar texto pegado", "", "soft wide")}
  <h3>Imágenes y privacidad</h3><p class="mut">Las ilustraciones son de RepDB y de Everkinetic, adaptadas a los colores de la app. Exercise data by RepDB (repdb.co). Everkinetic, licencia CC BY-SA 4.0. Tus fotos se guardan en este dispositivo. Si añades una imagen por URL, ese servidor externo recibe tu dirección IP cada vez que se carga.</p>
  <h3>Versión</h3><p class="mut">Vista: ${window.innerHeight} · Pantalla: ${window.screen.height} · Instalada: ${navigator.standalone ? "sí" : "no"} · Modo: ${window.matchMedia("(display-mode: standalone)").matches ? "app" : "navegador"}</p>
  <p class="mut" style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;line-height:1.6">${geo}</p>
  ${btn("upd", "Actualizar a la última versión", "", "soft wide")}
  ${btn("wipe", "Borrar todos los datos", "", "link danger wide")}`);
}
async function copyBackup() {
  const text = JSON.stringify(inlined(db)), out = () => $("copyout");
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch { /* sin permiso: copia manual */ }
  if (!out()) return;
  if (ok) { out().innerHTML = `<p class="good">Copiado (${fmt(text.length / 1000)} mil caracteres). Pégalo en Notas o Archivos para conservarlo.</p>`; return; }
  out().innerHTML = `<p class="warn">No se pudo copiar automáticamente. Mantén pulsado el texto, «Seleccionar todo» y «Copiar».</p><textarea id="copytext" rows="4" readonly></textarea>`;
  $("copytext").value = text; $("copytext").focus(); $("copytext").select();
}
// Misma lógica para archivo y texto pegado
async function restoreBackup(text) {
  let d = JSON.parse(text);
  const old = !!d.meta && Array.isArray(d.workouts);
  if (old) d = fromOld(d);
  if (!valid(d)) throw 0;
  if (!old && !(await ask("Esto reemplaza todos los datos actuales. ¿Continuar?"))) return;
  const backup = db, was = corrupt; db = normalize(d); await offload(db); corrupt = false;
  if (!save(true)) { db = backup; corrupt = was; return notify("El respaldo no cabe en este dispositivo."); }
  Object.assign(ui, { exercise: null, workout: null, editing: null }); close(); render(); tick(); notify("Datos importados.");
}

// ---------- Utilidades ----------
function newItem(ex, cfg = {}) {
  const e = exo(ex), mode = cfg.mode || e.mode || "wr", p = previous(ex, mode), count = num(cfg.sets) || 3;
  return { ex, mode, kg: num(cfg.kg), target: cfg.target || "", note: cfg.note ?? e.note, rest: cfg.rest ?? e.rest, link: !!cfg.link,
    sets: Array.from({ length: count }, (_, j) => ({ kg: 0, reps: 0, sec: 0, rpe: 0, type: p[j]?.type || "N", done: false })) };
}
function progress(routine, plusKg, plusSets) {
  routine.items.forEach(x => {
    if (plusSets) x.sets = Math.min(12, num(x.sets) + plusSets);
    const mode = exo(x.ex).mode;
    if (plusKg && mode !== "r") {
      const base = num(x.kg) || Math.max(0, ...previous(x.ex, mode).filter(s => s.type !== "W").map(s => s.kg));
      if (base) x.kg = base + plusKg;
    }
  });
}
async function compress(file, max, q) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", q);
  } finally { URL.revokeObjectURL(url); }
}
let audio = null;
function beep() {
  try { const o = audio.createOscillator(); o.connect(audio.destination); o.frequency.value = 880; o.start(); o.stop(audio.currentTime + .35); } catch { /* sin audio */ }
  navigator.vibrate?.([200, 100, 200]);
}
// Keep-alive WebAudio mientras dura la sesión: un oscilador continuo inaudible sobre el mismo contexto de beep() mantiene la página «sonando» para que iOS no la congele con la pantalla bloqueada y el pitido de fin de descanso suene a su hora. Es WebAudio y no un elemento <audio> (el de la v24 tomaba la sesión de audio de iOS y pausaba Spotify; WebAudio se mezcla como efecto y no la toma).
let keepAliveOsc = null;
function keepAliveStart() {
  if (!db?.active) return;
  try {
    unlockAudio();
    if (!audio || keepAliveOsc) return;
    const o = audio.createOscillator(); o.type = "sine"; o.frequency.value = 55;
    const g = audio.createGain(); g.gain.value = 0.001;
    o.connect(g); g.connect(audio.destination); o.start();
    keepAliveOsc = { o, g };
  } catch { /* sin audio */ }
}
function keepAliveStop() {
  try { if (keepAliveOsc) { keepAliveOsc.o.stop(); keepAliveOsc.o.disconnect(); keepAliveOsc.g.disconnect(); keepAliveOsc = null; } } catch { keepAliveOsc = null; }
}
// Pantalla despierta durante la sesión (Screen Wake Lock API): si la pantalla se bloquea, iOS congela la página y el pitido de fin de descanso no suena a su hora. Solo con sesión activa (mirar el historial no la mantiene encendida); se libera al guardar o descartar. El sistema también lo suelta solo al ocultar el documento: el evento release anula la referencia y se re-pide al volver a primer plano.
let wakeLock = null, wakeLockPending = false;
async function wakeLockStart() {
  if (!db?.active || wakeLock || wakeLockPending || !navigator.wakeLock) return;
  wakeLockPending = true;
  try {
    const wl = await navigator.wakeLock.request("screen");
    wl.addEventListener("release", () => { if (wakeLock === wl) wakeLock = null; });
    if (db?.active) wakeLock = wl; else try { await wl.release(); } catch { /* la sesión terminó mientras se pedía */ }
  } catch { /* API ausente o documento no visible: nada */ }
  wakeLockPending = false;
}
function wakeLockStop() {
  try { wakeLock?.release(); } catch { /* nada */ }
  wakeLock = null;
}
// En el visor de Claude la descarga pasa por su capacidad "downloads"; fuera, por compartir o enlace.
const inViewer = () => !!window.claude?.use || /(^|\.)(claude\.ai|claudeusercontent\.com)$/.test(location.hostname);
let downloads = null;
window.claude?.use?.("downloads").then(d => { downloads = d; }).catch(() => {});
async function exportFile(name, text) {
  if (inViewer()) {
    if (!downloads) return notify("Aquí no se pueden descargar archivos. Usa «Copiar JSON al portapapeles» o la versión en GitHub Pages.");
    try { await downloads.save({ filename: name, data: text }); } catch { notify("No se guardó el archivo (cancelado o bloqueado). Puedes usar «Copiar JSON al portapapeles»."); }
    return;
  }
  const file = new File([text], name, { type: "application/json" });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch { /* cancelado */ } return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
// Copia JSON de la primera versión de Forja: se fusiona, no reemplaza
function fromOld(d) {
  const out = copyOf(db);
  const need = n => { if (!out.exercises.some(e => e.id === n)) out.exercises.push({ id: n, name: n, muscle: "Otros" }); return n; };
  d.workouts.forEach(w => { if (!out.workouts.some(x => x.id === w.id)) out.workouts.push({ id: w.id, name: w.title, start: w.start, end: w.end, items: w.ex.map(e => ({ ex: need(e.name), sets: e.sets })) }); });
  (d.routines || []).forEach(r => { if (!out.routines.some(x => x.id === r.id)) out.routines.push({ id: r.id, name: r.name, items: r.ex.map(e => ({ ex: need(e.name), sets: e.sets })) }); });
  return out;
}

// ---------- Importar CSV de Hevy ----------
// Solo se emparejan ejercicios equivalentes; el resto se crea con su nombre de Hevy
const HEVY = Object.fromEntries(`Press de Pecho (Máquina)=Press de pecho en máquina
Press de Hombros (Mancuerna)=Press de hombro con mancuernas
Elevación Lateral (Mancuerna)=Elevaciones laterales
Aperturas (Máquina)=Pec deck
Press Francés (Barra)=Press francés
Dominada=Dominadas
Press de Banca Inclinado (Mancuerna)=Press inclinado con mancuernas
Curl Martillo (Mancuerna)=Curl martillo
Jalón al Pecho (Cable)=Jalón al pecho
Press de Banca Inclinado (Barra)=Press inclinado con barra
Fondo de Tríceps=Fondos
Curl de Bíceps Inclinado (Mancuerna)=Curl inclinado con mancuernas
Extensión de Pierna=Extensión de cuádriceps
Sentadilla Hack (Máquina)=Hack squat
Sentadilla Búlgara (Mancuerna)=Sentadilla búlgara
Curl de Piernas Acostado (Máquina)=Curl femoral
Press de Banca (Mancuerna)=Press de banca con mancuernas
Press de Hombros Sentado (Máquina)=Press de hombro en máquina
Press Pallof con cable=Pallof press
Curl de Bíceps (Cable)=Curl en polea
Curl de Bíceps (Mancuerna)=Curl con mancuernas
Encogimiento de Hombros (Mancuerna)=Encogimientos con mancuernas
Jalón al Pecho con Agarre Invertido (Cable)=Jalón agarre supino
Press de Banca Inclinado (Máquina Smith)=Press inclinado en Smith
Tirón a la Cara=Face pull
Press de Pecho Inclinado (Máquina)=Press inclinado en máquina
Salto al Cajón=Box jump
Abdominal Corto con Cable=Crunch en polea
Press de Banca en Declive (Máquina)=Press declinado en máquina
Press de Piernas Sentado=Prensa
Cables Cruzados Bajos=Cruce de poleas de abajo arriba
Extensión de tríceps por encima de la cabeza (cable)=Extensión de tríceps sobre la cabeza
Vuelos Posteriores (Mancuerna)=Pájaros
Levantamiento de Piernas Tumbado=Elevación de piernas`.split("\n").map(l => l.split("=")));
function parseCSV(text) {
  const rows = [[]]; let cell = "", quoted = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === ",") { rows.at(-1).push(cell); cell = ""; }
    else if (c === "\n") { rows.at(-1).push(cell); cell = ""; rows.push([]); }
    else if (c !== "\r") cell += c;
  }
  rows.at(-1).push(cell);
  const [head, ...body] = rows;
  return body.filter(r => r.length === head.length).map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
const MONTHS = { ene: 0, jan: 0, feb: 1, mar: 2, abr: 3, apr: 3, may: 4, jun: 5, jul: 6, ago: 7, aug: 7, sep: 8, oct: 9, nov: 10, dic: 11, dec: 11 };
function hevyDate(t) {
  const m = String(t).match(/^(\d{1,2}) (\p{L}{3})\p{L}*\.? (\d{4}), (\d{1,2}):(\d{2})/u);
  const month = m && MONTHS[m[2].toLowerCase()];
  return month === undefined || month === null ? 0 : new Date(+m[3], month, +m[1], +m[4], +m[5]).getTime();
}
function guessExercise(name, mode) {
  const n = plain(name);
  const muscle = [[/muneca/, "Brazos"], [/aduccion|abduccion/, "Piernas"], [/cuello/, "Full body"], [/pallof|abdominal|rodillas al pecho|plancha|crunch/, "Core"], [/triceps|frances|fondo/, "Tríceps"],
    [/pierna|gemelo|sentadilla|cuadriceps|femoral|zancada|prensa/, "Piernas"], [/gluteo|cadera/, "Glúteos"], [/curl/, "Bíceps"], [/remo|jalon|dominada|espalda|tiron|dorsal/, "Espalda"],
    [/vuelos|lateral|hombro|militar|encogimiento/, "Hombros"], [/banca|pecho|apertura|cruzad|flexion/, "Pecho"]].find(([re]) => re.test(n))?.[1] || "Full body";
  const equipment = [[/smith/, "Smith"], [/maquina|iso-lateral/, "Máquina"], [/cable|polea|cuerda/, "Polea"], [/mancuerna/, "Mancuernas"], [/paralelas/, "Peso corporal"], [/barra/, "Barra"], [/disco/, "Accesorio"]]
    .find(([re]) => re.test(n))?.[1] || (mode === "r" ? "Peso corporal" : "Máquina");
  return { id: name, name, muscle, equipment, kind: "Fuerza", mode, secondary: [], image: "", rest: 90, note: "" };
}
const modeFor = rows => rows.some(r => r.kg > 0) ? "wr" : rows.some(r => r.sec > 0) ? "wt" : "r";
function hevyPlan(text) {
  const rows = parseCSV(text);
  if (!rows.length || !["title", "start_time", "exercise_title"].every(k => k in rows[0])) throw 0;
  const types = { warmup: "W", dropset: "D", failure: "F" };
  rows.forEach(r => { r.kg = r.weight_lbs ? Math.round(num(r.weight_lbs) * 45.359237) / 100 : num(r.weight_kg); r.sec = num(r.duration_seconds); r.t = hevyDate(r.start_time); });
  if (rows.some(r => !r.t)) throw 0; // fecha en un formato desconocido: no se importa a medias
  const added = [], ids = new Map();
  for (const name of new Set(rows.map(r => r.exercise_title))) {
    const target = plain(HEVY[name] || name);
    const found = db.exercises.find(e => plain(e.id) === target || plain(e.name) === target);
    if (found) ids.set(name, found.id);
    else { added.push(guessExercise(name, modeFor(rows.filter(r => r.exercise_title === name)))); ids.set(name, name); }
  }
  const sessions = new Map();
  rows.forEach(r => { const k = r.t + "|" + r.title; if (!sessions.has(k)) sessions.set(k, []); sessions.get(k).push(r); });
  const workouts = []; let repeated = 0;
  for (const list of sessions.values()) {
    const first = list[0], id = "hevy-" + first.t.toString(36);
    if (db.workouts.some(w => w.id === id || (Math.abs(w.start - first.t) < 60000 && w.name === first.title))) { repeated++; continue; }
    const blocks = [];
    list.forEach(r => { const b = blocks.at(-1); if (b && b.name === r.exercise_title && +r.set_index !== 0) b.rows.push(r); else blocks.push({ name: r.exercise_title, superset: r.superset_id, rows: [r] }); });
    const items = blocks.map((b, i) => {
      const ex = ids.get(b.name), rest = (added.find(e => e.id === ex) || exo(ex)).rest;
      return { ex, mode: modeFor(b.rows), kg: 0, target: "", note: b.rows[0].exercise_notes || "", rest, link: !!(i && b.superset && b.superset === blocks[i - 1].superset),
        sets: b.rows.map(r => ({ kg: r.kg, reps: num(r.reps), sec: r.sec, rpe: num(r.rpe), type: types[r.set_type] || "N", done: true })) };
    });
    workouts.push({ id, name: first.title, start: first.t, end: hevyDate(first.end_time) || first.t, pausedMs: 0, photo: "", items });
  }
  return { added, workouts, repeated, matched: ids.size - added.length, sets: workouts.reduce((n, w) => n + w.items.reduce((m, i) => m + i.sets.length, 0), 0) };
}
// Rutinas: la última sesión de cada nombre, solo si aún no existe una rutina así
function hevyRoutines() {
  const out = [];
  sorted().filter(w => String(w.id).startsWith("hevy-")).forEach(w => {
    if ([...db.routines, ...out].some(r => r.name === w.name)) return;
    out.push({ id: uid(), name: w.name, items: w.items.map(i => {
      const reps = i.sets.filter(s => s.type !== "W").map(s => s.reps).filter(Boolean), lo = Math.min(...reps), hi = Math.max(...reps);
      return { ex: i.ex, sets: Math.min(12, i.sets.length), kg: 0, target: reps.length ? (lo === hi ? String(lo) : `${lo}-${hi}`) : "", note: i.note, rest: i.rest, link: i.link };
    }) });
  });
  return out;
}
function hevySheet() {
  const p = ui.hevy;
  sheet(`<h2>Importar de Hevy</h2><div class="prs"><div><span>Entrenamientos nuevos</span><b>${p.workouts.length}</b></div><div><span>Series</span><b>${p.sets}</b></div><div><span>Ejercicios emparejados</span><b>${p.matched}</b></div><div><span>Ejercicios a crear</span><b>${p.added.length}</b></div></div>
  ${p.repeated ? `<p class="mut">${p.repeated} ya estaban importados y se omiten.</p>` : ""}
  <p class="mut">Se suma a tus datos actuales; no se borra nada.</p><div class="foot">${btn("hevyin", "Importar y crear rutinas", "r", "solid")}${btn("hevyin", "Solo historial", "h", "soft")}</div>
  ${p.added.length ? `<label>Se crearán</label><p class="mut">${p.added.map(e => esc(e.name)).join(" · ")}</p>` : ""}
  `);
}

// ---------- Acciones ----------
async function act(a, v) {
  const [i, j] = String(v).split(".").map(Number);
  const items = db.active?.items;
  const top = () => $("app").scrollTo(0, 0);
  switch (a) {
    case "tab": Object.assign(ui, { tab: v, exercise: null, workout: null }); top(); break;
    case "close": close(); ui.form = ui.summary = null; tick(); return;
    case "start": {
      const r = db.routines.find(x => x.id === v);
      db.active = { id: uid(), name: r ? r.name : "Sesión libre", start: Date.now(), pausedMs: 0, items: r ? r.items.map(x => newItem(x.ex, x)) : [] };
      ui.prs.clear();
      keepAliveStart(); wakeLockStart();
      top(); break;
    }
    case "type": { const s = items[i].sets[j], t = ["N","W","D","F"]; s.type = t[(t.indexOf(s.type) + 1) % 4]; break; }
    case "copy": { const p = previous(items[i].ex, modeOf(items[i]))[j]; if (p) Object.assign(items[i].sets[j], { kg: p.kg, reps: p.reps, sec: p.sec || 0 }); break; }
    case "done": {
      const it = items[i], s = it.sets[j], mode = modeOf(it);
      if (db.active.hold?.k === v) stopHold();
      let prs = null;
      if (!s.done) {
        const g = ghost(it, j); if (mode !== "r") s.kg ||= g.kg; if (mode === "wt") s.sec ||= g.sec; else s.reps ||= g.reps;
        if (!(mode === "wt" ? s.sec : s.reps)) return notify(mode === "wt" ? "Introduce los segundos." : "Introduce las repeticiones.");
        const sg = groups(items)[i];
        if (!sg || sg.last) db.restEnd = Date.now() + (it.rest ?? exo(it.ex).rest) * 1000; // en superserie se descansa al cerrar la ronda
        unlockAudio(); keepAliveStart(); wakeLockStart();
        prs = livePR(it, s);
      }
      s.done = !s.done; ui.flash = s.done ? v : "";
      if (!s.done) ui.prs.delete(v);
      else if (prs?.length) { ui.prs.add(v); celebratePR(it, prs); }
      break;
    }
    case "hold":
      if (db.active.hold?.k === v) stopHold();
      else { stopHold(); items[i].sets[j].sec = 0; db.active.hold = { k: v, at: Date.now() }; db.restEnd = 0; unlockAudio(); }
      break;
    case "mode": { const it = items[i], keys = Object.keys(MODES);
      if (it.sets.some(s => s.done) && !(await ask("Hay series completadas. Al cambiar el registro se desmarcan."))) return;
      stopHold(); it.mode = keys[(keys.indexOf(modeOf(it)) + 1) % 3]; it.sets.forEach(s => { s.done = false; }); [...ui.prs].forEach(k => { if (k.startsWith(i + ".")) ui.prs.delete(k); }); break; }
    case "smenu": return sheet(`<h2>Sesión</h2>${btn("pause", db.active.pausedAt ? "Reanudar cronómetro" : "Pausar cronómetro", "", "wide")}${btn("rpetoggle", db.showRpe ? "Ocultar RPE" : "Mostrar RPE", "", "wide")}${btn("discard", "Descartar entrenamiento", "", "wide danger")}`);
    case "pause": { const w = db.active; if (w.pausedAt) { w.pausedMs = (w.pausedMs || 0) + Date.now() - w.pausedAt; delete w.pausedAt; } else w.pausedAt = Date.now(); close(); break; }
    case "rpetoggle": db.showRpe = !db.showRpe; close(); break;
    case "link": stopHold(); items[i].link = !items[i].link; close(); break;
    case "fav": {
      const e = db.exercises.find(x => x.id === v); if (!e) return; e.fav = !e.fav; save();
      if ($("sheet").open) return $("sheet").querySelectorAll(`[data-a=fav]`).forEach(b => { if (b.dataset.v === v) b.classList.toggle("fav", e.fav); });
      break;
    }
    case "addset": items[i].sets.push({ kg: 0, reps: 0, sec: 0, rpe: 0, type: "N", done: false }); break;
    case "delset": if (!items[i].sets.length || (items[i].sets.at(-1).done && !(await ask("La última serie está completada. ¿Eliminarla?")))) return; stopHold(); items[i].sets.pop(); break;
    case "menu": return sheet(`<h2>${esc(exo(items[i].ex).name)}</h2>${btn("pick", "Cambiar ejercicio", "swap" + i, "wide")}${btn("restform", "Editar descanso", i, "wide")}${btn("noteform", "Añadir nota", i, "wide")}${btn("plates", "Calculadora de discos", i, "wide")}${btn("up", "Subir ejercicio", i, "wide")}${i ? btn("link", items[i].link ? "Separar de la superserie" : "Superserie con el anterior", i, "wide") : ""}${btn("delex", "Eliminar ejercicio", i, "wide danger")}`);
    case "restform": return sheet(`<h2>Descanso (segundos)</h2><input inputmode="numeric" id="restval" value="${items[i].rest ?? exo(items[i].ex).rest}">${btn("restsave", "Guardar", i, "primary wide")}`);
    case "restsave": items[i].rest = Math.min(900, Math.round(num($("restval").value))); close(); break;
    case "noteform": return sheet(`<h2>Nota</h2><textarea id="noteval" rows="3">${esc(items[i].note ?? exo(items[i].ex).note)}</textarea>${btn("notesave", "Guardar", i, "primary wide")}`);
    case "notesave": { items[i].note = $("noteval").value; const e = db.exercises.find(x => x.id === items[i].ex); if (e) e.note = items[i].note; close(); break; }
    case "up": stopHold(); if (i > 0) swapUp(items, i); close(); break;
    case "delex": if (!(await ask("¿Eliminar este ejercicio de la sesión?"))) return; stopHold(); dropItem(items, i); close(); break;
    case "plates": { const k = items[i].sets.findIndex(x => !x.done), j2 = k < 0 ? items[i].sets.length - 1 : k; return plateSheet(j2 < 0 ? 0 : items[i].sets[j2].kg || ghost(items[i], j2).kg); }
    case "finish": {
      stopHold();
      const done = db.active.items.map(x => ({ ...x, sets: x.sets.filter(s => s.done) })).filter(x => x.sets.length);
      const now = Date.now(), { pausedAt, ...live } = db.active; // la pausa en curso no cuenta como duración
      ui.summary = { ...live, items: done, end: now, pausedMs: (live.pausedMs || 0) + (pausedAt ? now - pausedAt : 0), photo: "" }; save(); tick(); return summarySheet();
    }
    case "nophoto": ui.summary.photo = ""; return summarySheet();
    case "commit": {
      const w = ui.summary, before = db.active;
      if (w.photo) w.photo = await storeImage(w.photo);
      if (db.workouts.some(x => x.id === w.id)) return;
      delete w.hold; db.workouts.push(w); db.active = null;
      if (!save(true)) {
        const hadPhoto = w.photo; w.photo = "";
        if (!hadPhoto || !save(true)) { db.workouts.pop(); db.active = before; w.photo = hadPhoto; return notify("Almacenamiento lleno. Exporta un respaldo y libera fotos antes de guardar."); }
        notify("Entrenamiento guardado sin la foto: no quedaba espacio.");
      }
      keepAliveStop(); wakeLockStop(); db.restEnd = 0; ui.summary = null; ui.prs.clear(); close(); Object.assign(ui, { tab: "history", workout: null }); top(); break;
    }
    case "discard": if (!(await ask("¿Descartar este entrenamiento?"))) return; db.active = null; keepAliveStop(); wakeLockStop(); db.restEnd = 0; ui.summary = null; ui.prs.clear(); close(); break;
    case "adj": db.restEnd = Math.max(Date.now(), db.restEnd + Number(v) * 1000); break;
    case "skip": db.restEnd = 0; break;
    case "pick": return pickSheet(v);
    case "group":
      ui.group = v; document.querySelectorAll("#sheet .chips button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
      return filterPicker();
    case "delat": {
      const sets = items[i].sets;
      if (sets[j].done && !(await ask("La serie está completada. ¿Eliminarla?"))) return render();
      stopHold(); sets.splice(j, 1); break;
    }
    case "choose": {
      const m = ui.pick;
      if (m === "active") items.push(newItem(v));
      else if (m === "routine") ui.editing.items.push({ ex: v, sets: 3, kg: 0, target: "", note: exo(v).note, rest: exo(v).rest });
      else { const k = Number(m.slice(4)); if (items[k].sets.some(s => s.done) && !(await ask("Se perderán las series marcadas. ¿Cambiar?"))) return; stopHold(); items[k] = newItem(v, { sets: items[k].sets.length, link: items[k].link }); }
      close(); break;
    }
    case "rnew": ui.editing = { id: uid(), name: "", items: [] }; top(); break;
    case "rmenu": return sheet(`<h2>${esc(db.routines.find(r => r.id === v).name)}</h2>${btn("redit", "Editar", v, "wide")}${btn("rprog", "Progresar objetivos", v, "wide")}${btn("rdup", "Duplicar", v, "wide")}${btn("rrm", "Eliminar", v, "wide danger")}`);
    case "rprog": return sheet(`<h2>Sobrecarga progresiva</h2><p class="mut">Aplica a la rutina o crea una copia. El peso parte del objetivo o de tu última sesión.</p>${[["2.5.0", "+2,5 kg"], ["0.1", "+1 serie"]].map(([k, l]) => `<label>${l}</label><div class="seg">${btn("papply", "Aplicar", `${l === "+1 serie" ? "s" : "k"}|${v}`)}${btn("pdup", "Duplicar", `${l === "+1 serie" ? "s" : "k"}|${v}`)}</div>`).join("")}`);
    case "papply": case "pdup": {
      const [what, id] = v.split("|"), src = db.routines.find(r => r.id === id);
      const r = a === "pdup" ? { ...copyOf(src), id: uid(), name: src.name + (what === "k" ? " +2,5 kg" : " +1 serie") } : src;
      const before = JSON.stringify(r.items);
      progress(r, what === "k" ? 2.5 : 0, what === "s" ? 1 : 0);
      if (JSON.stringify(r.items) === before) return notify("No hay peso de referencia: indica los kg en la rutina o registra una sesión.");
      if (a === "pdup") db.routines.push(r);
      close(); break;
    }
    case "rlink": ui.editing.items[i].link = !ui.editing.items[i].link; break;
    case "redit": ui.editing = copyOf(db.routines.find(r => r.id === v)); ui.editing.items.forEach(x => { x.rest ??= exo(x.ex).rest; x.note ??= exo(x.ex).note; x.target ||= ""; }); close(); top(); break;
    case "rdup": { const r = copyOf(db.routines.find(x => x.id === v)); db.routines.push({ ...r, id: uid(), name: r.name + " (copia)" }); close(); break; }
    case "rrm": if (!(await ask("¿Eliminar la rutina?"))) return; db.routines = db.routines.filter(r => r.id !== v); close(); break;
    case "rup": if (i > 0) swapUp(ui.editing.items, i); break;
    case "rdel": dropItem(ui.editing.items, i); break;
    case "rcancel": ui.editing = null; break;
    case "rsave": {
      const r = ui.editing;
      if (!r.name.trim() || !r.items.length) return notify("Pon un nombre y al menos un ejercicio.");
      r.items.forEach(x => { x.sets = Math.min(12, Math.max(1, Math.round(num(x.sets)) || 3)); x.rest = Math.min(900, Math.round(num(x.rest))); x.kg = num(x.kg); });
      const k = db.routines.findIndex(x => x.id === r.id);
      if (k < 0) db.routines.push(r); else db.routines[k] = r;
      ui.editing = null; top(); break;
    }
    case "wopen": ui.workout = v; top(); break;
    case "share": return shareCard(v);
    case "doshare": { // sin awaits antes: navigator.share va directo en el gesto del botón, con el File ya creado
      const f = pendingShare?.file;
      if (!f || !navigator.share) { shareSheet(true); return; }
      try { await navigator.share({ files: [f] }); }
      catch (e) { if (e?.name !== "AbortError") shareSheet(true); }
      return;
    }
    case "dlshare": {
      if (!pendingShare) return;
      const a = document.createElement("a");
      a.href = pendingShare.url; a.download = pendingShare.file.name;
      document.body.appendChild(a); a.click(); a.remove();
      return;
    }
    case "hback": ui.workout = null; break;
    case "wrm": if (!(await ask("¿Eliminar este entrenamiento del historial?"))) return; db.workouts = db.workouts.filter(w => w.id !== v); ui.workout = null; break;
    case "month": ui.month = new Date(ui.month.getFullYear(), ui.month.getMonth() + Number(v), 1); break;
    case "dist": ui.dist = v; break;
    case "range": ui.range = Number(v); render(); return;
    case "gomuscle": Object.assign(ui, { tab: "exercises", muscle: v, exercise: null }); top(); break;
    case "muscle": ui.muscle = v; break;
    case "guide": return guideSheet(v);
    case "open": Object.assign(ui, { tab: "exercises", exercise: v }); close(); top(); break;
    case "back": ui.exercise = null; break;
    case "newex": ui.form = { isNew: true, from: v, id: uid(), name: "", muscle: "Pecho", secondary: [], equipment: "Barra", kind: "Fuerza", mode: "wr", rest: 90, image: "", note: "" }; return exerciseForm();
    case "editex": ui.form = { ...copyOf(exo(v)), from: "lib" }; return exerciseForm();
    case "sec": { const s = ui.form.secondary, k = s.indexOf(v); if (k < 0) s.push(v); else s.splice(k, 1); return exerciseForm(); }
    case "noimg": ui.form.image = ""; return exerciseForm();
    case "saveex": {
      const { isNew, from, ...e } = ui.form;
      e.name = e.name.trim(); e.rest = Math.min(900, Math.round(num(e.rest)));
      if (!e.name) return notify("El ejercicio necesita un nombre.");
      if (e.image) e.image = await storeImage(e.image);
      if (library().some(x => x.id !== e.id && x.name.toLowerCase() === e.name.toLowerCase())) return notify("Ya existe un ejercicio con ese nombre.");
      const k = db.exercises.findIndex(x => x.id === e.id), old = db.exercises[k];
      if (k < 0) db.exercises.push(e); else db.exercises[k] = e;
      if (!save(true)) { if (k < 0) db.exercises.pop(); else db.exercises[k] = old; return notify("No hay espacio para esta imagen. Quítala o libera fotos."); }
      ui.form = null; close();
      if (from !== "lib") { ui.pick = from; return act("choose", e.id); }
      break;
    }
    case "rmex": {
      if (!(await ask("¿Eliminar el ejercicio de la biblioteca? El historial se conserva."))) return;
      const e = db.exercises.find(x => x.id === v); e.hidden = true; e.image = ""; ui.exercise = null; break;
    }
    case "settings": return settingsSheet();
    case "upd": {
      try {
        if ("serviceWorker" in navigator) { const regs = await navigator.serviceWorker.getRegistrations(); await Promise.all(regs.map(r => r.unregister())); }
        if ("caches" in window) { const keys = await caches.keys(); await Promise.all(keys.map(k => caches.delete(k))); }
      } catch { /* si algo falla, recargar igualmente */ }
      location.reload();
      return;
    }
    case "hevyin": {
      const p = ui.hevy; if (!p || corrupt) return; ui.hevy = null;
      const before = JSON.stringify(db);
      const used = new Set(p.workouts.flatMap(w => w.items.map(i => i.ex)));
      db.exercises.push(...p.added.filter(e => used.has(e.id) && !db.exercises.some(x => x.id === e.id)));
      db.workouts.push(...p.workouts);
      let routines = 0;
      if (v === "r") { const list = hevyRoutines(); routines = list.length; db.routines.push(...list); }
      if (!save(true)) { db = JSON.parse(before); close(); return notify("No hay espacio para importar. No se ha cambiado nada."); }
      close(); Object.assign(ui, { tab: "history", workout: null, exercise: null }); top(); render();
      return notify(`Importados ${p.workouts.length} entrenamientos${routines ? ` y ${routines} rutinas` : ""}.`);
    }
    case "copyjson": return copyBackup();
    case "pasteimp": {
      const text = $("paste").value.trim(); if (!text) return notify("Pega primero el contenido del respaldo.");
      try { await restoreBackup(text); } catch { notify("Texto no válido. No se ha cambiado nada."); }
      return;
    }
    case "export": exportFile(`bulldeck-fit-${new Date().toLocaleDateString("sv-SE")}.json`, JSON.stringify(inlined(db))); return;
    case "raw": exportFile("bulldeck-fit-bruto.json", localStorage.getItem(KEY) || ""); return;
    case "wipe":
      if (!(await ask("¿Borrar TODOS los datos?")) || !(await ask("Última confirmación: no se puede deshacer."))) return;
      localStorage.removeItem(KEY); if (idb) await mediaTx("readwrite", st => st.clear()); media.clear(); db = seed(); corrupt = false; Object.assign(ui, { tab: "workout", exercise: null, workout: null, editing: null }); close(); break;
  }
  save(); render(); ui.flash = ""; tick();
}

document.addEventListener("click", ev => { const b = ev.target.closest("[data-a]"); if (b) act(b.dataset.a, b.dataset.v); });
$("sheet").addEventListener("cancel", () => { ui.form = ui.summary = null; });
document.addEventListener("input", ev => {
  const t = ev.target, d = t.dataset;
  if (t.id === "rname") ui.editing.name = t.value;
  else if (t.id === "wname") { db.active.name = t.value; save(); }
  else if (t.id === "pkg" || t.id === "pbar") plates();
  else if (t.id === "search") filterPicker();
  else if (d.r) ui.editing.items[d.i][d.r] = t.value;
  else if (d.x === "url") { if (t.value.startsWith("https://")) ui.form.image = t.value.trim(); else if (ui.form.image.startsWith("https:")) ui.form.image = ""; }
  else if (d.x) ui.form[d.x] = t.value;
  else if (d.s) ui.summary[d.s] = t.value;
  else if (d.note) {
    const it = db.active.items[d.note], e = db.exercises.find(x => x.id === it.ex);
    it.note = t.value; if (e) e.note = t.value; save();
  }
  else if (d.f) { db.active.items[d.i].sets[d.j][d.f] = num(t.value); save(); totals(); }
});
document.addEventListener("change", async ev => {
  const t = ev.target, file = t.files?.[0];
  if (t.id === "stat") { ui.stat = t.value; render(); return; }
  if (t.id === "fequip") { ui.equip = t.value; return filterPicker(); }
  if (t.id === "fkind") { ui.kind = t.value; return filterPicker(); }
  if (t.dataset.rpe) { const [i, j] = t.dataset.rpe.split(".").map(Number); db.active.items[i].sets[j].rpe = num(t.value); save(); return; }
  if (!file) return;
  if (t.id === "hevy") {
    try { ui.hevy = hevyPlan(await file.text()); hevySheet(); } catch { notify("No reconozco este CSV de Hevy. No se ha cambiado nada."); }
    return;
  }
  try {
    if (t.id === "ximg") { const form = ui.form, img = await compress(file, 360, .7); if (ui.form !== form || !form) return; form.image = img; exerciseForm(); }
    else if (t.id === "wimg") { const sum = ui.summary, img = await compress(file, 720, .65); if (ui.summary !== sum || !sum) return; sum.photo = img; summarySheet(); }
    else if (t.id === "imp") await restoreBackup(await file.text());
  } catch { notify(t.id === "imp" ? "Archivo no válido. No se ha cambiado nada." : "No se pudo leer la imagen."); }
});

// Deslizar una serie a la izquierda revela eliminar
let drag = null;
document.addEventListener("pointerdown", ev => {
  const row = ev.target.closest(".set .grid"), handle = ev.target.closest(".handle, .shead");
  document.querySelectorAll(".set.swiping").forEach(x => { if (!x.contains(ev.target)) { x.classList.remove("swiping"); x.lastElementChild.style.transform = ""; } });
  if (ev.target.closest("[data-a=close]")) return;
  if (row) drag = { el: row, x: ev.clientX, y: ev.clientY, base: row.parentElement.classList.contains("swiping") ? -80 : 0, dx: 0 };
  else if (handle) drag = { el: $("sheet"), y: ev.clientY, x: ev.clientX, sheet: true, dy: 0 };
});
document.addEventListener("pointermove", ev => {
  if (!drag) return;
  const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
  if (drag.sheet) { drag.dy = Math.max(0, dy); drag.el.style.transform = `translateY(${drag.dy}px)`; return; }
  if (!drag.on) { if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy)) return; drag.on = true; drag.el.parentElement.classList.add("swiping"); document.activeElement?.blur(); }
  drag.dx = Math.min(0, Math.max(-80, drag.base + dx)); drag.el.style.transform = `translateX(${drag.dx}px)`;
});
function endDrag() {
  if (!drag) return;
  const d = drag; drag = null;
  if (d.sheet) { d.el.style.transform = ""; if (d.dy > 90) act("close", ""); return; }
  if (!d.on) return;
  const open = d.dx < -40;
  d.el.style.transform = open ? "translateX(-80px)" : ""; d.el.parentElement.classList.toggle("swiping", open);
}
document.addEventListener("pointerup", endDrag);
document.addEventListener("pointercancel", endDrag);

function unlockAudio() { const Ctx = window.AudioContext || window.webkitAudioContext; if (Ctx) { audio ||= new Ctx(); audio.resume(); } }
function stopHold() {
  const h = db.active?.hold; if (!h) return;
  const [i, j] = h.k.split(".").map(Number), s = db.active.items[i]?.sets[j];
  if (s) s.sec = Math.max(1, Math.round((Date.now() - h.at) / 1000));
  delete db.active.hold;
}
let ringing = 0;
function tick() {
  if (db.active && $("dur")) $("dur").textContent = clock(duration(ui.summary || db.active));
  const hold = db.active?.hold;
  if (hold) { const [i, j] = hold.k.split("."), input = document.querySelector(`[data-f=sec][data-i="${i}"][data-j="${j}"]`); if (input) input.value = Math.round((Date.now() - hold.at) / 1000); }
  const bar = $("rest"), left = Math.ceil((db.restEnd - Date.now()) / 1000);
  if (db.restEnd && left > 0) { clearTimeout(ringing); ringing = 0; bar.hidden = false; bar.classList.remove("zero"); $("left").textContent = clock(left); }
  else if (db.restEnd && Date.now() - db.restEnd > 3e5) { db.restEnd = 0; save(); bar.hidden = true; } // caducado hace más de 5 min
  else if (db.restEnd) { db.restEnd = 0; save(); bar.hidden = false; bar.classList.add("zero"); $("left").textContent = "¡Vamos!"; beep(); ringing = setTimeout(() => { bar.hidden = true; ringing = 0; }, 4000); }
  else if (!ringing) bar.hidden = true;
}
setInterval(tick, 250);
document.addEventListener("pointerdown", unlockAudio, { once: true });
document.addEventListener("visibilitychange", tick);
document.addEventListener("visibilitychange", () => { if (!document.hidden) wakeLockStart(); }); // el sistema suelta el wake lock al ocultar; se re-pide al volver si la sesión sigue
window.addEventListener("pageshow", tick);
render(); tick();
openMedia().then(() => { render(); tick(); });
// guia.js (1,8 MB de ilustraciones) se carga en diferido tras la primera pintura: como script síncrono bloqueaba el arranque y dejaba la pantalla en negro varios segundos al volver a la app. Mientras llega, las vistas usan los esquemas (el código tolera que window.GUIA no exista); al cargarse, re-render para que las ilustraciones aparezcan solas.
const loadGuia = () => {
  if (window.GUIA || document.querySelector("script[src='guia.js']")) return;
  const s = document.createElement("script");
  s.src = "guia.js";
  s.onload = () => render();
  s.onerror = () => {}; // sin guía la app sigue funcionando con esquemas
  document.head.appendChild(s);
};
if (window.requestIdleCallback) requestIdleCallback(loadGuia, { timeout: 2000 }); else setTimeout(loadGuia, 600);
navigator.storage?.persist?.();
if ("serviceWorker" in navigator && window.isSecureContext && location.protocol !== "file:") {
  // APPV está declarado arriba, junto a KEY.
  let lastCheck = 0, reloading = false;
  const hadController = !!navigator.serviceWorker.controller;
  const doReload = () => { if (reloading || db.active) return; reloading = true; location.reload(); }; // con sesión activa no se recarga al volver a primer plano: la versión nueva entra en el próximo arranque en frío
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController) doReload(); });
  navigator.serviceWorker.register("sw.js").then(reg => {
    const check = async () => {
      const now = Date.now(); if (now - lastCheck < 60000) return; lastCheck = now;
      try { reg.update(); } catch { /* sin conexión: nada */ }
      try {
        const r = await fetch("sw.js", { cache: "no-store" });
        if (!r.ok) return;
        const m = (await r.text()).match(/forja-v\d+/);
        if (m && m[0] !== APPV) doReload();
      } catch { /* sin conexión: nada */ }
    };
    document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
    check();
  }).catch(() => {});
}
