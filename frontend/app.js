// 1. URL de tu propio servidor Backend en Render (Inmobiliaria "Hogar & Llave" - Grupo 7)
const API_URL = "https://TU-SERVICIO-EN-RENDER.onrender.com/api/propiedades";

// 2. URL pública del servidor Backend del Equipo Aliado (Grupo 2 - Ferretería "El Constructor" - SOLO LECTURA)
const API_ALIADO_URL = "https://proyecto-nube-grupo-2.onrender.com/api/herramientas";
const BASE_ALIADO_URL = "https://proyecto-nube-grupo-2.onrender.com";

let todosLosRegistros = [];
let filtroActual = "todos";
let idInmuebleEditando = null;

// Referencias del DOM
const seccionFormulario = document.getElementById("seccion-formulario");
const seccionCatalogo = document.getElementById("seccion-catalogo");
const formInmueble = document.getElementById("form-inmueble");
const gridPropiedades = document.getElementById("grid-propiedades");
const loader = document.getElementById("loader");
const tituloVista = document.getElementById("titulo-vista");
const contadorRegistros = document.getElementById("contador-registros");

const tituloFormulario = document.getElementById("titulo-formulario");
const subtituloFormulario = document.getElementById("subtitulo-formulario");
const btnGuardar = document.getElementById("btn-guardar");
const btnAbrirFormulario = document.getElementById("btn-abrir-formulario");
const btnCancelar = document.getElementById("btn-cancelar");
const botonesFiltro = document.querySelectorAll(".nav-btn[data-filtro]");

// Inicialización al cargar la página
document.addEventListener("DOMContentLoaded", () => {
  ocultarYBloquearFormulario();
  cargarPropiedades();
  cargarServiciosAliados();

  const btnRecargarAliados = document.getElementById("btn-recargar-aliados");
  if (btnRecargarAliados) {
    btnRecargarAliados.addEventListener("click", cargarServiciosAliados);
  }
});

// Bloquear/ocultar formulario y resetear modo edición
function ocultarYBloquearFormulario() {
  idInmuebleEditando = null;
  seccionFormulario.classList.add("oculto");
  seccionFormulario.setAttribute("aria-hidden", "true");
  seccionCatalogo.classList.remove("oculto");

  const campos = formInmueble.querySelectorAll("input, select, button");
  campos.forEach((campo) => (campo.disabled = true));
  formInmueble.reset();

  tituloFormulario.textContent = "Publicar Nuevo Inmueble";
  subtituloFormulario.textContent = "Registra una propiedad en el catálogo de Hogar & Llave";
  btnGuardar.textContent = "Guardar Propiedad";
}

// Mostrar/habilitar formulario (para crear o editar)
function mostrarYHabilitarFormulario(inmueble = null) {
  seccionFormulario.classList.remove("oculto");
  seccionFormulario.setAttribute("aria-hidden", "false");
  seccionCatalogo.classList.add("oculto");

  const campos = formInmueble.querySelectorAll("input, select, button");
  campos.forEach((campo) => (campo.disabled = false));

  if (inmueble) {
    idInmuebleEditando = inmueble.id;
    tituloFormulario.textContent = "Editar Inmueble";
    subtituloFormulario.textContent = `Modificando: ${inmueble.titulo_anuncio}`;
    btnGuardar.textContent = "Actualizar Propiedad";

    document.getElementById("titulo_anuncio").value = inmueble.titulo_anuncio;
    document.getElementById("zona_ciudad").value = inmueble.zona_ciudad;
    document.getElementById("canon_arriendo").value = inmueble.canon_arriendo;
    document.getElementById("disponible").value = String(inmueble.disponible);
    document.getElementById("imagen-url").value = inmueble.imagen_url;
  } else {
    idInmuebleEditando = null;
    tituloFormulario.textContent = "Publicar Nuevo Inmueble";
    subtituloFormulario.textContent = "Registra una propiedad en el catálogo de Hogar & Llave";
    btnGuardar.textContent = "Guardar Propiedad";
    formInmueble.reset();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

btnAbrirFormulario.addEventListener("click", () => {
  mostrarYHabilitarFormulario();
});

btnCancelar.addEventListener("click", () => {
  ocultarYBloquearFormulario();
});

// Obtener propiedades propias desde FastAPI (GET)
async function cargarPropiedades() {
  loader.style.display = "block";
  try {
    const respuesta = await fetch(API_URL);
    if (!respuesta.ok) throw new Error("Error al consultar la API");
    todosLosRegistros = await respuesta.json();
    aplicarFiltro(filtroActual);
  } catch (error) {
    console.error(error);
    gridPropiedades.innerHTML = `<p style="color:#E11D48; font-weight:bold;">No se pudo conectar con el servidor en Render. Verifica que el backend esté activo.</p>`;
  } finally {
    loader.style.display = "none";
  }
}

// Filtros dinámicos en el Navbar
botonesFiltro.forEach((boton) => {
  boton.addEventListener("click", () => {
    ocultarYBloquearFormulario();

    botonesFiltro.forEach((b) => b.classList.remove("active"));
    boton.classList.add("active");

    filtroActual = boton.dataset.filtro;
    aplicarFiltro(filtroActual);
  });
});

function aplicarFiltro(filtro) {
  let filtrados = [];

  if (filtro === "todos") {
    filtrados = todosLosRegistros;
    tituloVista.textContent = "Portafolio Completo";
  } else if (filtro === "disponibles") {
    filtrados = todosLosRegistros.filter((item) => item.disponible === true);
    tituloVista.textContent = "Inmuebles Disponibles";
  } else if (filtro === "arrendados") {
    filtrados = todosLosRegistros.filter((item) => item.disponible === false);
    tituloVista.textContent = "Inmuebles Arrendados";
  }

  renderizarTarjetas(filtrados);
}

// Renderizado de tarjetas propias CON botones Editar, Cambiar Estado y Eliminar
function renderizarTarjetas(lista) {
  contadorRegistros.textContent = `${lista.length} ${lista.length === 1 ? "propiedad" : "propiedades"}`;
  gridPropiedades.innerHTML = "";

  if (lista.length === 0) {
    gridPropiedades.innerHTML = `<p>No hay inmuebles registrados en esta categoría.</p>`;
    return;
  }

  lista.forEach((item) => {
    const precioFormateado = new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      maximumFractionDigits: 0,
    }).format(item.canon_arriendo);

    const estadoTexto = item.disponible ? "Disponible" : "Arrendado";
    const estadoClase = item.disponible ? "estado-disponible" : "estado-arrendado";
    const textoBotonEstado = item.disponible ? "Marcar Arrendado" : "Marcar Disponible";

    const tarjeta = document.createElement("article");
    tarjeta.className = "card";
    tarjeta.innerHTML = `
      <div class="card-img-wrapper">
        <img 
          src="${item.imagen_url}" 
          alt="${item.titulo_anuncio}" 
          onerror="this.src='https://via.placeholder.com/400x180/FFE4EC/E11D48?text=Hogar+%26+Llave'"
        >
        <span class="estado-badge ${estadoClase}">${estadoTexto}</span>
      </div>
      <div class="card-body">
        <span class="card-zone">${item.zona_ciudad}</span>
        <h3 class="card-title">${item.titulo_anuncio}</h3>
        <div class="card-price">${precioFormateado} <span>/ mes</span></div>
        <div class="card-actions">
          <button type="button" class="btn-card btn-editar" data-id="${item.id}">Editar</button>
          <button type="button" class="btn-card btn-estado" data-id="${item.id}" data-estado="${!item.disponible}">${textoBotonEstado}</button>
          <button type="button" class="btn-card btn-eliminar" data-id="${item.id}">Eliminar</button>
        </div>
      </div>
    `;

    tarjeta.querySelector(".btn-editar").addEventListener("click", () => {
      mostrarYHabilitarFormulario(item);
    });

    tarjeta.querySelector(".btn-estado").addEventListener("click", () => {
      cambiarEstadoInmueble(item.id, !item.disponible);
    });

    tarjeta.querySelector(".btn-eliminar").addEventListener("click", () => {
      eliminarInmueble(item.id, item.titulo_anuncio);
    });

    gridPropiedades.appendChild(tarjeta);
  });
}

// Guardar nuevo inmueble (POST) o actualizar existente (PUT)
formInmueble.addEventListener("submit", async (e) => {
  e.preventDefault();

  const datosInmueble = {
    titulo_anuncio: document.getElementById("titulo_anuncio").value.trim(),
    zona_ciudad: document.getElementById("zona_ciudad").value.trim(),
    canon_arriendo: parseFloat(document.getElementById("canon_arriendo").value),
    disponible: document.getElementById("disponible").value === "true",
    imagen_url: document.getElementById("imagen-url").value.trim(),
  };

  const esEdicion = Boolean(idInmuebleEditando);
  const urlDestino = esEdicion ? `${API_URL}/${idInmuebleEditando}` : API_URL;
  const metodoHttp = esEdicion ? "PUT" : "POST";

  try {
    const respuesta = await fetch(urlDestino, {
      method: metodoHttp,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datosInmueble),
    });

    if (!respuesta.ok) {
      throw new Error(esEdicion ? "Error al actualizar el inmueble" : "Error al registrar el inmueble");
    }

    ocultarYBloquearFormulario();
    await cargarPropiedades();
  } catch (error) {
    console.error(error);
    alert("Hubo un error al guardar los cambios del inmueble. Revisa los datos.");
  }
});

// Cambiar estado rápido Disponible / Arrendado (PATCH)
async function cambiarEstadoInmueble(id, nuevoEstado) {
  try {
    const respuesta = await fetch(`${API_URL}/${id}/estado?disponible=${nuevoEstado}`, {
      method: "PATCH",
    });
    if (!respuesta.ok) throw new Error("Error al cambiar el estado");
    await cargarPropiedades();
  } catch (error) {
    console.error(error);
    alert("No se pudo actualizar el estado del inmueble.");
  }
}

// Eliminar inmueble propio (DELETE)
async function eliminarInmueble(id, titulo) {
  const confirmado = confirm(`¿Seguro que deseas eliminar el inmueble "${titulo}"?`);
  if (!confirmado) return;

  try {
    const respuesta = await fetch(`${API_URL}/${id}`, {
      method: "DELETE",
    });
    if (!respuesta.ok) throw new Error("Error al eliminar el inmueble");
    await cargarPropiedades();
  } catch (error) {
    console.error(error);
    alert("No se pudo eliminar el inmueble.");
  }
}

// Resolver URL de imagen del aliado (soporta URL completa o ruta relativa como /uploads/...)
function resolverImagenAliado(url) {
  if (!url) return "https://via.placeholder.com/400x180/FFE4EC/E11D48?text=El+Constructor";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  const rutaLimpia = url.startsWith("/") ? url : `/${url}`;
  return `${BASE_ALIADO_URL}${rutaLimpia}`;
}

// Consumo de API externa (Ferretería "El Constructor" - Grupo 2) — ESTRICTAMENTE SOLO LECTURA
async function cargarServiciosAliados() {
  const contenedorAliados = document.getElementById("contenedor-aliados");
  const estadoAliados = document.getElementById("estado-aliados");
  if (!contenedorAliados || !estadoAliados) return;

  estadoAliados.style.display = "block";
  estadoAliados.textContent = "Consultando catálogo en vivo de Ferretería El Constructor...";
  contenedorAliados.innerHTML = "";

  try {
    const respuesta = await fetch(API_ALIADO_URL);
    if (!respuesta.ok) {
      throw new Error(`El servidor aliado respondió con estado HTTP ${respuesta.status}`);
    }

    const datosExternos = await respuesta.json();
    const listaAliados = Array.isArray(datosExternos)
      ? datosExternos
      : Array.isArray(datosExternos.data)
      ? datosExternos.data
      : [];

    if (listaAliados.length === 0) {
      estadoAliados.textContent = "El servicio aliado está en línea, pero aún no tiene herramientas publicadas.";
      return;
    }

    estadoAliados.style.display = "none";
    const muestraAliados = listaAliados.slice(0, 4);

    muestraAliados.forEach((item) => {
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
    estadoAliados.innerHTML = `
      No fue posible cargar los servicios aliados en este momento (el servidor externo puede estar iniciando o fuera de línea).
      <br><small>Detalle técnico: ${error.message}</small>
    `;
  }
}