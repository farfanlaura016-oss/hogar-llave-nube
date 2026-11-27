// CAMBIA ESTA URL POR LA DE TU BACKEND EN RENDER CUANDO LO DESPLIEGUES
const API_URL = "https://api-hogar-llave-grupo-7.onrender.com/api/propiedades";

let todosLosRegistros = [];
let filtroActual = "todos";

// Referencias del DOM
const seccionFormulario = document.getElementById("seccion-formulario");
const seccionCatalogo = document.getElementById("seccion-catalogo");
const formInmueble = document.getElementById("form-inmueble");
const gridPropiedades = document.getElementById("grid-propiedades");
const loader = document.getElementById("loader");
const tituloVista = document.getElementById("titulo-vista");
const contadorRegistros = document.getElementById("contador-registros");

const btnAbrirFormulario = document.getElementById("btn-abrir-formulario");
const btnCancelar = document.getElementById("btn-cancelar");
const botonesFiltro = document.querySelectorAll(".nav-btn[data-filtro]");

// 1. INICIALIZACIÓN AL CARGAR LA PÁGINA (Formulario bloqueado y oculto)
document.addEventListener("DOMContentLoaded", () => {
  ocultarYBloquearFormulario();
  cargarPropiedades();
});

// Función para bloquear/ocultar formulario (Requerimiento 3)
function ocultarYBloquearFormulario() {
  seccionFormulario.classList.add("oculto");
  seccionFormulario.setAttribute("aria-hidden", "true");
  seccionCatalogo.classList.remove("oculto");

  const campos = formInmueble.querySelectorAll("input, select, button");
  campos.forEach((campo) => (campo.disabled = true));
  formInmueble.reset();
}

// Función para mostrar/habilitar formulario (Requerimiento 3)
function mostrarYHabilitarFormulario() {
  seccionFormulario.classList.remove("oculto");
  seccionFormulario.setAttribute("aria-hidden", "false");
  seccionCatalogo.classList.add("oculto");

  const campos = formInmueble.querySelectorAll("input, select, button");
  campos.forEach((campo) => (campo.disabled = false));
}

// Eventos de control de vista del formulario
btnAbrirFormulario.addEventListener("click", () => {
  mostrarYHabilitarFormulario();
});

btnCancelar.addEventListener("click", () => {
  ocultarYBloquearFormulario();
});

// 2. OBTENER PROPIEDADES DESDE FASTAPI (GET)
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

// 3. FILTROS DINÁMICOS EN EL NAVBAR (Requerimiento 2)
botonesFiltro.forEach((boton) => {
  boton.addEventListener("click", () => {
    // Si estaba abierto el formulario, volver al catálogo
    ocultarYBloquearFormulario();

    // Actualizar clase .active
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

// 4. RENDERIZADO DE TARJETAS CON FALLBACK DE IMAGEN (Requerimiento 1)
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
      </div>
    `;
    gridPropiedades.appendChild(tarjeta);
  });
}

// 5. GUARDAR NUEVO INMUEBLE (POST) Y VOLVER AL CATÁLOGO
formInmueble.addEventListener("submit", async (e) => {
  e.preventDefault();

  const nuevoInmueble = {
    titulo_anuncio: document.getElementById("titulo_anuncio").value.trim(),
    zona_ciudad: document.getElementById("zona_ciudad").value.trim(),
    canon_arriendo: parseFloat(document.getElementById("canon_arriendo").value),
    disponible: document.getElementById("disponible").value === "true",
    imagen_url: document.getElementById("imagen-url").value.trim(),
  };

  try {
    const respuesta = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nuevoInmueble),
    });

    if (!respuesta.ok) throw new Error("Error al registrar el inmueble");

    ocultarYBloquearFormulario();
    await cargarPropiedades();
  } catch (error) {
    console.error(error);
    alert("Hubo un error al guardar el inmueble. Revisa los datos.");
  }
});