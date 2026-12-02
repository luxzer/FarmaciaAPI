// Hero de la landing: una doble hélice de ADN hecha de cápsulas (Three.js).
// Gira sola, se tuerce más al hacer scroll, sigue al mouse, las cápsulas
// crecen al pasar el puntero y un clic la hace "explotar" y rearmarse.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/RoomEnvironment.js";

const lienzo = document.getElementById("lienzo-helice");
if (lienzo) iniciar(lienzo);

// Media cápsula: un perfil (cuarto de círculo + recta) girado alrededor de Y.
function crearMediaCapsula(radio, largo) {
  const puntos = [];
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * (Math.PI / 2);
    puntos.push(new THREE.Vector2(radio * Math.sin(a), largo + radio * Math.cos(a)));
  }
  puntos.push(new THREE.Vector2(radio, largo / 2), new THREE.Vector2(radio, 0));
  return new THREE.LatheGeometry(puntos, 40);
}

function iniciar(lienzo) {
  const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true });
  render.setPixelRatio(Math.min(devicePixelRatio, 2));
  render.setClearColor(0x08140f, 1);
  render.toneMapping = THREE.ACESFilmicToneMapping;
  render.toneMappingExposure = 1.05;

  const escena = new THREE.Scene();
  escena.fog = new THREE.Fog(0x08140f, 18, 34);
  const pmrem = new THREE.PMREMGenerator(render);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camara = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camara.position.set(0, 0, 17);

  escena.add(new THREE.AmbientLight(0xffffff, 0.35));
  const clave = new THREE.DirectionalLight(0xffffff, 2.2);
  clave.position.set(5, 8, 6);
  escena.add(clave);
  const luzMenta = new THREE.PointLight(0x2ee6a6, 60, 30);
  luzMenta.position.set(-6, 3, 5);
  escena.add(luzMenta);
  const luzCoral = new THREE.PointLight(0xff5a47, 45, 30);
  luzCoral.position.set(6, -5, 4);
  escena.add(luzCoral);

  // ---------------------------------------------------------------- Hélice
  const PARES = 30;
  const RADIO = 2.3;
  const PASO_Y = 0.52;
  const PALETA = [0xff5a47, 0x2ee6a6, 0xffd23f, 0x4f7bff, 0xb89cff];

  const helice = new THREE.Group();
  escena.add(helice);

  const geoMedia = crearMediaCapsula(0.3, 0.4);
  const materialBlanco = new THREE.MeshPhysicalMaterial({ color: 0xf4f7f6, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 });
  const materiales = PALETA.map((color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, emissive: color, emissiveIntensity: 0 }));

  const piezas = [];
  const cuerpos = [];
  for (let i = 0; i < PARES; i++) {
    for (let hebra = 0; hebra < 2; hebra++) {
      // Cada cápsula con su propio material, para que solo brille la que está bajo el mouse.
      const material = materiales[(i + hebra * 2) % materiales.length].clone();
      const capsula = new THREE.Group();
      const arriba = new THREE.Mesh(geoMedia, materialBlanco);
      const abajo = new THREE.Mesh(geoMedia, material);
      abajo.rotation.x = Math.PI;
      capsula.add(arriba, abajo);
      helice.add(capsula);

      const pieza = {
        capsula, material, i, hebra,
        desfase: new THREE.Vector3(),
        velocidad: new THREE.Vector3(),
        escala: 1,
        giroPropio: Math.random() * Math.PI * 2,
      };
      arriba.userData.pieza = abajo.userData.pieza = pieza;
      cuerpos.push(arriba, abajo);
      piezas.push(pieza);
    }
  }

  // Peldaños: un tubo fino entre las dos hebras, con una tableta cada tres.
  const geoPeldano = new THREE.CylinderGeometry(0.045, 0.045, RADIO * 2, 10, 1, true);
  geoPeldano.rotateZ(Math.PI / 2);
  const materialPeldano = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.22 });
  const geoTableta = new THREE.SphereGeometry(0.32, 28, 16);
  geoTableta.scale(1, 0.38, 1);
  const materialTableta = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.45, clearcoat: 0.4 });
  const peldanos = [];
  for (let i = 0; i < PARES; i++) {
    const peldano = new THREE.Mesh(geoPeldano, materialPeldano);
    helice.add(peldano);
    let tableta = null;
    if (i % 3 === 1) {
      tableta = new THREE.Mesh(geoTableta, materialTableta);
      helice.add(tableta);
    }
    peldanos.push({ peldano, tableta });
  }

  // Partículas suaves alrededor.
  const totalParticulas = 500;
  const posiciones = new Float32Array(totalParticulas * 3);
  for (let i = 0; i < totalParticulas; i++) {
    const r = 3 + Math.random() * 9;
    const a = Math.random() * Math.PI * 2;
    posiciones.set([Math.cos(a) * r, (Math.random() - 0.5) * 22, Math.sin(a) * r - 2], i * 3);
  }
  const geoParticulas = new THREE.BufferGeometry();
  geoParticulas.setAttribute("position", new THREE.BufferAttribute(posiciones, 3));
  const particulas = new THREE.Points(geoParticulas, new THREE.PointsMaterial({ color: 0x2ee6a6, size: 0.05, transparent: true, opacity: 0.55 }));
  escena.add(particulas);

  // ------------------------------------------------------------ Interacción
  const puntero = new THREE.Vector2(0, 0);
  const punteroSuave = new THREE.Vector2(0, 0);
  const rayo = new THREE.Raycaster();
  let sobre = null;
  let punteroDentro = false;

  lienzo.addEventListener("pointermove", (e) => {
    const r = lienzo.getBoundingClientRect();
    puntero.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    punteroDentro = true;
  });
  lienzo.addEventListener("pointerleave", () => {
    punteroDentro = false;
    sobre = null;
    lienzo.style.cursor = "";
  });

  // Clic: cada cápsula sale disparada hacia afuera; un resorte las devuelve.
  lienzo.addEventListener("click", () => {
    const fuerza = reducir ? 3 : 11;
    piezas.forEach((p) => {
      const dir = p.capsula.position.clone().setY(0).normalize();
      p.velocidad.add(dir.multiplyScalar(fuerza * (0.6 + Math.random()))).add(
        new THREE.Vector3((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4),
      );
    });
  });

  // ---------------------------------------------------------------- Tamaño
  let angosto = false;
  function ajustar() {
    const ancho = lienzo.clientWidth;
    const alto = lienzo.clientHeight;
    if (!ancho || !alto) return;
    render.setSize(ancho, alto, false);
    camara.aspect = ancho / alto;
    camara.updateProjectionMatrix();
    angosto = ancho < 760;
  }
  new ResizeObserver(ajustar).observe(lienzo);
  ajustar();

  // ----------------------------------------------------------------- Bucle
  const reloj = new THREE.Clock();
  const tangente = new THREE.Vector3();
  const ejeY = new THREE.Vector3(0, 1, 0);
  const orientacion = new THREE.Quaternion();
  const giroLocal = new THREE.Quaternion();
  let visible = true;
  let tiempo = 0;

  function cuadro() {
    if (!visible) return;
    requestAnimationFrame(cuadro);
    const dt = Math.min(reloj.getDelta(), 0.05);
    tiempo += dt * (reducir ? 0.25 : 1);

    const progresoScroll = Math.min(scrollY / innerHeight, 1);
    const torsion = 0.42 + progresoScroll * 0.35;
    punteroSuave.lerp(puntero, 1 - Math.exp(-dt * 4));

    // Posición de la hélice: a la derecha en escritorio, abajo en celular.
    helice.position.set(angosto ? 0 : 4.2, (angosto ? -4.2 : -0.2) + progresoScroll * 3, 0);
    helice.scale.setScalar(angosto ? 0.72 : 1);
    helice.rotation.z = angosto ? -1.2 : -0.42;
    helice.rotation.y = tiempo * 0.28 + punteroSuave.x * 0.6;
    helice.rotation.x = -punteroSuave.y * 0.25;

    // Cápsula bajo el puntero.
    if (punteroDentro) {
      rayo.setFromCamera(puntero, camara);
      const golpe = rayo.intersectObjects(cuerpos, false)[0];
      sobre = golpe ? golpe.object.userData.pieza : null;
      lienzo.style.cursor = sobre ? "pointer" : "crosshair";
    }

    for (const p of piezas) {
      const a = p.i * torsion + p.hebra * Math.PI;
      const y = (p.i - (PARES - 1) / 2) * PASO_Y;

      // Resorte amortiguado que devuelve la cápsula a la hélice.
      p.velocidad.addScaledVector(p.desfase, -14 * dt).multiplyScalar(Math.exp(-3.2 * dt));
      p.desfase.addScaledVector(p.velocidad, dt);

      p.capsula.position.set(Math.cos(a) * RADIO, y, Math.sin(a) * RADIO).add(p.desfase);

      // La cápsula apunta en la dirección de la hebra y además gira sobre sí misma.
      tangente.set(-Math.sin(a) * RADIO, PASO_Y / torsion, Math.cos(a) * RADIO).normalize();
      orientacion.setFromUnitVectors(ejeY, tangente);
      p.giroPropio += dt * (0.6 + p.desfase.length() * 3);
      giroLocal.setFromAxisAngle(ejeY, p.giroPropio);
      p.capsula.quaternion.copy(orientacion).multiply(giroLocal);

      const objetivo = p === sobre ? 1.45 : 1;
      p.escala += (objetivo - p.escala) * (1 - Math.exp(-dt * 10));
      p.capsula.scale.setScalar(p.escala);
      p.material.emissiveIntensity = 0;
    }
    if (sobre) sobre.material.emissiveIntensity = 0.35;

    peldanos.forEach(({ peldano, tableta }, i) => {
      const a = i * torsion;
      const y = (i - (PARES - 1) / 2) * PASO_Y;
      peldano.position.set(0, y, 0);
      peldano.rotation.set(0, -a, 0);
      if (tableta) {
        tableta.position.set(0, y, 0);
        tableta.rotation.set(Math.sin(tiempo + i) * 0.6, -a + tiempo, 0.3);
      }
    });

    particulas.rotation.y = tiempo * 0.03;
    particulas.position.y = progresoScroll * 2;

    render.render(escena, camara);
  }

  // Se deja de dibujar cuando el hero sale de la pantalla.
  new IntersectionObserver(([entrada]) => {
    const antes = visible;
    visible = entrada.isIntersecting;
    if (visible && !antes) {
      reloj.getDelta();
      cuadro();
    }
  }).observe(lienzo);

  cuadro();
}
