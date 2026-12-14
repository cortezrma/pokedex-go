// Pokédex GO: tablero de colecciones. Todo vive en el navegador (localStorage); no hay servidor.
"use strict";

const LLAVE = "pokedexgo.v1";
const ULTIMO = POKEMON.length;
const NOMBRE = Object.fromEntries(POKEMON.map(([n, es]) => [n, es]));
const INGLES = Object.fromEntries(POKEMON.map(([n, , en]) => [n, en]));
const TODOS = Array.from({ length: ULTIMO }, (_, i) => i + 1);
const $ = id => document.getElementById(id);
const norm = s => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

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
// Un nombre (español o inglés) o número -> número de Pokédex. 0 si no lo encuentra.
function numeroDe(texto) {
  const q = texto.trim(); if (!q) return 0;
  if (/^#?\d+$/.test(q)) { const n = +q.replace("#", ""); return n >= 1 && n <= ULTIMO ? n : 0; }
  const b = norm(q); if (!b) return 0;
  const hit = POKEMON.find(([, es, en]) => norm(es) === b || norm(en) === b)
    || POKEMON.find(([, es, en]) => norm(es).startsWith(b) || norm(en).startsWith(b));
  return hit ? hit[0] : 0;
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
// Una colección nueva empieza con la lista privada (mi_lista.js) si existe; si no, te faltan todos.
function asegurar(clave) {
  if (D.colecciones[clave]) return;
  const inicial = window.LISTA_INICIAL && window.LISTA_INICIAL[clave];
  empezarColeccion(clave, inicial ? desplegar(inicial) : TODOS);
}

// ---------- Estado de la vista ----------
let col = localStorage.getItem(LLAVE + ".col") || "suerte";
let region = localStorage.getItem(LLAVE + ".region") || null;
let vista = localStorage.getItem(LLAVE + ".vista") || "faltan";
let ultimo = null, tAviso = 0, faltanSet = new Set();
const C = () => D.colecciones[col];
const regionDe = n => REGIONES.find(([, a, b]) => n >= a && n <= b)[0];
const estadoDe = n => C().fuera[n] ? "fuera" : faltanSet.has(n) ? "faltan" : "tengo";
const imgError = "this.style.visibility='hidden'";
const cuenta = lista => {
  const c = lista.filter(n => estadoDe(n) !== "fuera"), f = c.filter(n => faltanSet.has(n)).length;
  return { total: c.length, faltan: f, tengo: c.length - f, pct: c.length ? (c.length - f) / c.length * 100 : 100 };
};

function pintar() {
  localStorage.setItem(LLAVE + ".col", col);
  localStorage.setItem(LLAVE + ".vista", vista);
  region ? localStorage.setItem(LLAVE + ".region", region) : localStorage.removeItem(LLAVE + ".region");
  asegurar(col);
  faltanSet = new Set(C().faltan);

  $("colecciones").innerHTML = COLECCIONES.map(c =>
    `<button data-c="${c.clave}" class="${c.clave === col ? "activa" : ""}" ${c.pronto ? "disabled" : ""}>${c.nombre}${c.pronto ? " · pronto" : ""}</button>`).join("");
  document.querySelectorAll("#colecciones button").forEach(b => b.onclick = () => { col = b.dataset.c; pintar(); });

  const g = cuenta(TODOS);
  $("g-pct").textContent = g.pct.toFixed(1) + "%";
  $("g-det").innerHTML = `<b>${g.tengo}</b> obtenidos de ${g.total} · <b>faltan ${g.faltan}</b><br><span class="tenue">${ULTIMO - g.total} no cuentan</span>`;
  $("g-barra").style.width = g.pct + "%";

  $("regiones").innerHTML = `<button class="region ${region ? "" : "activa"}" data-r=""><b>Todas <span>${g.pct.toFixed(0)}%</span></b>
      <small>${g.tengo}/${g.total}</small><div class="barra"><div style="width:${g.pct}%"></div></div></button>` +
    REGIONES.map(([r, a, b]) => {
      const x = cuenta(TODOS.slice(a - 1, b));
      return `<button class="region ${region === r ? "activa" : ""} ${x.faltan === 0 ? "completa" : ""}" data-r="${r}">
        <b>${r} <span>${x.pct.toFixed(0)}%</span></b><small>${x.faltan ? `faltan ${x.faltan}` : "¡completa! 🎉"} · ${x.tengo}/${x.total}</small>
        <div class="barra"><div style="width:${x.pct}%"></div></div></button>`;
    }).join("");
  document.querySelectorAll(".region").forEach(d => d.onclick = () => { region = d.dataset.r || null; pintar(); });

  const enRegion = region ? TODOS.filter(n => regionDe(n) === region) : TODOS;
  const faltan = enRegion.filter(n => estadoDe(n) === "faltan");
  $("lista-copiar").value = compactar(faltan);
  $("c-cuantos").textContent = `${faltan.length} Pokémon`;
  $("c-alcance").textContent = region ? `Solo ${region}` : "Todas las regiones";
  document.querySelectorAll("#vista button").forEach(b => b.classList.toggle("activa", b.dataset.v === vista));
  pintarGrid(enRegion);
}

function pintarGrid(enRegion) {
  enRegion = enRegion || (region ? TODOS.filter(n => regionDe(n) === region) : TODOS);
  const q = $("q").value.trim(), qn = norm(q);
  const coincide = n => !q || (/^#?\d+$/.test(q) ? String(n).startsWith(q.replace("#", "")) : norm(NOMBRE[n]).includes(qn) || norm(INGLES[n]).includes(qn));
  const lista = enRegion.filter(n => (vista === "todos" ? estadoDe(n) !== "fuera" : estadoDe(n) === vista) && coincide(n));
  const nombreVista = { todos: "Todos", faltan: "Me faltan", tengo: "Obtenidos", fuera: "No cuentan" }[vista];
  $("t-grid").textContent = `${nombreVista}${region ? ` · ${region}` : ""}${q ? ` · “${q}”` : ""} (${lista.length})`;
  $("grid").innerHTML = lista.length ? lista.map(n => {
    const st = estadoDe(n);
    const tip = st === "fuera" ? `No cuenta: ${MOTIVOS[C().fuera[n]] || ""}` : st === "tengo" ? "Obtenido · toca para regresarlo a Me faltan" : "Me falta · toca para marcarlo obtenido";
    return `<button class="poke ${st}" data-n="${n}" title="${esc(`#${n} ${NOMBRE[n]} (${INGLES[n]}) · ${tip}`)}">
      <img loading="lazy" src="${CONFIG.sprite(n)}" alt="" onerror="${imgError}"><div class="n">#${n}</div><div class="nm">${esc(NOMBRE[n])}</div></button>`;
  }).join("")
    : `<div class="vacio">${vista === "faltan" && !q ? "¡No te falta ninguno aquí! 🎉" : "Nada por aquí."}</div>`;
  document.querySelectorAll(".poke").forEach(d => d.onclick = () => tocar(+d.dataset.n));
}

// ---------- Marcar ----------
function tocar(n) {
  const st = estadoDe(n);
  if ($("modo").value === "fuera" || st === "fuera") {
    const antes = C().fuera[n] || "";
    if (st === "fuera") delete C().fuera[n]; else C().fuera[n] = "manual";
    guardar(); pintar();
    avisar(`#${n} ${NOMBRE[n]}: ${st === "fuera" ? "vuelve a contar" : "ya no cuenta"}`, () => {
      if (antes) C().fuera[n] = antes; else delete C().fuera[n];
      guardar(); pintar();
    });
    return;
  }
  cambiar([n], st === "faltan");
}
// tengo = true: los quita de "Me faltan". Devuelve los que sí cambiaron.
function cambiar(nums, tengo, sinAviso) {
  const s = new Set(C().faltan), cambiaron = nums.filter(n => tengo ? s.has(n) : !s.has(n));
  cambiaron.forEach(n => tengo ? s.delete(n) : s.add(n));
  C().faltan = [...s].sort((a, b) => a - b);
  guardar(); pintar();
  if (!sinAviso && cambiaron.length) {
    const txt = cambiaron.length === 1 ? `#${cambiaron[0]} ${NOMBRE[cambiaron[0]]}` : `${cambiaron.length} Pokémon`;
    avisar(`${txt}: ${tengo ? "obtenido ✓" : "de vuelta en Me faltan"}`, () => cambiar(cambiaron, !tengo, true));
  }
  return cambiaron;
}
function avisar(texto, deshacer) {
  ultimo = { deshacer, col };
  $("aviso-txt").textContent = texto;
  $("aviso").style.display = "flex"; clearTimeout(tAviso);
  tAviso = setTimeout(() => $("aviso").style.display = "none", 7000);
}
$("deshacer").onclick = () => {
  if (ultimo && ultimo.col === col) ultimo.deshacer();
  ultimo = null; $("aviso").style.display = "none";
};

// "213, Shuckle, pikachu, 46-47" -> marca todos como obtenidos
$("marcar").onsubmit = e => {
  e.preventDefault();
  const nums = new Set(), noEncontre = [], noCuentan = [];
  for (const parte of $("m-texto").value.split(/[,;\n]+/)) {
    const p = parte.trim(); if (!p) continue;
    if (/^#?\d{1,4}\s*-\s*#?\d{1,4}$/.test(p)) { desplegar(p.replace(/\s|#/g, "")).forEach(n => nums.add(n)); continue; }
    const n = numeroDe(p);
    if (n) nums.add(n); else noEncontre.push(p);
  }
  const lista = [...nums].filter(n => { if (C().fuera[n]) { noCuentan.push(NOMBRE[n]); return false; } return true; });
  const yaEstaban = lista.filter(n => !faltanSet.has(n)).map(n => NOMBRE[n]);
  const nuevos = cambiar(lista, true);
  const partes = [];
  if (nuevos.length) partes.push(`✓ Marcados: ${nuevos.map(n => NOMBRE[n]).join(", ")}`);
  if (yaEstaban.length) partes.push(`ya los tenías: ${yaEstaban.join(", ")}`);
  if (noCuentan.length) partes.push(`no cuentan en esta colección: ${noCuentan.join(", ")}`);
  if (noEncontre.length) partes.push(`no encontré: ${noEncontre.join(", ")}`);
  $("m-resultado").textContent = partes.join(" · ") || "Escribe al menos un nombre o número.";
  $("m-resultado").className = noEncontre.length ? "mal" : "tenue";
  if (!noEncontre.length) $("m-texto").value = "";
};

// ---------- Predictivo: lista desplegable mientras escribes ----------
// Sugiere para lo que va después de la última coma; al elegir, lo completa y deja lista la siguiente.
let sug = [], sugSel = -1;
function sugerencias() {
  const v = $("m-texto").value, parte = v.slice(v.lastIndexOf(",") + 1).trim();
  if (!parte || /^#?\d{1,4}\s*-/.test(parte)) return cerrarSug();
  let lista;
  if (/^#?\d+$/.test(parte)) {
    const d = parte.replace("#", "");
    lista = TODOS.filter(n => String(n).startsWith(d)).sort((a, b) => (String(a) !== d) - (String(b) !== d) || a - b);
  } else {
    const b = norm(parte); if (!b) return cerrarSug();
    const empieza = [], contiene = [];
    for (const [n, es, en] of POKEMON) {
      if (norm(es).startsWith(b) || norm(en).startsWith(b)) empieza.push(n);
      else if (norm(es).includes(b) || norm(en).includes(b)) contiene.push(n);
    }
    lista = empieza.concat(contiene);
  }
  sug = lista.slice(0, 8); sugSel = sug.length ? 0 : -1;
  if (!sug.length) return cerrarSug();
  const etiqueta = { faltan: "te falta", tengo: "✓ ya lo tienes", fuera: "no cuenta" };
  $("m-sugerencias").innerHTML = sug.map((n, i) => {
    const st = estadoDe(n);
    return `<li role="option" id="sug-${i}" data-i="${i}" class="${st} ${i === sugSel ? "sel" : ""}" aria-selected="${i === sugSel}">
      <img src="${CONFIG.sprite(n)}" alt="" onerror="${imgError}"><span class="n">#${n}</span>
      <span class="nm">${esc(NOMBRE[n])}${INGLES[n] !== NOMBRE[n] ? ` <small>${esc(INGLES[n])}</small>` : ""}</span>
      <span class="st">${etiqueta[st]}</span></li>`;
  }).join("");
  $("m-sugerencias").hidden = false;
  $("m-texto").setAttribute("aria-expanded", "true");
  $("m-texto").setAttribute("aria-activedescendant", "sug-" + sugSel);
  document.querySelectorAll("#m-sugerencias li").forEach(li => li.onmousedown = e => { e.preventDefault(); elegirSug(+li.dataset.i); });
}
function cerrarSug() {
  sug = []; sugSel = -1; $("m-sugerencias").hidden = true;
  $("m-texto").setAttribute("aria-expanded", "false"); $("m-texto").removeAttribute("aria-activedescendant");
}
function moverSug(d) {
  if (!sug.length) return;
  sugSel = (sugSel + d + sug.length) % sug.length;
  document.querySelectorAll("#m-sugerencias li").forEach((li, i) => { li.classList.toggle("sel", i === sugSel); li.setAttribute("aria-selected", i === sugSel); });
  $("m-texto").setAttribute("aria-activedescendant", "sug-" + sugSel);
}
function elegirSug(i) {
  const v = $("m-texto").value, corte = v.lastIndexOf(",") + 1;
  $("m-texto").value = (corte ? v.slice(0, corte) + " " : "") + NOMBRE[sug[i]] + ", ";
  cerrarSug(); $("m-texto").focus();
}
$("m-texto").oninput = sugerencias;
$("m-texto").onblur = () => setTimeout(cerrarSug, 120);
$("m-texto").onkeydown = e => {
  if ($("m-sugerencias").hidden) return;
  if (e.key === "ArrowDown") { e.preventDefault(); moverSug(1); }
  else if (e.key === "ArrowUp") { e.preventDefault(); moverSug(-1); }
  else if ((e.key === "Enter" || e.key === "Tab") && sugSel >= 0) { e.preventDefault(); elegirSug(sugSel); }
  else if (e.key === "Escape") cerrarSug();
};

$("q").oninput = () => pintarGrid();
document.querySelectorAll("#vista button").forEach(b => b.onclick = () => { vista = b.dataset.v; pintar(); });
$("copiar").onclick = async () => {
  const t = $("lista-copiar").value;
  try { await navigator.clipboard.writeText(t); } catch (e) { $("lista-copiar").select(); document.execCommand("copy"); }
  $("copiar").textContent = "✓ Copiado"; setTimeout(() => $("copiar").textContent = "📋 Copiar", 1500);
};

// ---------- Pegar una lista completa ----------
$("e-pegar").onclick = () => {
  const nums = desplegar($("e-lista").value);
  if (!nums.size) return alert("No encontré números en la lista.");
  if (!confirm("Esto reemplaza tus marcas de esta colección con la lista pegada. ¿Seguro?")) return;
  const previo = C().fuera;
  empezarColeccion(col, nums);
  C().fuera = previo; guardar();  // se conservan tus ajustes de "no cuentan"
  $("e-lista").value = ""; pintar();
};
$("e-todos-faltan").onclick = () => {
  if (!confirm("Se borran tus marcas de esta colección y te faltan todos otra vez. ¿Seguro?")) return;
  empezarColeccion(col, TODOS); pintar();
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
if (region && !REGIONES.some(([r]) => r === region)) region = null;
if (!["todos", "faltan", "tengo", "fuera"].includes(vista)) vista = "faltan";
if (CONFIG.apoyo) { $("apoyo").href = CONFIG.apoyo; $("apoyo").textContent = CONFIG.apoyoTexto; $("apoyo").hidden = false; }
$("actualizado").textContent = GO.actualizado;
pintar();
