// Página Editar: la caja de la derecha se actualiza mientras se escribe en el formulario.
(function () {
  const escena = document.querySelector("[data-caja3d]");
  if (!escena) return;
  const caja = escena.querySelector(".caja3d");
  const formulario = document.getElementById("formulario-medicamento");
  const moneda = new Intl.NumberFormat("es-DO", { style: "currency", currency: "DOP" });
  const fecha = new Intl.DateTimeFormat("es-DO", { day: "2-digit", month: "short", year: "numeric" });

  const campo = (nombre) => formulario.querySelector(`[data-previa="${nombre}"]`);
  const destino = (nombre) => escena.closest(".vista-previa").querySelector(`[data-previa-${nombre}]`);

  function actualizarVistaPrevia() {
    const nombre = campo("nombre").value.trim() || "Nuevo medicamento";
    const precio = Number(campo("precio").value) || 0;
    const stock = Number(campo("stock").value) || 0;
    const vence = campo("vence").value;

    destino("nombre").textContent = nombre;
    destino("lomo").textContent = nombre;
    destino("laboratorio").textContent = campo("laboratorio").value.trim() || "Laboratorio";
    destino("precio").textContent = moneda.format(precio);
    destino("descripcion").textContent = campo("descripcion").value.trim();
    destino("stock").textContent = `${stock} u.`;
    destino("stock-texto").textContent = stock;
    destino("vence").textContent = vence ? fecha.format(new Date(`${vence}T00:00:00`)) : "—";
    destino("activo").textContent = campo("activo").checked ? "En catálogo" : "Inactivo";
    destino("receta").classList.toggle("oculta", !campo("receta").checked);
    escena.classList.toggle("inactiva", !campo("activo").checked);
  }

  formulario.addEventListener("input", actualizarVistaPrevia);
  formulario.addEventListener("change", actualizarVistaPrevia);
  actualizarVistaPrevia();

  // Girar la caja: arrastrando, o sola cuando no se toca.
  let giroY = -32;
  let giroX = -14;
  let arrastrando = null;
  let ultimoToque = 0;

  escena.addEventListener("pointerdown", (e) => {
    arrastrando = { x: e.clientX, y: e.clientY, giroY, giroX };
    escena.setPointerCapture(e.pointerId);
  });
  escena.addEventListener("pointermove", (e) => {
    if (!arrastrando) return;
    giroY = arrastrando.giroY + (e.clientX - arrastrando.x) * 0.6;
    giroX = Math.max(-40, Math.min(25, arrastrando.giroX - (e.clientY - arrastrando.y) * 0.3));
    ultimoToque = performance.now();
  });
  escena.addEventListener("pointerup", () => (arrastrando = null));

  const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function girar(ahora) {
    if (!arrastrando && !reducir && ahora - ultimoToque > 2500) giroY += 0.25;
    caja.style.transform = `rotateX(${giroX}deg) rotateY(${giroY}deg)`;
    requestAnimationFrame(girar);
  }
  requestAnimationFrame(girar);
})();
