// Disponibilidad en Pokémon GO. Revisar cuando salgan Pokémon nuevos.
window.GO = {
  actualizado: "2026-12-11",
  // Especies que aún no salen en Pokémon GO (fuente: onemorecatch.site, actualizado el 1 dic 2026).
  noSalen: "489,490,493,746,772,773,801,833,834,868,869,871,875,878-883,896-898,902,951-954,963,964,967,976,981,984-995,1001-1010,1014-1018,1020-1025",
  // Míticos que no se pueden intercambiar (por eso no pueden salir con suerte). Meltan y Melmetal sí se intercambian.
  noIntercambiables: "151,251,385,386,489-494,647-649,719-721,801,802,807,893,1025",
};

window.REGIONES = [
  ["Kanto", 1, 151], ["Johto", 152, 251], ["Hoenn", 252, 386], ["Sinnoh", 387, 493],
  ["Teselia", 494, 649], ["Kalos", 650, 721], ["Alola", 722, 809], ["Galar", 810, 898],
  ["Hisui", 899, 905], ["Paldea", 906, 1025],
];

// Colecciones. "fuera" dice qué especies no cuentan al empezar (cada quien lo puede cambiar).
// Mega y Gigamax van por formas, no por especie: se agregan cuando estén sus listas.
window.COLECCIONES = [
  { clave: "general", nombre: "General", fuera: ["noSalen"] },
  { clave: "shiny", nombre: "Shiny", fuera: ["noSalen"] },
  { clave: "suerte", nombre: "Con suerte", fuera: ["noSalen", "noIntercambiables"] },
  { clave: "oscuros", nombre: "Oscuros", fuera: ["noSalen"] },
  { clave: "purificados", nombre: "Purificados", fuera: ["noSalen"] },
  { clave: "iv100", nombre: "100% IVs", fuera: ["noSalen"] },
  { clave: "mega", nombre: "Mega", pronto: true },
  { clave: "gigamax", nombre: "Gigamax", pronto: true },
];

window.MOTIVOS = { noSalen: "Aún no sale en Pokémon GO", noIntercambiables: "No se puede intercambiar", revisar: "Revisar", manual: "Lo quitaste de la lista" };
