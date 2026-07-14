const API_URL = "https://emotia-backend-6.onrender.com/api/listar/usuarios";

async function cargarUsuarios() {

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Error al cargar usuarios");
        }

        const usuarios = await response.json();

        let filas = "";

        usuarios.forEach(usuario => {

            filas += `
                <tr>
                    <td>${usuario.idusuarios}</td>
                    <td>${usuario.nombre}</td>
                    <td>${usuario.apellido}</td>
                    <td>${usuario.usuario}</td>
                    <td>${usuario.correo}</td>
                    <td>${usuario.telefono}</td>
                </tr>
            `;

        });

        document.getElementById("tablaUsuarios").innerHTML = filas;

    } catch (error) {

        console.error(error);

    }

}

window.onload = cargarUsuarios;