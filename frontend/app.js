// CAMBIA ESTA URL POR LA DE TU BACKEND EN RENDER CUANDO LO DESPLIEGUES
const API_URL = "https://api-hogar-llave-grupo-7.onrender.com/api/propiedades";
// URL PUBLICA DEL SERVIDOR BACKEND DEL EQUIPO ALIADO
const API_ALIADO_URL = "https://proyecto-nube-grupo-2.onrender.com/api/herramientas";

const API_ORIGIN = new URL(API_URL).origin;
const API_VISITAS_URL = `${API_ORIGIN}/visitas_agendadas`;
const API_ESTADISTICAS_URL = `${API_ORIGIN}/estadisticas`;
const BASE_ALIADO_URL = new URL(API_ALIADO_URL).origin;

const CLAVE_ADMIN = "admin2026";

let todosLosRegistros = [];
let filtroActual = "todos";
let modoAdminActivo = false;
let idEditando = null;

// Referencias del DOM
const panelAdmin = document.getElementById("panel-admin");
const btnToggleAdmin = document.getElementById("btn-toggle-admin");
const btnCerrarAdmin = document.getElementById("btn-cerrar-admin");
const botonesFiltro = document.querySelectorAll(".nav-btn[data-filtro]");

const formInmueble = document.getElementById("form-inmueble");
const tituloFormulario = document.getElementById("titulo-formulario");
const subtituloFormulario = document.getElementById("subtitulo-formulario");
const btnGuardarInmueble = document.getElementById("btn-guardar-inmueble");
const btnLimpiarForm = document.getElementById("btn-limpiar-form");

const formVisita = document.getElementById("form-visita");
const selectInmuebleVisita = document.getElementById("visita_inmueble_id");
const listaVisitas = document.getElementById("lista-visitas");

const gridPropiedades = document.getElementById("grid-propiedades");
const loader = document.getElementById("loader");
const tituloVista = document.getElementById("titulo-vista");
const contadorRegistros = document.getElementById("contador-registros");

document.addEventListener("DOMContentLoaded", () => {
  establecerModoPublico();
  cargarPropiedades();
  cargarServiciosAliados();

  const btnRecargarAliados = document.getElementById("btn-recargar-aliados");
  if (btnRecargarAliados) {
    btnRecargarAliados.addEventListener("click", cargarServiciosAliados);
  }
});

// --- CONTROL DE ACCESO: MODO PÚBLICO VS MODO GESTIÓN ---
function establecerModoPublico() {
  modoAdminActivo = false;
  idEditando = null;
  if (panelAdmin) {
    panelAdmin.classList.add("oculto");
    panelAdmin.setAttribute("aria-hidden", "true");
    const controlesAdmin = panelAdmin.querySelectorAll("input, select, button");
    controlesAdmin.forEach((el) => {
      if (el.id !== "btn-cerrar-admin") el.disabled = true;
    });
  }
  if (btnToggleAdmin) btnToggleAdmin.textContent = "Modo Gestión / Admin";
  if (formInmueble) formInmueble.reset();
  if (formVisita) formVisita.reset();
  renderizarTarjetas(filtrarLista(todosLosRegistros, filtroActual));
}

async function activarModoGestion() {
  const claveIngresada = prompt("Ingresa la clave administrativa:");
  if (claveIngresada !== CLAVE_ADMIN) {
    alert("Clave incorrecta. Permaneces en Modo Público.");
    return;
  }

  modoAdminActivo = true;
  if (panelAdmin) {
    panelAdmin.classList.remove("oculto");
    panelAdmin.setAttribute("aria-hidden", "false");
    const controlesAdmin = panelAdmin.querySelectorAll("input, select, button");
    controlesAdmin.forEach((el) => (el.disabled = false));
  }
  if (btnToggleAdmin) btnToggleAdmin.textContent = "Admin Activo";

  resetearFormularioInmueble();
  poblarSelectInmuebles();
  await Promise.all([cargarEstadisticas(), cargarVisitas()]);
  renderizarTarjetas(filtrarLista(todosLosRegistros, filtroActual));
}

if (btnToggleAdmin) {
  btnToggleAdmin.addEventListener("click", () => {
    if (!modoAdminActivo) activarModoGestion();
  });
}

if (btnCerrarAdmin) {
  btnCerrarAdmin.addEventListener("click", () => {
    establecerModoPublico();
  });
}

// --- FILTROS EN NAVBAR ---
botonesFiltro.forEach((boton) => {
  boton.addEventListener("click", () => {
    botonesFiltro.forEach((b) => b.classList.remove("active"));
    boton.classList.add("active");
    filtroActual = boton.dataset.filtro;
    renderizarTarjetas(filtrarLista(todosLosRegistros, filtroActual));
  });
});

function filtrarLista(lista, filtro) {
  if (filtro === "disponibles") {
    if (tituloVista) tituloVista.textContent = "Inmuebles Activos / Disponibles";
    return lista.filter((item) => item.disponible === true);
  }
  if (filtro === "arrendados") {
    if (tituloVista) tituloVista.textContent = "Inmuebles Inactivos / Arrendados";
    return lista.filter((item) => item.disponible === false);
  }
  if (tituloVista) tituloVista.textContent = "Catálogo de Inmuebles";
  return lista;
}

// --- COLECCIÓN 1: CRUD PROPIEDADES ---
async function cargarPropiedades() {
  if (loader) loader.style.display = "block";
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    todosLosRegistros = await res.json();
    renderizarTarjetas(filtrarLista(todosLosRegistros, filtroActual));
    if (modoAdminActivo) {
      poblarSelectInmuebles();
      await cargarEstadisticas();
    }
  } catch (error) {
    console.error(error);
    if (gridPropiedades) {
      gridPropiedades.innerHTML = `<p style="color:#E11D48;font-weight:700;">No se pudo cargar el catálogo desde Render.</p>`;
    }
  } finally {
    if (loader) loader.style.display = "none";
  }
}

function renderizarTarjetas(lista) {
  if (contadorRegistros) {
    contadorRegistros.textContent = `${lista.length} ${lista.length === 1 ? "inmueble" : "inmuebles"}`;
  }
  if (!gridPropiedades) return;
  gridPropiedades.innerHTML = "";

  if (lista.length === 0) {
    gridPropiedades.innerHTML = `<p>No hay inmuebles en esta categoría.</p>`;
    return;
  }

  lista.forEach((item) => {
    const precioCOP = new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      maximumFractionDigits: 0,
    }).format(item.canon_arriendo);

    const badgeTexto = item.disponible ? "Disponible" : "Arrendado";
    const badgeClase = item.disponible ? "estado-disponible" : "estado-arrendado";

    const botonesAdminHtml = modoAdminActivo
      ? `
        <div class="card-actions">
          <button type="button" class="btn-card btn-editar">Editar</button>
          <button type="button" class="btn-card btn-eliminar">Eliminar</button>
        </div>
      `
      : "";

    const tarjeta = document.createElement("article");
    tarjeta.className = "card";
    tarjeta.innerHTML = `
      <div class="card-img-wrapper">
        <img
          src="${item.imagen_url}"
          alt="${item.titulo_anuncio}"
          onerror="this.src='https://via.placeholder.com/400x180/FFE4EC/E11D48?text=Hogar+%26+Llave'"
        >
        <span class="estado-badge ${badgeClase}">${badgeTexto}</span>
      </div>
      <div class="card-body">
        <span class="card-zone">${item.zona_ciudad}</span>
        <h3 class="card-title">${item.titulo_anuncio}</h3>
        <div class="card-price">${precioCOP} <span>/ mes</span></div>
        ${botonesAdminHtml}
      </div>
    `;

    if (modoAdminActivo) {
      tarjeta.querySelector(".btn-editar").addEventListener("click", () => {
        cargarInmuebleEnFormulario(item);
      });
      tarjeta.querySelector(".btn-eliminar").addEventListener("click", () => {
        eliminarInmueble(item.id, item.titulo_anuncio);
      });
    }

    gridPropiedades.appendChild(tarjeta);
  });
}

function cargarInmuebleEnFormulario(item) {
  idEditando = item.id;
  if (tituloFormulario) tituloFormulario.textContent = "Editar Inmueble";
  if (subtituloFormulario) subtituloFormulario.textContent = `Editando: ${item.titulo_anuncio}`;
  if (btnGuardarInmueble) btnGuardarInmueble.textContent = "Actualizar Inmueble";

  document.getElementById("titulo_anuncio").value = item.titulo_anuncio;
  document.getElementById("zona_ciudad").value = item.zona_ciudad;
  document.getElementById("canon_arriendo").value = item.canon_arriendo;
  document.getElementById("disponible").value = String(item.disponible);
  document.getElementById("imagen-url").value = item.imagen_url;
  if (panelAdmin) panelAdmin.scrollIntoView({ behavior: "smooth" });
}

function resetearFormularioInmueble() {
  idEditando = null;
  if (tituloFormulario) tituloFormulario.textContent = "Registrar Nuevo Inmueble";
  if (subtituloFormulario) subtituloFormulario.textContent = "Catálogo maestro en MongoDB Atlas (propiedades)";
  if (btnGuardarInmueble) btnGuardarInmueble.textContent = "Guardar Inmueble";
  if (formInmueble) formInmueble.reset();
}

if (btnLimpiarForm) {
  btnLimpiarForm.addEventListener("click", resetearFormularioInmueble);
}

if (formInmueble) {
  formInmueble.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!modoAdminActivo) return;

    const payload = {
      titulo_anuncio: document.getElementById("titulo_anuncio").value.trim(),
      zona_ciudad: document.getElementById("zona_ciudad").value.trim(),
      canon_arriendo: parseFloat(document.getElementById("canon_arriendo").value),
      disponible: document.getElementById("disponible").value === "true",
      imagen_url: document.getElementById("imagen-url").value.trim(),
    };

    const url = idEditando ? `${API_URL}/${idEditando}` : API_URL;
    const method = idEditando ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      resetearFormularioInmueble();
      await cargarPropiedades();
    } catch (error) {
      console.error(error);
      alert("Error al guardar el inmueble. Revisa los campos.");
    }
  });
}

async function eliminarInmueble(id, titulo) {
  if (!modoAdminActivo) return;
  if (!confirm(`¿Eliminar "${titulo}"?`)) return;
  try {
    const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await cargarPropiedades();
  } catch (error) {
    console.error(error);
    alert("No se pudo eliminar el inmueble.");
  }
}

// --- COLECCIÓN 2: visitas_agendadas ---
function poblarSelectInmuebles() {
  if (!selectInmuebleVisita) return;
  selectInmuebleVisita.innerHTML = `<option value="">Selecciona un inmueble...</option>`;
  todosLosRegistros.forEach((inm) => {
    const opt = document.createElement("option");
    opt.value = inm.id;
    opt.textContent = `${inm.titulo_anuncio} (${inm.zona_ciudad})`;
    selectInmuebleVisita.appendChild(opt);
  });
}

async function cargarVisitas() {
  if (!listaVisitas) return;
  try {
    const res = await fetch(API_VISITAS_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const visitas = await res.json();
    listaVisitas.innerHTML = "";
    if (visitas.length === 0) {
      listaVisitas.innerHTML = `<li>Sin visitas agendadas aún.</li>`;
      return;
    }
    visitas.forEach((v) => {
      const li = document.createElement("li");
      li.innerHTML = `
        <span>${v.interesado} — ${v.titulo_inmueble || v.inmueble_id} (${v.fecha_visita})</span>
        <button type="button" class="btn-eliminar-visita">Eliminar</button>
      `;
      li.querySelector(".btn-eliminar-visita").addEventListener("click", () => {
        eliminarVisita(v.id, v.interesado);
      });
      listaVisitas.appendChild(li);
    });
  } catch (error) {
    console.error(error);
  }
}

async function eliminarVisita(id, interesado) {
  if (!modoAdminActivo) return;
  if (!confirm(`¿Eliminar la visita de "${interesado}"?`)) return;
  try {
    const res = await fetch(`${API_VISITAS_URL}/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await Promise.all([cargarVisitas(), cargarEstadisticas()]);
  } catch (error) {
    console.error(error);
    alert("No se pudo eliminar la visita.");
  }
}

if (formVisita) {
  formVisita.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!modoAdminActivo) return;

    const payload = {
      inmueble_id: selectInmuebleVisita.value,
      interesado: document.getElementById("visita_interesado").value.trim(),
      fecha_visita: document.getElementById("visita_fecha").value,
    };

    try {
      const res = await fetch(API_VISITAS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      formVisita.reset();
      await Promise.all([cargarVisitas(), cargarEstadisticas()]);
    } catch (error) {
      console.error(error);
      alert("No se pudo registrar la visita.");
    }
  });
}

// --- ESTADÍSTICAS ---
async function cargarEstadisticas() {
  try {
    const res = await fetch(API_ESTADISTICAS_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const stats = await res.json();
    const elTotal = document.getElementById("stat-total");
    const elActivos = document.getElementById("stat-activos");
    const elInactivos = document.getElementById("stat-inactivos");
    const elOperaciones = document.getElementById("stat-operaciones");
    if (elTotal) elTotal.textContent = stats.total_catalogo;
    if (elActivos) elActivos.textContent = stats.activos_disponibles;
    if (elInactivos) elInactivos.textContent = stats.inactivos_agotados;
    if (elOperaciones) elOperaciones.textContent = stats.total_operaciones;
  } catch (error) {
    console.error(error);
  }
}

// --- ALIADO EXTERNO: FERRETERÍA "EL CONSTRUCTOR" (SOLO LECTURA) ---
function resolverImagenAliado(url) {
  if (!url) return "https://via.placeholder.com/400x180/FFE4EC/E11D48?text=El+Constructor";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${BASE_ALIADO_URL}${url.startsWith("/") ? url : `/${url}`}`;
}

async function cargarServiciosAliados() {
  const contenedorAliados = document.getElementById("contenedor-aliados");
  const estadoAliados = document.getElementById("estado-aliados");
  if (!contenedorAliados || !estadoAliados) return;

  estadoAliados.style.display = "block";
  estadoAliados.textContent = "Consultando catálogo en vivo de Ferretería El Constructor...";
  contenedorAliados.innerHTML = "";

  try {
    const respuesta = await fetch(API_ALIADO_URL);
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);

    const datosExternos = await respuesta.json();
    const listaAliados = Array.isArray(datosExternos)
      ? datosExternos
      : Array.isArray(datosExternos.data)
      ? datosExternos.data
      : [];

    if (listaAliados.length === 0) {
      estadoAliados.textContent = "El servicio aliado está en línea, pero no tiene registros.";
      return;
    }

    estadoAliados.style.display = "none";
    listaAliados.slice(0, 1000000000000000000000000000000).forEach((item) => {
      const titulo = item.producto || "Herramienta Aliada";
      const detalle = item.marca || "Disponible en alianza";
      const valorNum = Number(item.precio_unitario);
      const valorTexto = !Number.isNaN(valorNum) && item.precio_unitario !== undefined
        ? new Intl.NumberFormat("es-CO", {
            style: "currency",
            currency: "COP",
            maximumFractionDigits: 0,
          }).format(valorNum)
        : "";
      const imagen = resolverImagenAliado(item.imagen_url);

      const tarjeta = document.createElement("article");
      tarjeta.className = "card tarjeta-aliada";
      tarjeta.innerHTML = `
        <div class="card-img-wrapper">
          <span class="etiqueta-origen">Aliado Externo</span>
          <img
            src="${imagen}"
            alt="${titulo}"
            onerror="this.src='https://via.placeholder.com/400x180/FFE4EC/E11D48?text=Sin+Imagen'"
          >
        </div>
        <div class="card-body">
          <span class="card-zone">${detalle}</span>
          <h3 class="card-title">${titulo}</h3>
          ${valorTexto ? `<div class="card-price">${valorTexto}</div>` : ""}
        </div>
      `;
      contenedorAliados.appendChild(tarjeta);
    });
  } catch (error) {
    console.error("Error de interoperabilidad con API aliada:", error);
    estadoAliados.style.display = "block";
    estadoAliados.innerHTML = `No fue posible cargar los servicios aliados en este momento.<br><small>${error.message}</small>`;
  }
}