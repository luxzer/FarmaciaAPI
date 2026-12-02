// Estante 3D de la página Medicamentos. Los datos llegan del PageModel como
// JSON dentro de <script id="datos-estante">. Cada medicamento es una caja:
// la altura depende del stock y la etiqueta se dibuja en un <canvas>.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/RoomEnvironment.js";

const lienzo = document.getElementById("lienzo-estante");
const fuente = document.getElementById("datos-estante");
const medicamentos = fuente ? JSON.parse(fuente.textContent) : [];
if (lienzo && medicamentos.length) iniciar(lienzo, medicamentos);

const ANCHO_CAJA = 0.95;
const FONDO_CAJA = 0.62;
const SEPARACION = 1.3;
const ALTO_FILA = 3;

function colorDe(id) {
  return new THREE.Color().setHSL(((id * 47) % 360) / 360, 0.72, 0.48);
}

// Dibuja la cara frontal de la caja: franja de color, nombre, laboratorio y precio.
function crearEtiqueta(m, alto) {
  const ancho = 320;
  const altoPx = Math.round((ancho * alto) / ANCHO_CAJA);
  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = altoPx;
  const c = lienzo.getContext("2d");

  c.fillStyle = "#ffffff";
  c.fillRect(0, 0, ancho, altoPx);

  const color = `#${colorDe(m.id).getHexString()}`;
  c.fillStyle = color;
  c.fillRect(0, 0, ancho, altoPx * 0.34);
  c.strokeStyle = "rgba(255,255,255,0.2)";
  c.lineWidth = 16;
  for (let x = -altoPx; x < ancho + altoPx; x += 40) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x + altoPx * 0.34, altoPx * 0.34);
    c.stroke();
  }

  if (m.requiereReceta) {
    c.fillStyle = "#ffd23f";
    c.beginPath();
    c.arc(ancho - 44, 44, 28, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#08140f";
    c.font = "800 30px Manrope, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("℞", ancho - 44, 46);
  }

  // Nombre en varias líneas si no cabe.
  c.textAlign = "left";
  c.textBaseline = "alphabetic";
  c.fillStyle = "#08140f";
  c.font = "700 34px Unbounded, Manrope, sans-serif";
  const palabras = m.nombre.split(" ");
  const lineas = [];
  let linea = "";
  for (const palabra of palabras) {
    const prueba = linea ? `${linea} ${palabra}` : palabra;
    if (c.measureText(prueba).width > ancho - 40 && linea) {
      lineas.push(linea);
      linea = palabra;
    } else linea = prueba;
  }
  lineas.push(linea);
  let y = altoPx * 0.34 + 50;
  lineas.slice(0, 3).forEach((l) => {
    c.fillText(l, 20, y);
    y += 40;
  });

  c.fillStyle = "#6f8078";
  c.font = "700 22px Manrope, sans-serif";
  c.fillText(m.laboratorio, 20, y + 4);

  // Precio en una píldora al pie.
  c.font = "700 26px Unbounded, Manrope, sans-serif";
  const anchoPrecio = c.measureText(m.precio).width + 32;
  const yPrecio = altoPx - (m.bajo ? 96 : 64);
  c.fillStyle = "#08140f";
  c.beginPath();
  c.roundRect(20, yPrecio, anchoPrecio, 44, 22);
  c.fill();
  c.fillStyle = "#2ee6a6";
  c.fillText(m.precio, 36, yPrecio + 32);

  if (m.bajo) {
    c.fillStyle = "#ff5a47";
    c.fillRect(0, altoPx - 36, ancho, 36);
    c.fillStyle = "#ffffff";
    c.font = "800 18px Manrope, sans-serif";
    c.fillText("STOCK BAJO", 20, altoPx - 11);
  }

  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 4;
  return textura;
}

function rebote(t) {
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
}

async function iniciar(lienzo, medicamentos) {
  // Las etiquetas usan las fuentes del sitio: se espera a que carguen.
  await document.fonts.ready;

  const contenedor = lienzo.parentElement;
  const ficha = contenedor.querySelector("[data-ficha]");
  const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  render.setPixelRatio(Math.min(devicePixelRatio, 2));
  render.shadowMap.enabled = true;
  render.shadowMap.type = THREE.PCFSoftShadowMap;
  render.toneMapping = THREE.ACESFilmicToneMapping;

  const escena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(render);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.6;

  const camara = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  escena.add(new THREE.AmbientLight(0xffffff, 0.4));
  const sol = new THREE.DirectionalLight(0xffffff, 2.4);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.bias = -0.0004;
  escena.add(sol, sol.target);
  const luzMenta = new THREE.PointLight(0x2ee6a6, 25, 20);
  escena.add(luzMenta);

  const estante = new THREE.Group();
  escena.add(estante);

  // ------------------------------------------------------------ Armado
  const materialTabla = new THREE.MeshStandardMaterial({ color: 0x1b4636, roughness: 0.55, metalness: 0.1 });
  const materialBorde = new THREE.MeshStandardMaterial({ color: 0x2ee6a6, emissive: 0x2ee6a6, emissiveIntensity: 0.6 });
  const cajas = [];
  let columnas = 0;

  function armar(angosto) {
    estante.clear();
    cajas.length = 0;
    columnas = Math.min(medicamentos.length, angosto ? 3 : 6);
    const filas = Math.ceil(medicamentos.length / columnas);
    const anchoTotal = columnas * SEPARACION + 0.5;

    for (let fila = 0; fila < filas; fila++) {
      const yTabla = -fila * ALTO_FILA;
      const tabla = new THREE.Mesh(new RoundedBoxGeometry(anchoTotal, 0.14, 1.1, 3, 0.04), materialTabla);
      tabla.position.y = yTabla;
      tabla.receiveShadow = true;
      estante.add(tabla);
      const borde = new THREE.Mesh(new THREE.BoxGeometry(anchoTotal, 0.03, 0.03), materialBorde);
      borde.position.set(0, yTabla + 0.02, 0.56);
      estante.add(borde);
    }
    for (const lado of [-1, 1]) {
      const poste = new THREE.Mesh(new RoundedBoxGeometry(0.14, filas * ALTO_FILA + 0.4, 1.1, 3, 0.04), materialTabla);
      poste.position.set((lado * (anchoTotal + 0.14)) / 2, -((filas - 1) * ALTO_FILA) / 2 + ALTO_FILA / 2 - 0.2, 0);
      poste.castShadow = poste.receiveShadow = true;
      estante.add(poste);
    }

    medicamentos.forEach((m, i) => {
      const fila = Math.floor(i / columnas);
      const col = i % columnas;
      const enFila = Math.min(columnas, medicamentos.length - fila * columnas);
      const alto = 1.05 + Math.min(m.stock, 200) / 200 * 1.25;

      const color = colorDe(m.id);
      const lateral = new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, clearcoat: 0.6, emissive: 0xff5a47, emissiveIntensity: 0 });
      const tapa = new THREE.MeshPhysicalMaterial({ color: 0xeef3ef, roughness: 0.5 });
      const frente = new THREE.MeshPhysicalMaterial({ map: crearEtiqueta(m, alto), roughness: 0.35, clearcoat: 0.5 });
      // Orden de caras: +x, -x, +y, -y, +z (frente), -z
      const caja = new THREE.Mesh(new RoundedBoxGeometry(ANCHO_CAJA, alto, FONDO_CAJA, 3, 0.05), [lateral, lateral, tapa, tapa, frente, lateral]);
      caja.castShadow = caja.receiveShadow = true;

      const xBase = (col - (enFila - 1) / 2) * SEPARACION;
      const yBase = -fila * ALTO_FILA + 0.07 + alto / 2;
      caja.position.set(xBase, yBase + 7, 0);
      caja.userData = { m, xBase, yBase, alto, lateral, adelante: 0, inicio: i * 0.07 };
      estante.add(caja);
      cajas.push(caja);
    });

    // Encuadre: la cámara se aleja lo justo para que quepa todo.
    const caja3 = new THREE.Box3().setFromObject(estante);
    caja3.max.y = Math.max(...cajas.map((c) => c.userData.yBase + c.userData.alto / 2)) + 0.3;
    const centro = caja3.getCenter(new THREE.Vector3());
    const tam = caja3.getSize(new THREE.Vector3());
    const fov = THREE.MathUtils.degToRad(camara.fov);
    const distAlto = tam.y / 2 / Math.tan(fov / 2);
    const distAncho = tam.x / 2 / Math.tan(fov / 2) / camara.aspect;
    const distancia = Math.max(distAlto, distAncho) * 1.18 + 1.2;
    camara.position.set(centro.x, centro.y + 0.6, distancia);
    camara.lookAt(centro);
    camara.userData.centro = centro;

    sol.position.set(centro.x + 4, centro.y + 8, 7);
    sol.target.position.copy(centro);
    const s = Math.max(tam.x, tam.y);
    Object.assign(sol.shadow.camera, { left: -s, right: s, top: s, bottom: -s, far: 40 });
    sol.shadow.camera.updateProjectionMatrix();
    luzMenta.position.set(centro.x - tam.x / 2, centro.y + 2, 3);
    reloj.start();
  }

  // ------------------------------------------------------------ Tamaño
  const reloj = new THREE.Clock(false);
  let angostoActual = null;
  function ajustar() {
    const ancho = contenedor.clientWidth;
    const alto = contenedor.clientHeight;
    if (!ancho || !alto) return;
    render.setSize(ancho, alto, false);
    camara.aspect = ancho / alto;
    camara.updateProjectionMatrix();
    const angosto = ancho < 700;
    if (angosto !== angostoActual) {
      angostoActual = angosto;
      armar(angosto);
    }
  }
  new ResizeObserver(ajustar).observe(contenedor);
  ajustar();

  // -------------------------------------------------------- Interacción
  const rayo = new THREE.Raycaster();
  const puntero = new THREE.Vector2();
  let sobre = null;
  let arrastre = null;
  let giroObjetivo = 0;

  function caja_bajo(e) {
    const r = lienzo.getBoundingClientRect();
    puntero.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    rayo.setFromCamera(puntero, camara);
    return rayo.intersectObjects(cajas, false)[0]?.object ?? null;
  }

  function mostrarFicha(caja) {
    sobre = caja;
    if (!caja) {
      ficha.hidden = true;
      return;
    }
    const { m } = caja.userData;
    ficha.querySelector("[data-ficha-nombre]").textContent = m.nombre;
    ficha.querySelector("[data-ficha-lab]").textContent = m.laboratorio;
    ficha.querySelector("[data-ficha-precio]").textContent = m.precio;
    ficha.querySelector("[data-ficha-stock]").textContent = `${m.stock} u.`;
    const etiquetas = ficha.querySelector("[data-ficha-etiquetas]");
    etiquetas.innerHTML = "";
    if (m.requiereReceta) etiquetas.insertAdjacentHTML("beforeend", '<span class="etiqueta etiqueta-receta">℞ Receta</span>');
    if (m.bajo) etiquetas.insertAdjacentHTML("beforeend", '<span class="etiqueta etiqueta-critico">Stock bajo</span>');
    if (m.vence) etiquetas.insertAdjacentHTML("beforeend", '<span class="etiqueta etiqueta-alerta">Por vencer</span>');
    ficha.hidden = false;
  }

  lienzo.addEventListener("pointerdown", (e) => {
    arrastre = { x: e.clientX, giro: giroObjetivo, movio: false };
  });
  lienzo.addEventListener("pointermove", (e) => {
    if (arrastre && e.buttons) {
      const dx = e.clientX - arrastre.x;
      if (Math.abs(dx) > 4) arrastre.movio = true;
      giroObjetivo = THREE.MathUtils.clamp(arrastre.giro + dx * 0.004, -0.7, 0.7);
      return;
    }
    if (e.pointerType === "mouse") {
      const caja = caja_bajo(e);
      if (caja !== sobre) mostrarFicha(caja);
      lienzo.style.cursor = caja ? "pointer" : "grab";
    }
  });
  lienzo.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "mouse") mostrarFicha(null);
  });
  lienzo.addEventListener("click", (e) => {
    const movio = arrastre?.movio;
    arrastre = null;
    if (movio) return;
    const caja = caja_bajo(e);
    if (!caja) return mostrarFicha(null);
    // Con mouse: un clic abre la edición. En pantalla táctil: el primer toque muestra la ficha.
    if (e.pointerType === "mouse" || caja === sobre) location.href = caja.userData.m.url;
    else mostrarFicha(caja);
  });

  // --------------------------------------------------------------- Bucle
  const proyectado = new THREE.Vector3();
  let visible = true;
  function cuadro() {
    if (!visible) return;
    requestAnimationFrame(cuadro);
    const t = reloj.getElapsedTime();
    const dt = 1 / 60;

    const balanceo = arrastre?.movio || reducir ? 0 : Math.sin(t * 0.4) * 0.08;
    estante.rotation.y += (giroObjetivo + balanceo - estante.rotation.y) * 0.08;

    for (const caja of cajas) {
      const d = caja.userData;
      // Caída con rebote al cargar, escalonada por caja.
      const avance = reducir ? 1 : THREE.MathUtils.clamp((t - d.inicio) / 0.9, 0, 1);
      const caida = (1 - rebote(avance)) * 7;
      d.adelante += ((caja === sobre ? 1 : 0) - d.adelante) * (1 - Math.exp(-dt * 12));
      caja.position.set(d.xBase, d.yBase + caida + d.adelante * 0.15, d.adelante * 0.5);
      caja.rotation.y = d.adelante * -0.25;
      d.lateral.emissiveIntensity = d.m.bajo ? 0.25 + Math.sin(t * 4) * 0.2 : 0;
    }

    if (sobre && !ficha.hidden) {
      proyectado.set(0, sobre.userData.alto / 2, 0);
      sobre.localToWorld(proyectado);
      proyectado.project(camara);
      const x = ((proyectado.x + 1) / 2) * contenedor.clientWidth;
      const y = ((1 - proyectado.y) / 2) * contenedor.clientHeight;
      ficha.style.left = `${THREE.MathUtils.clamp(x, 120, contenedor.clientWidth - 120)}px`;
      ficha.style.top = `${Math.max(y, 150)}px`;
    }

    render.render(escena, camara);
  }

  new IntersectionObserver(([entrada]) => {
    const antes = visible;
    visible = entrada.isIntersecting;
    if (visible && !antes) cuadro();
  }).observe(contenedor);

  cuadro();
}
