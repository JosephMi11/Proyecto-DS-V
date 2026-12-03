/*
  empleados.js — PERSONA 2: consultar (listado, búsqueda, filtro) y actualizar (editar).
  Persona 3: crear y eliminar.
*/

const cuerpoTabla   = document.getElementById("cuerpo-tabla");
const tabla         = document.getElementById("tabla-empleados");
const vacio         = document.getElementById("vacio");
const resumen       = document.getElementById("resumen");
const busqueda      = document.getElementById("busqueda");
const filtroDepto   = document.getElementById("filtro-depto");
const dialogo       = document.getElementById("dialogo-editar");
const dialogoEliminar = document.getElementById("dialogo-eliminar");
const formEditar    = document.getElementById("form-editar");
const botonGuardar  = document.getElementById("guardar-editar");
const aviso         = document.getElementById("aviso");
const botonSalir    = document.getElementById("btnSalir");

const formatoDinero = new Intl.NumberFormat("es-PA", { style: "currency", currency: "PAB", currencyDisplay: "narrowSymbol" });
const formatoFecha  = new Intl.DateTimeFormat("es-PA", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });

/* ---------- Avisos (éxito / error) ---------- */

let temporizadorAviso;
function mostrarAviso(mensaje, tipo = "ok") {
  aviso.textContent = mensaje;
  aviso.className = `aviso ${tipo}`;
  aviso.hidden = false;
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => { aviso.hidden = true; }, 4000);
}

/* ---------- Consultar ---------- */

function escapar(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

function dibujarTabla(lista) {
  cuerpoTabla.innerHTML = lista.map(e => `
    <tr data-id="${e.id}">
      <td data-etiqueta="Cédula">${escapar(e.cedula)}</td>
      <td data-etiqueta="Nombre" class="nombre">${escapar(e.nombre)} ${escapar(e.apellido)}</td>
      <td data-etiqueta="Departamento">${escapar(e.departamento)}</td>
      <td data-etiqueta="Cargo">${escapar(e.cargo)}</td>
      <td data-etiqueta="Salario base" class="num">${formatoDinero.format(e.salario)}</td>
      <td data-etiqueta="Ingreso">${formatoFecha.format(new Date(e.ingreso))}</td>
      <td class="celda-acciones">
        <button type="button" class="secundario" data-accion="editar" data-id="${e.id}">Editar</button>
${dialogoEliminar ? `<button type="button" class="secundario peligro" data-accion="eliminar" data-id="${e.id}">Eliminar</button>` : ""}
      </td>
    </tr>`).join("");

  const hay = lista.length > 0;
  tabla.hidden = !hay;
  vacio.hidden = hay;
  resumen.textContent = hay
    ? `${lista.length} ${lista.length === 1 ? "empleado" : "empleados"}`
    : "";
}

async function cargarListado() {
  try {
    const lista = await buscarEmpleados(busqueda.value, filtroDepto.value);
    dibujarTabla(lista);
  } catch (error) {
    mostrarAviso("No se pudo cargar el listado. Intenta de nuevo.", "error");
  }
}

async function cargarDepartamentos() {
  try {
    const todos = await obtenerEmpleados();
    const departamentos = [...new Set(todos.map(e => e.departamento))].sort((a, b) => a.localeCompare(b, "es"));
    const actual = filtroDepto.value;
    filtroDepto.innerHTML = '<option value="">Todos</option>' +
      departamentos.map(d => `<option>${escapar(d)}</option>`).join("");
    filtroDepto.value = departamentos.includes(actual) ? actual : "";
    document.getElementById("lista-deptos").replaceChildren(...departamentos.map(d => new Option("", d)));
  } catch (error) {
    mostrarAviso("No se pudieron cargar los departamentos.", "error");
  }
}

let esperaBusqueda;
busqueda.addEventListener("input", () => {
  clearTimeout(esperaBusqueda);
  esperaBusqueda = setTimeout(cargarListado, 200);
});
filtroDepto.addEventListener("change", cargarListado);

/* ---------- Actualizar ---------- */

const campos = {
  cedula:       { input: "e-cedula",  error: "err-cedula" },
  nombre:       { input: "e-nombre",  error: "err-nombre" },
  apellido:     { input: "e-apellido", error: "err-apellido" },
  departamento: { input: "e-depto",   error: "err-depto" },
  cargo:        { input: "e-cargo",   error: "err-cargo" },
  salario:      { input: "e-salario", error: "err-salario" },
  ingreso:      { input: "e-ingreso", error: "err-ingreso" }
};

function leerFormulario() {
  const v = clave => document.getElementById(campos[clave].input).value.trim();
  return {
    cedula: v("cedula"), nombre: v("nombre"), apellido: v("apellido"),
    departamento: v("departamento"), cargo: v("cargo"),
    salario: v("salario"), ingreso: v("ingreso")
  };
}

function mostrarErrores(errores) {
  Object.keys(campos).forEach(clave => {
    const input = document.getElementById(campos[clave].input);
    const mensaje = document.getElementById(campos[clave].error);
    mensaje.textContent = errores[clave] || "";
    input.classList.toggle("invalido", Boolean(errores[clave]));
  });
}

async function abrirEdicion(id) {
  try {
    const e = await obtenerEmpleado(id);
    document.getElementById("e-id").value = e.id;
    document.getElementById(campos.cedula.input).value = e.cedula;
    document.getElementById(campos.nombre.input).value = e.nombre;
    document.getElementById(campos.apellido.input).value = e.apellido;
    document.getElementById(campos.departamento.input).value = e.departamento;
    document.getElementById(campos.cargo.input).value = e.cargo;
    document.getElementById(campos.salario.input).value = e.salario;
    document.getElementById(campos.ingreso.input).value = e.ingreso;
    mostrarErrores({});
    dialogo.showModal();
  } catch (error) {
    mostrarAviso(error.message, "error");
    cargarListado();
  }
}

cuerpoTabla.addEventListener("click", evento => {
  const boton = evento.target.closest('[data-accion="editar"]');
  if (boton) abrirEdicion(boton.dataset.id);
});

document.getElementById("cancelar-editar").addEventListener("click", () => dialogo.close());
botonSalir.addEventListener("click", cerrarSesion);

formEditar.addEventListener("submit", async evento => {
  evento.preventDefault();
  const datos = leerFormulario();
  const errores = validarEmpleado(datos);
  mostrarErrores(errores);
  if (Object.keys(errores).length) return;

  botonGuardar.disabled = true;
  botonGuardar.textContent = "Guardando…";
  try {
    await actualizarEmpleado(document.getElementById("e-id").value, {
      ...datos,
      salario: Number(datos.salario)
    });
    dialogo.close();
    mostrarAviso("Cambios guardados.");
    await cargarDepartamentos();
    await cargarListado();
  } catch (error) {
    mostrarAviso(error.message || "No se pudo guardar. Intenta de nuevo.", "error");
  } finally {
    botonGuardar.disabled = false;
    botonGuardar.textContent = "Guardar cambios";
  }
});

/* ---------- Crear ---------- */

const botonNuevo = document.getElementById("nuevo-empleado");
const dialogoCrear = document.getElementById("dialogo-crear");
const formCrear = document.getElementById("form-crear");
const botonCrear = document.getElementById("guardar-crear");
const cancelarCrear = document.getElementById("cancelar-crear");
const errorCrear = document.getElementById("error-crear");

function mostrarErroresCreacion(errores) {
  const entradas = formCrear.querySelectorAll("input[name]");
  for (const input of entradas) {
    const mensaje = errores[input.name] || "";
    document.getElementById(input.getAttribute("aria-describedby")).textContent = mensaje;
    input.classList.toggle("invalido", Boolean(mensaje));
    input.setAttribute("aria-invalid", Boolean(mensaje));
  }
}

botonNuevo?.addEventListener("click", () => {
  formCrear.reset();
  mostrarErroresCreacion({});
  errorCrear.hidden = true;
  dialogoCrear.showModal();
});

cancelarCrear?.addEventListener("click", () => dialogoCrear.close());
dialogoCrear?.addEventListener("cancel", evento => {
  if (botonCrear.disabled) evento.preventDefault();
});

formCrear?.addEventListener("submit", async evento => {
  evento.preventDefault();
  if (botonCrear.disabled) return;
  errorCrear.hidden = true;

  const datos = Object.fromEntries(
    Array.from(new FormData(formCrear), ([campo, valor]) => [campo, valor.trim()])
  );
  const errores = validarEmpleado(datos);
  mostrarErroresCreacion(errores);
  const primerError = formCrear.querySelector(".invalido");
  if (primerError) {
    primerError.focus();
    return;
  }

  botonCrear.disabled = cancelarCrear.disabled = true;
  botonCrear.textContent = "Guardando…";
  try {
    await crearEmpleado({ ...datos, salario: Number(datos.salario) });
    dialogoCrear.close();
    busqueda.value = "";
    filtroDepto.value = "";
    mostrarAviso("Empleado creado.");
    await cargarDepartamentos();
    await cargarListado();
  } catch (error) {
    errorCrear.hidden = false;
    errorCrear.textContent = error.message || "No se pudo crear el empleado. Intenta de nuevo.";
  } finally {
    botonCrear.disabled = cancelarCrear.disabled = false;
    botonCrear.textContent = "Guardar empleado";
  }
});

/* ---------- Eliminar ---------- */

const formEliminar = document.getElementById("form-eliminar");
const botonEliminar = document.getElementById("confirmar-eliminar");
const cancelarEliminar = document.getElementById("cancelar-eliminar");
const errorEliminar = document.getElementById("error-eliminar");

cuerpoTabla.addEventListener("click", evento => {
  const boton = evento.target.closest('[data-accion="eliminar"]');
  if (!boton || !dialogoEliminar) return;
  const nombre = boton.closest("tr").querySelector(".nombre").textContent.trim();
  document.getElementById("detalle-eliminar").textContent = "¿Deseas eliminar a " + nombre + "?";
  formEliminar.dataset.id = boton.dataset.id;
  errorEliminar.hidden = true;
  dialogoEliminar.showModal();
});

cancelarEliminar?.addEventListener("click", () => dialogoEliminar.close());
dialogoEliminar?.addEventListener("cancel", evento => {
  if (botonEliminar.disabled) evento.preventDefault();
});

formEliminar?.addEventListener("submit", async evento => {
  evento.preventDefault();
  if (botonEliminar.disabled) return;
  errorEliminar.hidden = true;
  botonEliminar.disabled = cancelarEliminar.disabled = true;
  botonEliminar.textContent = "Eliminando…";
  try {
    await eliminarEmpleado(formEliminar.dataset.id);
    dialogoEliminar.close();
    mostrarAviso("Empleado eliminado.");
    await cargarDepartamentos();
    await cargarListado();
    busqueda.focus();
  } catch (error) {
    errorEliminar.hidden = false;
    errorEliminar.textContent = error.message || "No se pudo eliminar el empleado. Intenta de nuevo.";
  } finally {
    botonEliminar.disabled = cancelarEliminar.disabled = false;
    botonEliminar.textContent = "Eliminar";
  }
});

/* ---------- Inicio ---------- */

(async function iniciar() {
  try {
    const sesion = await fetch("/api/auth/me", { credentials: "same-origin" });
    if (sesion.status === 401) {
      window.location.replace("/index.html");
      return;
    }
    if (!sesion.ok) throw new Error("No se pudo comprobar la sesión.");

    await cargarDepartamentos();
    await cargarListado();
  } catch (error) {
    mostrarAviso("No se pudo comprobar la sesión ni cargar empleados. Intenta de nuevo.", "error");
  }
})();
