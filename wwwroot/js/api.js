/*
  api.js — ÚNICO archivo que habla con los datos.
  Ahora usa localStorage como base simulada. Cuando exista la API en C#,
  solo se reemplaza el cuerpo de cada función por un fetch(); el resto del sitio no cambia.

  Persona 2: obtenerEmpleados, buscarEmpleados, obtenerEmpleado, actualizarEmpleado.
  Persona 3: crearEmpleado y eliminarEmpleado.
  Persona 4: manejo general de errores y estructura final de este archivo.
*/

const CLAVE_EMPLEADOS = "nomina_empleados";

const EMPLEADOS_INICIALES = [
  { id: 1, cedula: "8-123-456",  nombre: "Ana",     apellido: "Rodríguez", departamento: "Contabilidad",     cargo: "Contadora",            salario: 1250.00, ingreso: "2021-03-15" },
  { id: 2, cedula: "8-234-567",  nombre: "Luis",    apellido: "Gómez",     departamento: "Recursos Humanos", cargo: "Analista de nómina",   salario: 1100.00, ingreso: "2022-01-10" },
  { id: 3, cedula: "4-765-210",  nombre: "María",   apellido: "Pérez",     departamento: "Ventas",           cargo: "Ejecutiva de ventas",  salario: 980.50,  ingreso: "2020-08-03" },
  { id: 4, cedula: "PE-12-345",  nombre: "Carlos",  apellido: "Mendoza",   departamento: "Tecnología",       cargo: "Desarrollador",        salario: 1800.00, ingreso: "2019-11-21" },
  { id: 5, cedula: "9-456-789",  nombre: "Lucía",   apellido: "Castillo",  departamento: "Tecnología",       cargo: "Soporte técnico",      salario: 900.00,  ingreso: "2023-05-02" },
  { id: 6, cedula: "2-345-678",  nombre: "Jorge",   apellido: "Batista",   departamento: "Almacén",          cargo: "Jefe de almacén",      salario: 1050.00, ingreso: "2018-06-18" },
  { id: 7, cedula: "8-890-123",  nombre: "Daniela", apellido: "Ortega",    departamento: "Ventas",           cargo: "Gerente de ventas",    salario: 2100.00, ingreso: "2017-02-27" },
  { id: 8, cedula: "6-111-222",  nombre: "Andrés",  apellido: "Herrera",   departamento: "Contabilidad",     cargo: "Asistente contable",   salario: 800.00,  ingreso: "2024-09-09" }
];

/* ---------- Utilidades internas (simulan la base de datos) ---------- */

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
  // Imita el tiempo de respuesta de una API real
  return new Promise(resolver => setTimeout(() => resolver(valor), 250));
}

function normalizar(texto) {
  return String(texto).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/* ---------- PERSONA 2: consultar ---------- */

// Futuro: return fetch(`${API_URL}/empleados`).then(r => r.json());
async function obtenerEmpleados() {
  return simularRed(leerTodos());
}

// Futuro: return fetch(`${API_URL}/empleados?texto=...&departamento=...`)
async function buscarEmpleados(texto = "", departamento = "") {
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

// Futuro: return fetch(`${API_URL}/empleados/${id}`).then(r => r.json());
async function obtenerEmpleado(id) {
  const empleado = leerTodos().find(e => e.id === Number(id));
  if (!empleado) throw new Error("El empleado ya no existe.");
  return simularRed(empleado);
}

/* ---------- PERSONA 2: actualizar ---------- */

// Futuro: return fetch(`${API_URL}/empleados/${id}`, { method: "PUT", body: JSON.stringify(datos), ... })
async function actualizarEmpleado(id, datos) {
  const lista = leerTodos();
  const indice = lista.findIndex(e => e.id === Number(id));
  if (indice === -1) throw new Error("El empleado ya no existe.");

  const cedulaRepetida = lista.some(e => e.id !== Number(id) && e.cedula.toLowerCase() === datos.cedula.toLowerCase());
  if (cedulaRepetida) throw new Error("Ya existe otro empleado con esa cédula.");

  lista[indice] = { ...lista[indice], ...datos, id: Number(id) };
  guardarTodos(lista);
  return simularRed(lista[indice]);
}

/* ---------- PERSONA 3: crear y eliminar ---------- */

async function crearEmpleado(datos) {
  const lista = leerTodos();
  const cedulaRepetida = lista.some(e => e.cedula.toLowerCase() === datos.cedula.toLowerCase());
  if (cedulaRepetida) throw new Error("Ya existe otro empleado con esa cédula.");

  const id = lista.reduce((mayor, empleado) => Math.max(mayor, empleado.id), Date.now()) + 1;
  const empleado = { ...datos, id };
  lista.push(empleado);
  guardarTodos(lista);
  return simularRed(empleado);
}

async function eliminarEmpleado(id) {
  const lista = leerTodos();
  const indice = lista.findIndex(e => e.id === Number(id));
  if (indice === -1) throw new Error("El empleado ya no existe.");

  lista.splice(indice, 1);
  guardarTodos(lista);
  return simularRed();
}
