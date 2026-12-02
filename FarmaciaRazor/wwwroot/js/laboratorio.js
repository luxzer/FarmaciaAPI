// Página Laboratorio. Estas funciones se llaman directamente desde el HTML
// (onclick, oninput, onchange) en Pages/Laboratorio/Index.cshtml.

// Las fórmulas las escribe el PageModel como JSON dentro de la página.
const FORMULAS = JSON.parse(document.getElementById("datos-formulas").textContent);

let formulaActual = document.querySelector('input[name="formula"]:checked')?.value ?? FORMULAS[0].clave;
let pesoActual = Number(document.getElementById("peso").value);

const redondear = (n, decimales = 1) => Number(n.toFixed(decimales)).toLocaleString("es-DO");

function buscarFormula() {
  return FORMULAS.find((f) => f.clave === formulaActual) ?? FORMULAS[0];
}

// ------------------------------------------------------------ Calculadora

function cambiarFormula(clave) {
  formulaActual = clave;
  llenarPresentaciones();
  calcularDosis();
  actualizarUrl();
}

function cambiarPeso(valor) {
  pesoActual = Math.min(60, Math.max(2, Number(valor) || 2));
  document.getElementById("peso").value = valor;
  document.getElementById("peso-rango").value = pesoActual;
  calcularDosis();
  actualizarUrl();
}

function llenarPresentaciones() {
  const select = document.getElementById("presentacion");
  select.innerHTML = buscarFormula()
    .presentaciones.map((p, i) => `<option value="${i}">${p.nombre}</option>`)
    .join("");
}

function calcularDosis() {
  const f = buscarFormula();
  const presentacion = f.presentaciones[Number(document.getElementById("presentacion").value) || 0];
  const mgPorMl = presentacion.mg / presentacion.ml;

  // Dosis por toma según el peso, sin pasar del tope por toma.
  const mgMin = Math.min(pesoActual * f.mgPorKgMin, f.mgDosisMax);
  const mgMax = Math.min(pesoActual * f.mgPorKgMax, f.mgDosisMax);
  const mlMin = mgMin / mgPorMl;
  const mlMax = mgMax / mgPorMl;
  // Máximo en 24 h: por kilo, sin pasar del tope absoluto diario.
  const mgDia = Math.min(pesoActual * f.mgPorKgDiaMax, f.mgDiaMax);

  document.getElementById("res-ml").textContent =
    mlMin.toFixed(1) === mlMax.toFixed(1) ? redondear(mlMax) : `${redondear(mlMin)}–${redondear(mlMax)}`;
  document.getElementById("res-mg").textContent = `${redondear(mgMin, 0)}–${redondear(mgMax, 0)} mg`;
  document.getElementById("res-frecuencia").textContent = f.frecuencia;
  document.getElementById("res-maximo").textContent = `${redondear(mgDia, 0)} mg · ${f.tomasMaxDia} tomas`;

  const aviso = document.getElementById("res-aviso");
  aviso.hidden = pesoActual >= f.pesoMinimoKg;
  aviso.textContent = f.avisoPesoMinimo;

  actualizarJeringa(mlMax, f.clave);
}

// Llena la jeringa del SVG hasta los mL calculados (escala de 5, 10 o 20 mL).
function actualizarJeringa(ml, clave) {
  const capacidad = ml <= 5 ? 5 : ml <= 10 ? 10 : 20;
  const anchoUtil = 228;
  const relleno = Math.min(1, ml / capacidad) * anchoUtil;

  const liquido = document.getElementById("jeringa-liquido");
  liquido.setAttribute("width", relleno.toFixed(1));
  liquido.classList.toggle("ibuprofeno", clave === "ibuprofeno");
  document.getElementById("jeringa-embolo").style.transform = `translateX(${(relleno - anchoUtil).toFixed(1)}px)`;

  // Marcas cada 1 mL (o cada 2 en la de 20).
  const marcas = document.getElementById("jeringa-marcas");
  const paso = capacidad === 20 ? 2 : 1;
  let html = "";
  for (let v = 0; v <= capacidad; v += paso) {
    const x = 22 + (v / capacidad) * anchoUtil;
    const larga = v % (paso * (capacidad === 5 ? 1 : 5)) === 0;
    html += `<line x1="${x}" y1="22" x2="${x}" y2="${larga ? 34 : 29}" />`;
    if (larga) html += `<text x="${x}" y="84" text-anchor="middle">${v}</text>`;
  }
  marcas.innerHTML = html;
}

// La URL refleja el cálculo: ?peso=18&formula=ibuprofeno se puede compartir.
function actualizarUrl() {
  const url = new URL(location.href);
  url.searchParams.set("peso", pesoActual);
  url.searchParams.set("formula", formulaActual);
  history.replaceState(null, "", url);
}

// ------------------------------------------------------------- Pastillero

const MOMENTOS = ["manana", "tarde", "noche"];
let tratamiento = document.getElementById("pastillero-medicamento").value;
let tomas = cargarTomas();

function claveGuardado() {
  return `pastillero:${tratamiento}`;
}

function cargarTomas() {
  try {
    const guardado = JSON.parse(localStorage.getItem(claveGuardado()));
    if (Array.isArray(guardado) && guardado.length === 21) return guardado;
  } catch {
    /* sin almacenamiento: se empieza vacío */
  }
  return Array(21).fill(false);
}

function guardarTomas() {
  try {
    localStorage.setItem(claveGuardado(), JSON.stringify(tomas));
  } catch {
    /* navegador sin almacenamiento */
  }
}

function marcarToma(momento, dia) {
  const indice = MOMENTOS.indexOf(momento) * 7 + dia;
  tomas[indice] = !tomas[indice];
  guardarTomas();
  pintarPastillero();
}

function reiniciarPastillero() {
  tomas = Array(21).fill(false);
  guardarTomas();
  pintarPastillero();
}

function cambiarTratamiento(nombre) {
  tratamiento = nombre;
  tomas = cargarTomas();
  pintarPastillero();
}

function pintarPastillero() {
  MOMENTOS.forEach((momento, m) => {
    for (let dia = 0; dia < 7; dia++) {
      document.getElementById(`toma-${momento}-${dia}`).setAttribute("aria-pressed", String(tomas[m * 7 + dia]));
    }
  });
  const hechas = tomas.filter(Boolean).length;
  const porcentaje = Math.round((hechas / 21) * 100);
  document.getElementById("anillo-progreso").style.strokeDashoffset = String(113.1 * (1 - hechas / 21));
  document.getElementById("anillo-texto").textContent = `${porcentaje}%`;
  document.getElementById("pastillero-resumen").textContent = `${hechas} de 21 tomas`;
}

// ------------------------------------------------------------------ Inicio
llenarPresentaciones();
calcularDosis();
pintarPastillero();
