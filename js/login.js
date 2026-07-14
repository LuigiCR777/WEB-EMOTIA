const API_LOGIN =
    "https://emotia-backend-6.onrender.com/api/auth/login";

document.addEventListener("DOMContentLoaded", () => {

    const formulario =
        document.getElementById("formLogin");

    if (!formulario) {
        console.error("No se encontró el formulario.");
        return;
    }

    const adminGuardado =
        localStorage.getItem("admin");

    if (adminGuardado) {
        window.location.href = "dashboard.html";
        return;
    }

    formulario.addEventListener(
        "submit",
        iniciarSesion
    );
});

async function iniciarSesion(event) {

    event.preventDefault();

    const usuario =
        document
            .getElementById("usuario")
            .value
            .trim();

    const contrasena =
        document
            .getElementById("contrasena")
            .value
            .trim();

    if (!usuario || !contrasena) {
        mostrarMensaje(
            "warning",
            "Ingrese el usuario y la contraseña."
        );

        return;
    }

    const boton =
        document.querySelector(
            '#formLogin button[type="submit"]'
        );

    boton.disabled = true;
    boton.textContent = "Validando...";

    try {

        const response = await fetch(
            API_LOGIN,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },

                body: JSON.stringify({
                    usuario: usuario,
                    contrasena: contrasena
                })
            }
        );

        const contentType =
            response.headers.get("content-type");

        let data;

        if (
            contentType &&
            contentType.includes("application/json")
        ) {
            data = await response.json();
        } else {
            const texto =
                await response.text();

            throw new Error(
                texto || "Error al iniciar sesión."
            );
        }

        console.log(
            "Respuesta login:",
            data
        );

        if (!response.ok) {
            throw new Error(
                data.mensaje ||
                "Usuario o contraseña incorrectos."
            );
        }

        const usuarioRespuesta =
            String(data.usuario ?? "")
                .trim()
                .toUpperCase();

        const rol =
            String(data.rol ?? "")
                .trim()
                .toUpperCase();

        console.log(
            "Usuario recibido:",
            usuarioRespuesta
        );

        console.log(
            "Rol recibido:",
            rol
        );

        /*
         * Permite ingresar si:
         *
         * 1. El rol es ADMIN
         * o
         * 2. El usuario autenticado es LUIGI
         */
        if (
            rol !== "ADMIN" &&
            usuarioRespuesta !== "LUIGI"
        ) {
            throw new Error(
                "Este usuario no tiene permisos para ingresar."
            );
        }

        localStorage.setItem(
            "admin",
            JSON.stringify(data)
        );

        window.location.href =
            "dashboard.html";

    } catch (error) {

        console.error(error);

        mostrarMensaje(
            "danger",
            error.message ||
            "No se pudo iniciar sesión."
        );

    } finally {

        boton.disabled = false;
        boton.textContent = "Ingresar";
    }
}

function mostrarMensaje(tipo, texto) {

    document
        .getElementById("mensajeLogin")
        .innerHTML = `
            <div class="alert alert-${tipo}">
                ${escaparHTML(texto)}
            </div>
        `;
}

function escaparHTML(texto) {

    const div =
        document.createElement("div");

    div.textContent =
        String(texto);

    return div.innerHTML;
}