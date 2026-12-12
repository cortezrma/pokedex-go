// Pokédex GO: tablero de colecciones. Todo vive en el navegador (localStorage); no hay servidor.
"use strict";

const LLAVE = "pokedexgo.v1";
const ULTIMO = POKEMON.length;
const NOMBRE = Object.fromEntries(POKEMON.map(([n, es]) => [n, es]));
const INGLES = Object.fromEntries(POKEMON.map(([n, , en]) => [n, en]));
const $ = id => document.getElementById(id);
const norm = s => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");

// ---------- Listas "46,47,211-213" <-> números ----------
function desplegar(texto) {
  const nums = new Set();
  for (const parte of (texto || "").split(/[\s,;]+/)) {
    const m = parte.match(/^#?(\d{1,4})(?:-(\d{1,4}))?$/);
    if (!m) continue;
    let a = +m[1], b = +(m[2] || m[1]);
    if (a > b) [a, b] = [b, a];
    for (let n = Math.max(1, a); n <= Math.min(ULTIMO, b); n++) nums.add(n);
  }
  return nums;
}
function compactar(nums) {
  nums = [...nums].sort((a, b) => a - b); const p = [];
  for (let i = 0; i < nums.length;) {
    let j = i; while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++;
    p.push(i === j ? `${nums[i]}` : `${nums[i]}-${nums[j]}`); i = j + 1;
  }
  return p.join(",");
}

// ---------- Datos guardados ----------
let D = cargar();
function cargar() {
  try { const d = JSON.parse(localStorage.getItem(LLAVE)); if (d && d.colecciones) return d; } catch (e) { /* datos rotos: empezar de nuevo */ }
  return { version: 1, colecciones: {} };
}
function guardar() { localStorage.setItem(LLAVE, JSON.stringify(D)); }
function fueraInicial(def) {
  const fuera = {};
  for (const motivo of def.fuera || []) for (const n of desplegar(GO[motivo])) if (!fuera[n]) fuera[n] = motivo;
  return fuera;
}
function empezarColeccion(clave, faltan) {
  const def = COLECCIONES.find(c => c.clave === clave);
  D.colecciones[clave] = { faltan: [...faltan].sort((a, b) => a - b), fuera: fueraInicial(def) };
  guardar();
}

// ---------- Estado de la vista ----------
let col = localStorage.getItem(LLAVE + ".col") || "suerte", region = null, vista = "faltan", elegido = null, ultimo = null, tAviso = 0;
let faltanSet = new Set();
const C = () => D.colecciones[col];
const regionDe = n => REGIONES.find(([, a, b]) => n >= a && n <= b)[0];
const estadoDe = n => C().fuera[n] ? "fuera" : faltanSet.has(n) ? "faltan" : "tengo";
const imgError = "this.style.visibility='hidden'";

function pintar() {
  localStorage.setItem(LLAVE + ".col", col);
  const def = COLECCIONES.find(c => c.clave === col);
  $("colecciones").innerHTML = COLECCIONES.map(c =>
    `<button data-c="${c.clave}" class="${c.clave === col ? "activa" : ""}" ${c.pronto ? "disabled" : ""}>${c.nombre}${c.pronto ? " · pronto" : ""}</button>`).join("");
  document.querySelectorAll("#colecciones button").forEach(b => b.onclick = () => { col = b.dataset.c; region = null; elegido = null; pintar(); });

  if (!C()) {  // colección sin empezar
    $("tablero").hidden = true; $("empezar").hidden = false; $("e-cancelar").hidden = true;
    $("e-titulo").textContent = `Empieza tu colección: ${def.nombre}`;
    return;
  }
  $("tablero").hidden = false; $("empezar").hidden = true;
  faltanSet = new Set(C().faltan);

  const todos = Array.from({ length: ULTIMO }, (_, i) => i + 1);
  const cuenta = lista => {
    const c = lista.filter(n => estadoDe(n) !== "fuera"), f = c.filter(n => estadoDe(n) === "faltan").length;
    return { total: c.length, faltan: f, tengo: c.length - f, pct: c.length ? (c.length - f) / c.length * 100 : 100 };
  };
  const g = cuenta(todos);
  $("g-pct").textContent = g.pct.toFixed(1) + "%";
  $("g-det").innerHTML = `${g.tengo} de ${g.total} · <b>faltan ${g.faltan}</b><br>${ULTIMO - g.total} no cuentan`;
  $("g-barra").style.width = g.pct + "%";
  $("regiones").innerHTML = REGIONES.map(([r, a, b]) => {
    const x = cuenta(todos.slice(a - 1, b));
    return `<div class="region ${region === r ? "activa" : ""} ${x.faltan === 0 ? "completa" : ""}" data-r="${r}">
      <b>${r} <span>${x.pct.toFixed(0)}%</span></b><small>${x.faltan ? `faltan ${x.faltan}` : "¡completa!"} · ${x.tengo}/${x.total}</small>
      <div class="barra"><div style="width:${x.pct}%"></div></div></div>`;
  }).join("");
  document.querySelectorAll(".region").forEach(d => d.onclick = () => { region = region === d.dataset.r ? null : d.dataset.r; pintar(); });

  const enRegion = region ? todos.filter(n => regionDe(n) === region) : todos;
  const faltan = enRegion.filter(n => estadoDe(n) === "faltan");
  $("lista-copiar").value = compactar(faltan);
  $("c-cuantos").textContent = `${faltan.length} Pokémon`;
  $("c-alcance").textContent = region ? `Solo ${region} (toca la región otra vez para ver todas)` : "Todas las regiones";

  const lista = enRegion.filter(n => estadoDe(n) === vista);
  $("t-grid").textContent = { faltan: "Me faltan", tengo: "Ya los tengo", fuera: "No cuentan" }[vista] + (region ? ` · ${region}` : "") + ` (${lista.length})`;
  document.querySelectorAll("#vista button").forEach(b => b.classList.toggle("activa", b.dataset.v === vista));
  $("grid").innerHTML = lista.length ? lista.map(n =>
    `<div class="poke ${vista} ${n === elegido ? "elegido" : ""}" data-n="${n}" title="${vista === "fuera" ? MOTIVOS[C().fuera[n]] : INGLES[n]}">
      <img loading="lazy" src="${CONFIG.sprite(n)}" alt="" onerror="${imgError}"><div class="n">#${n}</div><div class="nm">${NOMBRE[n]}</div></div>`).join("")
    : `<div class="vacio">${vista === "faltan" ? "¡No te falta ninguno aquí! 🎉" : "Nada por aquí."}</div>`;
  document.querySelectorAll(".poke").forEach(d => d.onclick = () => { elegido = +d.dataset.n; pintar(); });
  ficha();
}

function ficha() {
  if (!elegido) return;
  const n = elegido, st = estadoDe(n), motivo = C().fuera[n] || "";
  const txt = { faltan: "Te falta", tengo: "✓ Ya lo tienes", fuera: `No cuenta: ${MOTIVOS[motivo]}` }[st];
  $("ficha").innerHTML = `<img src="${CONFIG.sprite(n)}" alt="" onerror="${imgError}">
    <div><div class="nom">#${n} ${NOMBRE[n]}</div><div class="est">${regionDe(n)} · ${txt}</div>
    <div class="acciones">
      ${st === "faltan" ? `<button class="btn ok" id="f-tengo">✓ Ya lo tengo</button>` : ""}
      ${st === "tengo" ? `<button class="btn mal" id="f-falta">Me falta</button>` : ""}
      <select id="f-motivo" title="¿Cuenta en esta colección?">
        <option value="">Cuenta normal</option>
        ${Object.entries(MOTIVOS).map(([k, v]) => `<option value="${k}" ${k === motivo ? "selected" : ""}>${v}</option>`).join("")}
      </select>
    </div></div>`;
  if ($("f-tengo")) $("f-tengo").onclick = () => marcar(n, true);
  if ($("f-falta")) $("f-falta").onclick = () => marcar(n, false);
  $("f-motivo").onchange = e => {
    if (e.target.value) C().fuera[n] = e.target.value; else delete C().fuera[n];
    guardar(); pintar();
  };
}

function marcar(n, tengo, sinAviso) {
  const s = new Set(C().faltan);
  tengo ? s.delete(n) : s.add(n);
  C().faltan = [...s].sort((a, b) => a - b);
  guardar(); pintar();
  if (sinAviso) return;
  ultimo = { n, tengo, col };
  $("aviso-txt").textContent = `#${n} ${NOMBRE[n]}: ${tengo ? "ya lo tienes ✓" : "te falta"}`;
  $("aviso").style.display = "flex"; clearTimeout(tAviso);
  tAviso = setTimeout(() => $("aviso").style.display = "none", 6000);
}
$("deshacer").onclick = () => {
  if (ultimo && ultimo.col === col) marcar(ultimo.n, !ultimo.tengo, true);
  $("aviso").style.display = "none";
};

function buscar() {
  const q = $("q").value.trim(); if (!q) return;
  let n = /^#?\d+$/.test(q) ? +q.replace("#", "") : 0;
  if (!n) {
    const b = norm(q);
    const hit = POKEMON.find(([, es, en]) => norm(es) === b || norm(en) === b)
      || POKEMON.find(([, es, en]) => norm(es).startsWith(b) || norm(en).startsWith(b))
      || POKEMON.find(([, es, en]) => norm(es).includes(b) || norm(en).includes(b));
    n = hit ? hit[0] : 0;
  }
  if (n < 1 || n > ULTIMO) { $("ficha").textContent = `No encontré “${q}”.`; return; }
  elegido = n; pintar(); $("q").select();
}
$("ir").onclick = buscar;
$("q").onkeydown = e => {
  if (e.key !== "Enter") return;
  // Enter otra vez sobre el mismo número que te falta: lo marca como que ya lo tienes
  if (elegido && String(elegido) === $("q").value.trim() && estadoDe(elegido) === "faltan") return marcar(elegido, true);
  buscar();
};
document.querySelectorAll("#vista button").forEach(b => b.onclick = () => { vista = b.dataset.v; pintar(); });
$("copiar").onclick = async () => {
  const t = $("lista-copiar").value;
  try { await navigator.clipboard.writeText(t); } catch (e) { $("lista-copiar").select(); document.execCommand("copy"); }
  $("copiar").textContent = "✓ Copiado"; setTimeout(() => $("copiar").textContent = "📋 Copiar", 1500);
};

// ---------- Empezar / reemplazar con una lista ----------
$("e-pegar").onclick = () => {
  const nums = desplegar($("e-lista").value);
  if (!nums.size) return alert("No encontré números en la lista.");
  const previo = C() && C().fuera;
  empezarColeccion(col, nums);
  if (previo) { C().fuera = previo; guardar(); }  // al reemplazar, se conservan tus ajustes de "no cuentan"
  $("e-lista").value = ""; pintar();
};
$("e-todos-faltan").onclick = () => {
  if (C() && !confirm("Se borran tus marcas de esta colección. ¿Seguro?")) return;
  empezarColeccion(col, Array.from({ length: ULTIMO }, (_, i) => i + 1)); pintar();
};
$("e-cancelar").onclick = () => pintar();
$("h-pegar").onclick = () => {
  $("tablero").hidden = true; $("empezar").hidden = false; $("e-cancelar").hidden = false;
  $("e-titulo").textContent = `Reemplazar la lista de ${COLECCIONES.find(c => c.clave === col).nombre}`;
  $("e-lista").value = C().faltan.length ? compactar(C().faltan) : "";
};

// ---------- Respaldo ----------
$("h-exportar").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(D, null, 1)], { type: "application/json" }));
  a.download = `pokedex-go-${new Date().toISOString().slice(0, 10)}.json`;
  a.click(); URL.revokeObjectURL(a.href);
};
$("h-importar").onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!d || typeof d.colecciones !== "object") throw new Error();
    if (!confirm("Esto reemplaza todo lo que tienes guardado en este navegador. ¿Seguro?")) return;
    D = d; guardar(); pintar();
  } catch (err) { alert("Ese archivo no es un respaldo de Pokédex GO."); }
  e.target.value = "";
};

// ---------- Inicio ----------
if (!COLECCIONES.some(c => c.clave === col && !c.pronto)) col = "suerte";
if (CONFIG.apoyo) { $("apoyo").href = CONFIG.apoyo; $("apoyo").textContent = CONFIG.apoyoTexto; $("apoyo").hidden = false; }
$("actualizado").textContent = GO.actualizado;
pintar();
