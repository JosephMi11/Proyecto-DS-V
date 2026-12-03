const REGEX_CEDULA = /^(PE|E|N|\d{1,2}(AV|PI)?)-\d{1,4}-\d{1,6}$/i;

function validarEmpleado(d) {
  const errores = {};
  if (!d.cedula) errores.cedula = "Escribe la cédula.";
  else if (!REGEX_CEDULA.test(d.cedula)) errores.cedula = "Formato no válido. Ejemplo: 8-123-456 o PE-12-345.";

  if (!d.nombre) errores.nombre = "Escribe el nombre.";
  if (!d.apellido) errores.apellido = "Escribe el apellido.";
  if (!d.departamento) errores.departamento = "Indica el departamento.";
  if (!d.cargo) errores.cargo = "Indica el cargo.";

  if (d.salario === "") errores.salario = "Escribe el salario base.";
  else if (!Number.isFinite(Number(d.salario)) || Number(d.salario) <= 0) errores.salario = "El salario debe ser mayor que cero.";

  if (!d.ingreso) errores.ingreso = "Elige la fecha de ingreso.";
  else if (new Date(d.ingreso) > new Date()) errores.ingreso = "La fecha de ingreso no puede ser futura.";

  return errores;
}
