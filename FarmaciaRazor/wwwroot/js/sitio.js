// JavaScript común a todas las páginas (se carga en _Layout.cshtml).

(function () {
  const cuerpo = document.body;
  const reducirMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ------------------------------------------------------------ Menú móvil
  const botonMenu = document.querySelector("[data-boton-menu]");
  function abrirMenu(abrir) {
    cuerpo.classList.toggle("menu-abierto", abrir);
    botonMenu?.setAttribute("aria-expanded", String(abrir));
    botonMenu?.setAttribute("aria-label", abrir ? "Cerrar menú" : "Abrir menú");
  }
  botonMenu?.addEventListener("click", () => abrirMenu(!cuerpo.classList.contains("menu-abierto")));
  document.querySelectorAll("#navegacion a").forEach((a) => a.addEventListener("click", () => abrirMenu(false)));
  document.addEventListener("keydown", (e) => e.key === "Escape" && abrirMenu(false));

  // ----------------------------------- Header transparente sobre el hero
  const encabezado = document.querySelector("[data-encabezado]");
  function revisarFondo() {
    encabezado?.classList.toggle("con-fondo", scrollY > 40);
  }
  addEventListener("scroll", revisarFondo, { passive: true });
  revisarFondo();

  // -------------------------------- Aparición al entrar en pantalla
  function contar(elemento) {
    const destino = Number(elemento.dataset.contar);
    if (!Number.isFinite(destino) || reducirMovimiento) return;
    const inicio = performance.now();
    const duracion = 1200;
    function paso(ahora) {
      const t = Math.min(1, (ahora - inicio) / duracion);
      const suave = 1 - Math.pow(1 - t, 3);
      elemento.textContent = Math.round(destino * suave).toLocaleString("es-DO");
      if (t < 1) requestAnimationFrame(paso);
    }
    elemento.textContent = "0";
    requestAnimationFrame(paso);
  }

  if ("IntersectionObserver" in window) {
    const observador = new IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        const el = entrada.target;
        el.classList.add("visible");
        if (el.dataset.contar !== undefined) contar(el);
        observador.unobserve(el);
      });
    }, { threshold: 0.15 });

    document.querySelectorAll(".revelar, [data-contar]").forEach((el, i) => {
      if (el.classList.contains("revelar")) el.style.transitionDelay = `${(i % 4) * 70}ms`;
      observador.observe(el);
    });
  } else {
    cuerpo.classList.add("sin-js");
  }

  // ------------------------- Filtros que se envían solos al cambiar
  document.querySelectorAll("[data-enviar-al-cambiar]").forEach((control) => {
    control.addEventListener("change", () => control.form?.requestSubmit());
  });

  // ------------------------------------------- Aviso (TempData) temporal
  const aviso = document.querySelector("[data-aviso]");
  if (aviso) {
    setTimeout(() => {
      aviso.classList.add("saliendo");
      aviso.addEventListener("animationend", () => aviso.remove(), { once: true });
    }, 4500);
  }

  // --------------------------------------------------------- Diálogos
  document.querySelectorAll("[data-abrir-dialogo]").forEach((boton) => {
    boton.addEventListener("click", () => document.getElementById(boton.dataset.abrirDialogo)?.showModal());
  });
  document.querySelectorAll("[data-cerrar-dialogo]").forEach((boton) => {
    boton.addEventListener("click", () => boton.closest("dialog")?.close());
  });

  // ------------------------------------- Carnets de clientes que giran
  document.querySelectorAll("[data-carnet]").forEach((carnet) => {
    carnet.addEventListener("click", () => {
      const girada = carnet.classList.toggle("girada");
      carnet.setAttribute("aria-pressed", String(girada));
    });
  });

  // ------------------------------------ Botones − / + de los contadores
  document.querySelectorAll("[data-contador]").forEach((contador) => {
    const entrada = contador.querySelector("input");
    contador.querySelectorAll("[data-paso]").forEach((boton) => {
      boton.addEventListener("click", () => {
        const valor = Math.max(0, (Number(entrada.value) || 0) + Number(boton.dataset.paso));
        entrada.value = valor;
        entrada.dispatchEvent(new Event("input", { bubbles: true }));
      });
    });
  });
})();
