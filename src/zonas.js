// Zonas dentro de cada sector: el camino se divide en 4 tramos que cambian a medida que avanzas.
// Cada zona trae su propio terreno, decorado, enemigos, luz/niebla y un poco más de intensidad en la música.
//   Planeta:  llanura abierta → cañón estrecho → bosque de pilares y arcos → campo de cristales gigantes
//   Caverna:  galería → garganta (techo bajo) → gruta de cristal → núcleo incandescente
//   Espacio:  campo abierto → muro de asteroides → cementerio de naves → zona de hielo profundo
window.TH = window.TH || {};
TH.Zonas = (function () {
  const N = 4;
  const NOMBRES = {
    planeta: ["LLANURA", "CAÑÓN", "BOSQUE DE PILARES", "CAMPO DE CRISTALES"],
    caverna: ["GALERÍA", "GARGANTA", "GRUTA DE CRISTAL", "NÚCLEO"],
    espacio: ["CAMPO ABIERTO", "MURO DE ASTEROIDES", "CEMENTERIO DE NAVES", "HIELO PROFUNDO"]
  };
  // Enemigos que aparecen en cada zona (de menos a más difíciles) y cuántos extra por grupo
  const TIPOS = [["explorador"], ["explorador", "centinela"], ["mina", "explorador", "centinela"], ["acorazado", "mina", "centinela", "explorador"]];
  const EXTRA_GRUPO = [0, 0, 0, 1], VIDA = [1, 1.05, 1.15, 1.25];
  // Ambiente: niebla más cerrada en el cañón, teñida de cristal en la zona 3 y del color guía al final
  const AMB = [
    { niebla: 1.0, tinte: null, k: 0, luz: 1.0 },
    { niebla: 0.78, tinte: "oscuro", k: 0.3, luz: 0.85 },
    { niebla: 0.9, tinte: "cristal", k: 0.22, luz: 0.95 },
    { niebla: 0.82, tinte: "guia", k: 0.28, luz: 1.08 }
  ];

  const indice = frac => Math.max(0, Math.min(N - 1, Math.floor(frac * N)));
  // Peso suave (0..1) de la zona k en la posición s del camino de largo L (transición de ±trans metros)
  function peso(s, L, k, trans) {
    const t = trans || 70, a = k * L / N, b = (k + 1) * L / N;
    const ent = k === 0 ? 1 : TH.sstep(a - t, a + t, s), sal = k === N - 1 ? 0 : TH.sstep(b - t, b + t, s);
    return ent * (1 - sal);
  }
  const nombre = (modo, k) => (NOMBRES[modo] || NOMBRES.planeta)[k];
  return { N, indice, peso, nombre, TIPOS, EXTRA_GRUPO, VIDA, AMB };
})();
