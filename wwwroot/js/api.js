/*
  api.js — ÚNICO archivo que habla con los datos.
  Persona 2: obtenerEmpleados, buscarEmpleados, obtenerEmpleado, actualizarEmpleado.
  Persona 3: crearEmpleado y eliminarEmpleado.
  Persona 4: configuración, manejo general de errores y estructura de este archivo.

  Para pasar a la API real solo cambia USE_MOCK a false (y ajusta BASE_URL).
  Los nombres de las funciones públicas NO cambian, así empleados.js no se toca.
*/

/* ================= CONFIGURACIÓN (Persona 4) ================= */

const USE_MOCK = true;          // true = localStorage | false = API real
const BASE_URL = "/api";        // misma máquina que sirve la web. Si la API está en otro puerto: "https://localhost:7001/api"
const SIMULAR_FALLO = false;    // true = todas las llamadas fallan (para probar los avisos de error)
const RETARDO_MOCK_MS = 250;

const CLAVE_EMPLEADOS = "nomina_empleados";

const EMPLEADOS_INICIALES = [
    { id: 1, cedula: "8-123-456", nombre: "Ana", apellido: "Rodríguez", departamento: "Contabilidad", cargo: "Contadora", salario: 1250.00, ingreso: "2021-03-15" },
    { id: 2, cedula: "8-234-567", nombre: "Luis", apellido: "Gómez", departamento: "Recursos Humanos", cargo: "Analista de nómina", salario: 1100.00, ingreso: "2022-01-10" },
    { id: 3, cedula: "4-765-210", nombre: "María", apellido: "Pérez", departamento: "Ventas", cargo: "Ejecutiva de ventas", salario: 980.50, ingreso: "2020-08-03" },
    { id: 4, cedula: "PE-12-345", nombre: "Carlos", apellido: "Mendoza", departamento: "Tecnología", cargo: "Desarrollador", salario: 1800.00, ingreso: "2019-11-21" },
    { id: 5, cedula: "9-456-789", nombre: "Lucía", apellido: "Castillo", departamento: "Tecnología", cargo: "Soporte técnico", salario: 900.00, ingreso: "2023-05-02" },
    { id: 6, cedula: "2-345-678", nombre: "Jorge", apellido: "Batista", departamento: "Almacén", cargo: "Jefe de almacén", salario: 1050.00, ingreso: "2018-06-18" },
    { id: 7, cedula: "8-890-123", nombre: "Daniela", apellido: "Ortega", departamento: "Ventas", cargo: "Gerente de ventas", salario: 2100.00, ingreso: "2017-02-27" },
    { id: 8, cedula: "6-111-222", nombre: "Andrés", apellido: "Herrera", departamento: "Contabilidad", cargo: "Asistente contable", salario: 800.00, ingreso: "2024-09-09" }
];

/* ================= MANEJO GENERAL DE ERRORES (Persona 4) ================= */

class ApiError extends Error {
    constructor(mensaje, estado = 0) {
        super(mensaje);
        this.name = "ApiError";
        this.estado = estado;
    }
}

// Convierte cualquier fallo en un mensaje claro para el usuario.
function mensajePorEstado(estado, mensajeServidor) {
    if (mensajeServidor) return mensajeServidor;
    switch (estado) {
        case 400: return "Los datos enviados no son válidos.";
        case 401: return "Tu sesión expiró. Inicia sesión de nuevo.";
        case 403: return "No tienes permiso para realizar esta acción.";
        case 404: return "El registro ya no existe.";
        case 409: return "Ya existe un registro con esos datos.";
        default:
            return estado >= 500
                ? "Error en el servidor. Intenta más tarde."
                : "No se pudo completar la operación.";
    }
}

/* ================= MODO REAL: fetch centralizado ================= */

async function apiFetch(ruta, opciones = {}) {
    if (SIMULAR_FALLO) throw new ApiError("Fallo simulado para pruebas.", 500);

    let respuesta;
    try {
        respuesta = await fetch(`${BASE_URL}${ruta}`, {
            credentials: "same-origin",
            ...opciones,
            headers: { "Content-Type": "application/json", ...(opciones.headers || {}) }
        });
    } catch {
        throw new ApiError("No hay conexión con el servidor. Revisa tu red e intenta de nuevo.", 0);
    }

    // Sesión vencida o no iniciada: volver al login.
    if (respuesta.status === 401) {
        window.location.replace("/index.html");
        throw new ApiError(mensajePorEstado(401), 401);
    }

    let cuerpo = null;
    const texto = await respuesta.text();
    if (texto) {
        try { cuerpo = JSON.parse(texto); } catch { cuerpo = null; }
    }

    if (!respuesta.ok) {
        const msg = cuerpo && (cuerpo.mensaje || cuerpo.message || cuerpo.title);
        throw new ApiError(mensajePorEstado(respuesta.status, msg), respuesta.status);
    }
    return cuerpo;
}

/* Adaptadores: si la API de DS4 usa otros nombres de campo, se cambian SOLO aquí. */
function deApi(e) { return e; }   // API -> formato de la web
function haciaApi(d) { return d; } // formato de la web -> API

/* ================= MODO SIMULADO: localStorage ================= */

function leerTodos() {
    const guardado = localStorage.getItem(CLAVE_EMPLEADOS);
    if (!guardado) {
        localStorage.setItem(CLAVE_EMPLEADOS, JSON.stringify(EMPLEADOS_INICIALES));
        return [...EMPLEADOS_INICIALES];
    }
    return JSON.parse(guardado);
}

function guardarTodos(lista) {
    localStorage.setItem(CLAVE_EMPLEADOS, JSON.stringify(lista));
}

function simularRed(valor) {
    if (SIMULAR_FALLO) return Promise.reject(new ApiError("Fallo simulado para pruebas.", 500));
    return new Promise(resolver => setTimeout(() => resolver(valor), RETARDO_MOCK_MS));
}

function normalizar(texto) {
    return String(texto).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/* ================= FUNCIONES PÚBLICAS =================
   Cada una elige mock o API real según USE_MOCK. */

/* ---------- PERSONA 2: consultar ---------- */

async function obtenerEmpleados() {
    if (USE_MOCK) return simularRed(leerTodos());
    const datos = await apiFetch("/empleados");
    return (datos || []).map(deApi);
}

async function buscarEmpleados(texto = "", departamento = "") {
    if (USE_MOCK) {
        const t = normalizar(texto.trim());
        const resultado = leerTodos().filter(e => {
            const coincideTexto = !t ||
                normalizar(`${e.nombre} ${e.apellido}`).includes(t) ||
                normalizar(e.cedula).includes(t);
            const coincideDepto = !departamento || e.departamento === departamento;
            return coincideTexto && coincideDepto;
        });
        return simularRed(resultado);
    }
    const params = new URLSearchParams();
    if (texto.trim()) params.set("texto", texto.trim());
    if (departamento) params.set("departamento", departamento);
    const consulta = params.toString();
    const datos = await apiFetch(`/empleados${consulta ? "?" + consulta : ""}`);
    return (datos || []).map(deApi);
}

async function obtenerEmpleado(id) {
    if (USE_MOCK) {
        const empleado = leerTodos().find(e => e.id === Number(id));
        if (!empleado) return Promise.reject(new ApiError("El empleado ya no existe.", 404));
        return simularRed(empleado);
    }
    return deApi(await apiFetch(`/empleados/${encodeURIComponent(id)}`));
}

/* ---------- PERSONA 2: actualizar ---------- */

async function actualizarEmpleado(id, datos) {
    if (USE_MOCK) {
        const lista = leerTodos();
        const indice = lista.findIndex(e => e.id === Number(id));
        if (indice === -1) throw new ApiError("El empleado ya no existe.", 404);

        const cedulaRepetida = lista.some(e => e.id !== Number(id) && e.cedula.toLowerCase() === datos.cedula.toLowerCase());
        if (cedulaRepetida) throw new ApiError("Ya existe otro empleado con esa cédula.", 409);

        lista[indice] = { ...lista[indice], ...datos, id: Number(id) };
        guardarTodos(lista);
        return simularRed(lista[indice]);
    }
    return deApi(await apiFetch(`/empleados/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(haciaApi(datos))
    }));
}

/* ---------- PERSONA 3: crear y eliminar ---------- */

async function crearEmpleado(datos) {
    if (USE_MOCK) {
        const lista = leerTodos();
        const cedulaRepetida = lista.some(e => e.cedula.toLowerCase() === datos.cedula.toLowerCase());
        if (cedulaRepetida) throw new ApiError("Ya existe otro empleado con esa cédula.", 409);

        const id = lista.reduce((mayor, empleado) => Math.max(mayor, empleado.id), Date.now()) + 1;
        const empleado = { ...datos, id };
        lista.push(empleado);
        guardarTodos(lista);
        return simularRed(empleado);
    }
    return deApi(await apiFetch("/empleados", {
        method: "POST",
        body: JSON.stringify(haciaApi(datos))
    }));
}

async function eliminarEmpleado(id) {
    if (USE_MOCK) {
        const lista = leerTodos();
        const indice = lista.findIndex(e => e.id === Number(id));
        if (indice === -1) throw new ApiError("El empleado ya no existe.", 404);

        lista.splice(indice, 1);
        guardarTodos(lista);
        return simularRed();
    }
    await apiFetch(`/empleados/${encodeURIComponent(id)}`, { method: "DELETE" });
}