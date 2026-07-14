const API_URL = "https://emotia-backend-6.onrender.com";

let analitica = [];
let graficoEmociones = null;
let graficoBarras = null;

document.addEventListener("DOMContentLoaded", () => {
    cargarAnalitica();

    const buscador = document.getElementById("buscarAnalitica");

    if (buscador) {
        buscador.addEventListener("input", filtrarAnalitica);
    }
});

async function cargarAnalitica() {
    mostrarEstadoCarga();

    try {
        const response = await fetch(
            `${API_URL}/api/analitica-ia/listar`,
            {
                method: "GET",
                headers: {
                    "Accept": "application/json"
                }
            }
        );

        if (!response.ok) {
            throw new Error(
                `Error al obtener analítica. Código HTTP: ${response.status}`
            );
        }

        const datos = await response.json();

        analitica = Array.isArray(datos) ? datos : [];

        mostrarAnalitica(analitica);
        limpiarAlerta();

    } catch (error) {
        console.error("Error al cargar analítica:", error);

        analitica = [];

        document.getElementById("tablaAnalitica").innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-danger py-4">
                    <i class="bi bi-exclamation-circle fs-3 d-block mb-2"></i>
                    Error al cargar la analítica IA.
                </td>
            </tr>
        `;

        actualizarTarjetasVacias();
        destruirGraficos();

        mostrarAlerta(
            "No se pudo obtener la información de analítica IA.",
            "danger"
        );
    }
}

function mostrarAnalitica(lista) {
    const listaSegura = Array.isArray(lista) ? lista : [];

    mostrarTabla(listaSegura);

    const conteoCompleto = contarEmociones(listaSegura);
    const conteoGraficos = excluirEmocionesInvalidas(conteoCompleto);

    actualizarTarjetas(
        listaSegura,
        conteoCompleto,
        conteoGraficos
    );

    crearGraficos(conteoGraficos);
}

function mostrarTabla(lista) {
    const tabla = document.getElementById("tablaAnalitica");

    if (!tabla) {
        return;
    }

    if (lista.length === 0) {
        tabla.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted py-4">
                    <i class="bi bi-inbox fs-3 d-block mb-2"></i>
                    No existen registros.
                </td>
            </tr>
        `;

        document.getElementById("totalRegistrosTabla").textContent = "0";
        return;
    }

    let html = "";

    lista.forEach(a => {
        const emocion = obtenerEmocion(a);
        const idRespuesta = obtenerIdRespuesta(a);
        const claseBadge = obtenerClaseBadge(emocion);

        html += `
            <tr>
                <td>${escaparHTML(a.id ?? "N/A")}</td>

                <td>${escaparHTML(idRespuesta)}</td>

                <td>
                    <span class="badge ${claseBadge}">
                        ${escaparHTML(emocion)}
                    </span>
                </td>

                <td>
                    <small>
                        ${escaparHTML(
                            formatearProbabilidades(a.probabilidades)
                        )}
                    </small>
                </td>

                <td>
                    ${escaparHTML(
                        formatearTimestamp(a.timestampVideo)
                    )}
                </td>
            </tr>
        `;
    });

    tabla.innerHTML = html;

    document.getElementById(
        "totalRegistrosTabla"
    ).textContent = lista.length;
}

function contarEmociones(lista) {
    const conteo = {};

    lista.forEach(a => {
        const emocion = normalizarNombreEmocion(
            obtenerEmocion(a)
        );

        conteo[emocion] = (conteo[emocion] || 0) + 1;
    });

    return conteo;
}

function excluirEmocionesInvalidas(conteo) {
    const resultado = {};

    Object.entries(conteo).forEach(([emocion, cantidad]) => {
        if (esEmocionValida(emocion)) {
            resultado[emocion] = cantidad;
        }
    });

    return resultado;
}

function actualizarTarjetas(
    lista,
    conteoCompleto,
    conteoValido
) {
    document.getElementById(
        "totalAnalisis"
    ).textContent = lista.length;

    document.getElementById(
        "totalNeutral"
    ).textContent = obtenerCantidadEmocion(
        conteoCompleto,
        "Neutral"
    );

    document.getElementById(
        "totalTristeza"
    ).textContent = obtenerCantidadEmocion(
        conteoCompleto,
        "Tristeza"
    );

    const emocionPredominante =
        obtenerEmocionPredominante(conteoValido);

    document.getElementById(
        "emocionTop"
    ).textContent = emocionPredominante;
}

function obtenerEmocionPredominante(conteo) {
    const emociones = Object.entries(conteo);

    if (emociones.length === 0) {
        return "Sin datos";
    }

    emociones.sort((a, b) => b[1] - a[1]);

    return emociones[0][0];
}

function obtenerCantidadEmocion(conteo, emocionBuscada) {
    const emocionNormalizada =
        normalizarNombreEmocion(emocionBuscada);

    return conteo[emocionNormalizada] || 0;
}

function crearGraficos(conteo) {
    destruirGraficos();

    const etiquetas = Object.keys(conteo);
    const cantidades = Object.values(conteo);

    const canvasCircular =
        document.getElementById("graficoEmociones");

    const canvasBarras =
        document.getElementById("graficoBarras");

    if (!canvasCircular || !canvasBarras) {
        console.error(
            "No se encontraron los canvas de los gráficos."
        );
        return;
    }

    if (etiquetas.length === 0) {
        mostrarGraficosSinDatos(
            canvasCircular,
            canvasBarras
        );
        return;
    }

    graficoEmociones = new Chart(
        canvasCircular.getContext("2d"),
        {
            type: "doughnut",

            data: {
                labels: etiquetas,

                datasets: [
                    {
                        label: "Cantidad",
                        data: cantidades,

                        backgroundColor: etiquetas.map(
                            obtenerColorEmocion
                        ),

                        borderWidth: 2,
                        borderColor: "#ffffff"
                    }
                ]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom"
                    },

                    tooltip: {
                        callbacks: {
                            label: function (context) {
                                const total = context.dataset.data.reduce(
                                    (suma, valor) => suma + valor,
                                    0
                                );

                                const cantidad = context.raw;

                                const porcentaje = total > 0
                                    ? (
                                        (cantidad / total) * 100
                                    ).toFixed(1)
                                    : "0.0";

                                return `${context.label}: ${cantidad} (${porcentaje}%)`;
                            }
                        }
                    }
                }
            }
        }
    );

    graficoBarras = new Chart(
        canvasBarras.getContext("2d"),
        {
            type: "bar",

            data: {
                labels: etiquetas,

                datasets: [
                    {
                        label: "Cantidad de detecciones",
                        data: cantidades,

                        backgroundColor: etiquetas.map(
                            obtenerColorEmocion
                        ),

                        borderRadius: 8,
                        borderSkipped: false
                    }
                ]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        display: false
                    }
                },

                scales: {
                    y: {
                        beginAtZero: true,

                        ticks: {
                            precision: 0,
                            stepSize: 1
                        }
                    }
                }
            }
        }
    );
}

function destruirGraficos() {
    if (graficoEmociones) {
        graficoEmociones.destroy();
        graficoEmociones = null;
    }

    if (graficoBarras) {
        graficoBarras.destroy();
        graficoBarras = null;
    }
}

function filtrarAnalitica() {
    const campoBusqueda =
        document.getElementById("buscarAnalitica");

    if (!campoBusqueda) {
        return;
    }

    const texto = campoBusqueda.value
        .trim()
        .toLowerCase();

    const filtrados = analitica.filter(a => {
        const emocion = obtenerEmocion(a)
            .toLowerCase();

        const id = String(a.id ?? "")
            .toLowerCase();

        const idRespuesta = String(
            obtenerIdRespuesta(a)
        ).toLowerCase();

        return emocion.includes(texto) ||
               id.includes(texto) ||
               idRespuesta.includes(texto);
    });

    mostrarAnalitica(filtrados);
}

function obtenerEmocion(a) {
    const emocion =
        a?.emociondetectada ??
        a?.emocionDetectada ??
        a?.emocion_detectada ??
        "";

    const valor = String(emocion).trim();

    if (
        valor === "" ||
        valor.toLowerCase() === "null" ||
        valor.toLowerCase() === "undefined"
    ) {
        return "No detectado";
    }

    return normalizarNombreEmocion(valor);
}

function obtenerIdRespuesta(a) {
    return (
        a?.idrespuesta?.idrespuesta ??
        a?.idrespuesta?.idRespuesta ??
        a?.idRespuesta?.idrespuesta ??
        a?.idRespuesta?.idRespuesta ??
        a?.idRespuesta ??
        "N/A"
    );
}

function normalizarNombreEmocion(emocion) {
    const valor = String(emocion || "")
        .trim()
        .toLowerCase();

    const nombres = {
        neutral: "Neutral",
        tristeza: "Tristeza",
        triste: "Tristeza",
        felicidad: "Felicidad",
        feliz: "Felicidad",
        enojo: "Enojo",
        enojado: "Enojo",
        sorpresa: "Sorpresa",
        sorprendido: "Sorpresa",
        miedo: "Miedo",
        temor: "Miedo",
        disgust: "Disgusto",
        disgusto: "Disgusto",
        "no detectado": "No detectado",
        "sin dato": "No detectado",
        "sin detectar": "No detectado"
    };

    return nombres[valor] ||
        valor.charAt(0).toUpperCase() +
        valor.slice(1);
}

function esEmocionValida(emocion) {
    const valor = String(emocion || "")
        .trim()
        .toLowerCase();

    const invalidas = [
        "",
        "no detectado",
        "sin dato",
        "sin detectar",
        "null",
        "undefined",
        "n/a"
    ];

    return !invalidas.includes(valor);
}

function obtenerClaseBadge(emocion) {
    const valor = String(emocion || "")
        .toLowerCase();

    const clases = {
        neutral: "bg-primary",
        tristeza: "bg-danger",
        felicidad: "bg-success",
        enojo: "bg-warning text-dark",
        sorpresa: "bg-info text-dark",
        miedo: "bg-secondary",
        disgusto: "bg-dark",
        "no detectado": "bg-secondary"
    };

    return clases[valor] || "bg-primary";
}

function obtenerColorEmocion(emocion) {
    const valor = String(emocion || "")
        .toLowerCase();

    const colores = {
        neutral: "#4f46e5",
        tristeza: "#ef4444",
        felicidad: "#22c55e",
        enojo: "#f59e0b",
        sorpresa: "#06b6d4",
        miedo: "#64748b",
        disgusto: "#374151"
    };

    return colores[valor] || "#8b5cf6";
}

function formatearProbabilidades(probabilidades) {
    if (!probabilidades) {
        return "Sin probabilidades";
    }

    let datos = probabilidades;

    if (typeof probabilidades === "string") {
        try {
            datos = JSON.parse(probabilidades);
        } catch (error) {
            return probabilidades;
        }
    }

    if (
        typeof datos !== "object" ||
        Array.isArray(datos)
    ) {
        return String(datos);
    }

    const entradas = Object.entries(datos);

    if (entradas.length === 0) {
        return "Sin probabilidades";
    }

    return entradas
        .map(([emocion, valor]) => {
            const numero = Number(valor);

            const porcentaje = Number.isFinite(numero)
                ? numero <= 1
                    ? numero * 100
                    : numero
                : 0;

            return `${normalizarNombreEmocion(emocion)}: ${porcentaje.toFixed(1)}%`;
        })
        .join(" | ");
}

function formatearTimestamp(timestamp) {
    if (
        timestamp === null ||
        timestamp === undefined ||
        timestamp === ""
    ) {
        return "Sin timestamp";
    }

    return timestamp;
}

function mostrarEstadoCarga() {
    const tabla = document.getElementById("tablaAnalitica");

    if (tabla) {
        tabla.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted py-4">
                    <div
                        class="spinner-border text-primary mb-2"
                        role="status"
                    ></div>

                    <div>Cargando analítica...</div>
                </td>
            </tr>
        `;
    }
}

function actualizarTarjetasVacias() {
    document.getElementById("totalAnalisis").textContent = "0";
    document.getElementById("emocionTop").textContent = "Sin datos";
    document.getElementById("totalNeutral").textContent = "0";
    document.getElementById("totalTristeza").textContent = "0";
    document.getElementById("totalRegistrosTabla").textContent = "0";
}

function mostrarGraficosSinDatos(
    canvasCircular,
    canvasBarras
) {
    const contextoCircular =
        canvasCircular.getContext("2d");

    const contextoBarras =
        canvasBarras.getContext("2d");

    contextoCircular.clearRect(
        0,
        0,
        canvasCircular.width,
        canvasCircular.height
    );

    contextoBarras.clearRect(
        0,
        0,
        canvasBarras.width,
        canvasBarras.height
    );

    contextoCircular.font = "16px Arial";
    contextoCircular.textAlign = "center";
    contextoCircular.fillStyle = "#6c757d";
    contextoCircular.fillText(
        "No hay emociones detectadas",
        canvasCircular.width / 2,
        canvasCircular.height / 2
    );

    contextoBarras.font = "16px Arial";
    contextoBarras.textAlign = "center";
    contextoBarras.fillStyle = "#6c757d";
    contextoBarras.fillText(
        "No hay emociones detectadas",
        canvasBarras.width / 2,
        canvasBarras.height / 2
    );
}

function mostrarAlerta(mensaje, tipo) {
    const contenedor =
        document.getElementById("alertaAnalitica");

    if (!contenedor) {
        return;
    }

    contenedor.innerHTML = `
        <div
            class="alert alert-${tipo} alert-dismissible fade show"
            role="alert"
        >
            ${escaparHTML(mensaje)}

            <button
                type="button"
                class="btn-close"
                data-bs-dismiss="alert"
            ></button>
        </div>
    `;
}

function limpiarAlerta() {
    const contenedor =
        document.getElementById("alertaAnalitica");

    if (contenedor) {
        contenedor.innerHTML = "";
    }
}

function escaparHTML(valor) {
    const elemento = document.createElement("div");
    elemento.textContent = valor ?? "";
    return elemento.innerHTML;
}