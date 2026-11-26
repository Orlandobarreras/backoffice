const listaProyectos = document.getElementById("lista-proyectos");
const panelForm = document.getElementById("panel-formulario");
const formProyecto = document.getElementById("proyecto-form");
const tituloForm = document.getElementById("formulario-titulo");
const btnNuevo = document.getElementById("btn-nuevo-proyecto");
const btnCancelar = document.getElementById("btn-cancelar-proyecto");
const btnGuardar = document.getElementById("btn-guardar-proyecto");

let proyectos = [];
let idEditando = null; 
let proyectoOriginal = null; 

async function pedir(ruta, opciones = {}) {
  const headers = { "auth-token": localStorage.getItem(TOKEN_KEY) };
  if (opciones.body) headers["Content-Type"] = "application/json";

  const response = await fetch(API_BASE + ruta, { ...opciones, headers });
  if (response.status === 401 || response.status === 403) {
    cerrarSesion();
    return null;
  }
  return response;
}

function crear(etiqueta, texto = "") {
  const elemento = document.createElement(etiqueta);
  elemento.textContent = texto;
  return elemento;
}

function urlSegura(texto) {
  try {
    const url = new URL(texto);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function tecnologiasDe(proyecto) {
  if (Array.isArray(proyecto.technologies)) return proyecto.technologies;
  return proyecto.technologies ? [proyecto.technologies] : [];
}

function usuarioGuardado() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY)) || {};
  } catch {
    return {};
  }
}

function obtenerUserId() {
  const usuario = usuarioGuardado();
  if (usuario.id || usuario._id) return usuario.id || usuario._id;

  try {
    const base64 = localStorage.getItem(TOKEN_KEY).split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const datos = JSON.parse(atob(base64));
    const id = datos._id || datos.id || datos.userId;
    if (id) return id;
  } catch {
  }

  return proyectos.length ? proyectos[0].userId : null;
}

async function cargarProyectos() {
  mostrarFilaVacia("Cargando proyectos...");
  try {
    const response = await pedir("/projects");
    if (!response) return;
    if (!response.ok) throw new Error("Error al obtener proyectos");

    const data = await response.json();
    proyectos = Array.isArray(data) ? data : data.data || data.projects || [];
    mostrarProyectos();
  } catch (error) {
    console.error(error);
    mostrarFilaVacia("No se pudieron cargar los proyectos.");
  }
}

function mostrarFilaVacia(texto) {
  const fila = crear("tr");
  const celda = crear("td", texto);
  celda.colSpan = 5;
  celda.className = "celda-vacia";
  fila.appendChild(celda);
  listaProyectos.replaceChildren(fila);
}

function mostrarProyectos() {
  if (!proyectos.length) {
    mostrarFilaVacia("Aún no tienes proyectos. ¡Agrega el primero!");
    return;
  }
  listaProyectos.replaceChildren(...proyectos.map(crearFila));
}

function crearFila(proyecto) {
  const fila = crear("tr");

  const titulo = crear("th", proyecto.title);
  titulo.scope = "row";

  const repoCelda = crear("td");
  const repoUrl = urlSegura(proyecto.repository || "");
  if (repoUrl) {
    const enlace = crear("a", "Ver");
    enlace.href = repoUrl;
    enlace.target = "_blank";
    enlace.rel = "noopener noreferrer";
    enlace.setAttribute("aria-label", "Ver repositorio de " + proyecto.title);
    repoCelda.appendChild(enlace);
  } else {
    repoCelda.textContent = "—";
  }

  const accionesCelda = crear("td");
  const acciones = crear("div");
  acciones.className = "acciones";

  const btnEditar = crear("button", "Actualizar");
  btnEditar.type = "button";
  btnEditar.className = "boton boton-chico boton-borde btn-editar";
  btnEditar.dataset.id = proyecto._id;

  const btnEliminar = crear("button", "Eliminar");
  btnEliminar.type = "button";
  btnEliminar.className = "boton boton-chico boton-peligro btn-eliminar";
  btnEliminar.dataset.id = proyecto._id;
  btnEliminar.dataset.titulo = proyecto.title;

  acciones.append(btnEditar, btnEliminar);
  accionesCelda.appendChild(acciones);

  fila.append(
    titulo,
    crear("td", proyecto.description),
    crear("td", tecnologiasDe(proyecto).join(", ")),
    repoCelda,
    accionesCelda
  );
  return fila;
}

function abrirFormulario(titulo) {
  tituloForm.textContent = titulo;
  ocultarMensaje("mensaje-formulario");
  panelForm.hidden = false;
  panelForm.scrollIntoView({ behavior: "smooth" });
  document.getElementById("proyecto-titulo").focus();
}

function cerrarFormulario() {
  formProyecto.reset();
  idEditando = null;
  proyectoOriginal = null;
  panelForm.hidden = true;
}

btnNuevo.addEventListener("click", () => {
  formProyecto.reset();
  idEditando = null;
  proyectoOriginal = null;
  abrirFormulario("Agregar nuevo proyecto");
});

btnCancelar.addEventListener("click", cerrarFormulario);

formProyecto.addEventListener("submit", async (e) => {
  e.preventDefault();
  ocultarMensaje("mensaje-formulario");

  const repositorio = document.getElementById("proyecto-repositorio").value.trim();
  const datos = {
    title: document.getElementById("proyecto-titulo").value.trim(),
    description: document.getElementById("proyecto-descripcion").value.trim(),
    technologies: document
      .getElementById("proyecto-tecnologias")
      .value.split(",")
      .map((t) => t.trim())
      .filter((t) => t !== ""),
    images: proyectoOriginal && Array.isArray(proyectoOriginal.images) ? proyectoOriginal.images : [],
  };
  if (repositorio) datos.repository = repositorio;

  const userId = (proyectoOriginal && proyectoOriginal.userId) || obtenerUserId();
  if (userId) datos.userId = userId;

  const ruta = idEditando ? `/projects/${idEditando}` : "/projects";
  const metodo = idEditando ? "PUT" : "POST";
  const textoBoton = btnGuardar.textContent;

  btnGuardar.disabled = true;
  btnGuardar.textContent = "Guardando...";

  try {
    const response = await pedir(ruta, { method: metodo, body: JSON.stringify(datos) });
    if (!response) return;

    if (!response.ok) {
      const error = await leerJSON(response);
      mostrarMensaje(mensajeDeError(error, "Error al guardar el proyecto."), "error", "mensaje-formulario");
      return;
    }

    const mensajeExito = idEditando ? "Proyecto actualizado." : "Proyecto agregado.";
    cerrarFormulario();
    await cargarProyectos();
    mostrarMensaje(mensajeExito, "exito");
  } catch (error) {
    console.error(error);
    mostrarMensaje("No se pudo conectar con la API.", "error", "mensaje-formulario");
  } finally {
    btnGuardar.disabled = false;
    btnGuardar.textContent = textoBoton;
  }
});

listaProyectos.addEventListener("click", async (e) => {
  const btnEditar = e.target.closest(".btn-editar");
  const btnEliminar = e.target.closest(".btn-eliminar");

  if (btnEditar) {
    ocultarMensaje();
    btnEditar.disabled = true;
    try {
      const response = await pedir(`/projects/${btnEditar.dataset.id}`);
      if (!response) return;
      if (!response.ok) {
        mostrarMensaje("No se pudo obtener el proyecto.", "error");
        return;
      }

      const data = await response.json();
      const proyecto = data.data || data;

      idEditando = btnEditar.dataset.id;
      proyectoOriginal = proyecto;
      document.getElementById("proyecto-titulo").value = proyecto.title || "";
      document.getElementById("proyecto-descripcion").value = proyecto.description || "";
      document.getElementById("proyecto-tecnologias").value = tecnologiasDe(proyecto).join(", ");
      document.getElementById("proyecto-repositorio").value = proyecto.repository || "";
      abrirFormulario("Actualizar proyecto");
    } catch (error) {
      console.error(error);
      mostrarMensaje("No se pudo conectar con la API.", "error");
    } finally {
      btnEditar.disabled = false;
    }
  }

  if (btnEliminar) {
    ocultarMensaje();
    if (!confirm(`¿Seguro que deseas eliminar "${btnEliminar.dataset.titulo}"?`)) return;

    btnEliminar.disabled = true;
    try {
      const response = await pedir(`/projects/${btnEliminar.dataset.id}`, { method: "DELETE" });
      if (!response) return;

      if (!response.ok) {
        const error = await leerJSON(response);
        mostrarMensaje(mensajeDeError(error, "Error al eliminar el proyecto."), "error");
        btnEliminar.disabled = false;
        return;
      }

      await cargarProyectos();
      mostrarMensaje("Proyecto eliminado.", "exito");
    } catch (error) {
      console.error(error);
      mostrarMensaje("No se pudo conectar con la API.", "error");
      btnEliminar.disabled = false;
    }
  }
});

if (localStorage.getItem(TOKEN_KEY)) {
  cargarProyectos();
}