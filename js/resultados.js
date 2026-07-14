const API_URL = "https://emotia-backend-6.onrender.com";

let resultados = [];

document.addEventListener("DOMContentLoaded", () => {
    cargarResultados();

    document.getElementById("buscar").addEventListener("input", filtrarResultados);
    document.getElementById("tipoTest").addEventListener("change", filtrarResultados);
    document.getElementById("nivel").addEventListener("change", filtrarResultados);
});

async function cargarResultados() {
    try {
        const response = await fetch(`${API_URL}/api/resultado/admin/resultados`);

        if (!response.ok) {
            throw new Error("Error al obtener resultados");
        }

        resultados = await response.json();
        mostrarResultados(resultados);

    } catch (error) {
        console.error(error);

        document.getElementById("tablaResultados").innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-danger">
                    Error al cargar los resultados.
                </td>
            </tr>
        `;
    }
}

function mostrarResultados(lista) {
    let html = "";

    let phq = 0;
    let gad = 0;
    let dass = 0;

    lista.forEach(r => {
        const idResultado = r.idResultado ?? "";
        const usuario = r.usuario ?? "Sin usuario";
        const tipoTest = r.tipoTest ?? "";
        const puntaje = r.puntaje ?? 0;
        const nivelRiesgo = r.nivelRiesgo ?? "Pendiente";
        const fecha = r.fecha ?? "";

        if (tipoTest.includes("PHQ")) phq++;
        if (tipoTest.includes("GAD")) gad++;
        if (tipoTest.includes("DASS")) dass++;

        let badge = "secondary";

        switch (nivelRiesgo.toUpperCase()) {
            case "LEVE":
                badge = "success";
                break;
            case "MODERADO":
                badge = "warning";
                break;
            case "ALTO":
                badge = "danger";
                break;
            case "SEVERO":
                badge = "danger";
                break;
            default:
                badge = "secondary";
        }

        html += `
            <tr>
                <td>${idResultado}</td>
                <td>${usuario}</td>
                <td>${tipoTest}</td>
                <td>${puntaje}</td>
                <td>
                    <span class="badge bg-${badge}">
                        ${nivelRiesgo}
                    </span>
                </td>
                <td>${fecha}</td>
                <td>
                    <button
                        class="btn btn-outline-primary btn-sm"
                        onclick="verResultado(${idResultado})">
                        <i class="bi bi-eye-fill"></i>
                    </button>
                </td>
            </tr>
        `;
    });

    if (lista.length === 0) {
        html = `
            <tr>
                <td colspan="7" class="text-center">
                    No existen resultados.
                </td>
            </tr>
        `;
    }

    document.getElementById("tablaResultados").innerHTML = html;
    document.getElementById("lblTotal").innerHTML = lista.length;
    document.getElementById("lblPHQ").innerHTML = phq;
    document.getElementById("lblGAD").innerHTML = gad;
    document.getElementById("lblDASS").innerHTML = dass;
}

function filtrarResultados() {
    const texto = document.getElementById("buscar").value.toLowerCase();
    const tipo = document.getElementById("tipoTest").value;
    const nivel = document.getElementById("nivel").value;

    const filtrados = resultados.filter(r => {
        const usuario = (r.usuario ?? "").toLowerCase();
        const tipoTest = r.tipoTest ?? "";
        const nivelRiesgo = r.nivelRiesgo ?? "";

        const coincideUsuario = usuario.includes(texto);
        const coincideTipo = tipo === "" || tipoTest.includes(tipo);
        const coincideNivel = nivel === "" || nivelRiesgo.toUpperCase() === nivel.toUpperCase();

        return coincideUsuario && coincideTipo && coincideNivel;
    });

    mostrarResultados(filtrados);
}

function verResultado(id) {
    const resultado = resultados.find(r => r.idResultado === id);

    if (!resultado) {
        alert("No se encontró el resultado");
        return;
    }

    alert(
`Usuario: ${resultado.usuario ?? "Sin usuario"}

Test: ${resultado.tipoTest ?? ""}

Puntaje: ${resultado.puntaje ?? 0}

Nivel: ${resultado.nivelRiesgo ?? "Pendiente"}

Fecha: ${resultado.fecha ?? ""}`
    );
}