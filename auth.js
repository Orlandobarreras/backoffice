const API_BASE = "https://portfolio-api-three-black.vercel.app/api/v1";
const TOKEN_KEY = "authToken";
const USER_KEY = "user";

function mostrarMensaje(texto, tipo = "error", id = "mensaje") {
  const caja = document.getElementById(id);
  if (!caja) return;
  caja.textContent = texto;
  caja.className = `mensaje mensaje-${tipo}`;
  caja.hidden = false;
}

function ocultarMensaje(id = "mensaje") {
  const caja = document.getElementById(id);
  if (caja) caja.hidden = true;
}

async function leerJSON(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

function mensajeDeError(data, porDefecto) {
  const texto = data.message || data.error;
  return typeof texto === "string" ? texto : porDefecto;
}

function protegerVista() {
  if (!localStorage.getItem(TOKEN_KEY)) {
    window.location.replace("index.html");
  }
}

function redirigirSiYaHaySesion() {
  if (localStorage.getItem(TOKEN_KEY)) {
    window.location.replace("home.html");
  }
}

function cerrarSesion() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  window.location.replace("index.html");
}

function inicializarRegistro() {
  const form = document.getElementById("register-form");
  if (!form) return;

  redirigirSiYaHaySesion();
  const boton = form.querySelector('button[type="submit"]');

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    ocultarMensaje();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const itsonId = document.getElementById("itsonId").value.trim();
    const password = document.getElementById("password").value;
    const passwordConfirm = document.getElementById("password-confirm").value;

    if (password !== passwordConfirm) {
      mostrarMensaje("Las contraseñas no coinciden.", "error");
      return;
    }

    boton.disabled = true;
    boton.textContent = "Creando cuenta...";

    try {
      const response = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, itsonId, password }),
      });
      const data = await leerJSON(response);

      if (!response.ok) {
        mostrarMensaje(mensajeDeError(data, "No se pudo completar el registro."), "error");
        return;
      }

      form.reset();
      mostrarMensaje("Cuenta creada con éxito. Redirigiendo al login...", "exito");
      setTimeout(() => window.location.replace("index.html"), 1200);
    } catch (error) {
      mostrarMensaje("Error de conexión con el servidor.", "error");
      console.error(error);
    } finally {
      boton.disabled = false;
      boton.textContent = "Crear cuenta";
    }
  });
}

function inicializarLogin() {
  const form = document.getElementById("login-form");
  if (!form) return;

  redirigirSiYaHaySesion();
  const boton = form.querySelector('button[type="submit"]');

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    ocultarMensaje();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    boton.disabled = true;
    boton.textContent = "Entrando...";

    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await leerJSON(response);

      if (!response.ok) {
        mostrarMensaje(mensajeDeError(data, "Credenciales incorrectas."), "error");
        return;
      }

      if (!data.token) {
        mostrarMensaje("La API no devolvió un token válido.", "error");
        return;
      }

      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user || { email }));
      window.location.replace("home.html");
    } catch (error) {
      mostrarMensaje("Error de conexión con el servidor.", "error");
      console.error(error);
    } finally {
      boton.disabled = false;
      boton.textContent = "Iniciar sesión";
    }
  });
}

function inicializarLogout() {
  const btnLogout = document.getElementById("btn-logout");
  if (btnLogout) btnLogout.addEventListener("click", cerrarSesion);
}

document.addEventListener("DOMContentLoaded", () => {
  if (document.body.dataset.protegida === "true") {
    protegerVista();
    inicializarLogout();
  }
  inicializarLogin();
  inicializarRegistro();
});