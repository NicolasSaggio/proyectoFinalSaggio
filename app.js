const $ = (q) => document.querySelector(q);
const $$ = (q) => document.querySelectorAll(q);
const fmtMoney = (n) =>
  n.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  });

class Empleado {
  constructor({
    id,
    nombre,
    apellido,
    dni,
    puesto,
    salario,
    fechaIngreso,
    email,
  }) {
    this.id = id ?? crypto.randomUUID();
    this.nombre = nombre.trim();
    this.apellido = apellido.trim();
    this.dni = String(dni).trim();
    this.puesto = puesto.trim();
    this.salario = Number(salario) || 0;
    this.fechaIngreso = fechaIngreso;
    this.email = (email || "").trim();
  }
}

class BaseEmpleados {
  constructor() {
    this.items = [];
  }
  cargarDesdeArray(arr) {
    this.items = arr.map((e) => new Empleado(e));
  }
  agregar(emp) {
    if (this.items.some((e) => e.dni === emp.dni && e.id !== emp.id))
      throw new Error("Ya existe un empleado con el mismo DNI");
    this.items.push(emp);
  }
  actualizar(emp) {
    const i = this.items.findIndex((e) => e.id === emp.id);
    if (i === -1) throw new Error("Empleado no encontrado");
    if (this.items.some((e) => e.dni === emp.dni && e.id !== emp.id))
      throw new Error("Ya existe un empleado con el mismo DNI");
    this.items[i] = emp;
  }
  eliminar(id) {
    this.items = this.items.filter((e) => e.id !== id);
  }
  buscar(query, puestoFiltro) {
    const q = (query || "").toLowerCase();
    return this.items.filter((e) => {
      const coincideTexto =
        !q ||
        e.nombre.toLowerCase().includes(q) ||
        e.apellido.toLowerCase().includes(q) ||
        e.dni.toLowerCase().includes(q) ||
        e.puesto.toLowerCase().includes(q);
      const coincidePuesto = !puestoFiltro || e.puesto === puestoFiltro;
      return coincideTexto && coincidePuesto;
    });
  }
  ordenarPor(campo, asc = true) {
    const mult = asc ? 1 : -1;
    this.items.sort((a, b) => {
      const va = a[campo],
        vb = b[campo];
      if (campo === "salario") return (va - vb) * mult;
      return (
        String(va).localeCompare(String(vb), "es", { numeric: true }) * mult
      );
    });
  }
  resumen() {
    const total = this.items.length;
    const masaSalarial = this.items.reduce((acc, e) => acc + e.salario, 0);
    return { total, masaSalarial };
  }
  toCSV() {
    const encabezado = [
      "id",
      "nombre",
      "apellido",
      "dni",
      "puesto",
      "salario",
      "fechaIngreso",
      "email",
    ];
    const filas = this.items.map((e) =>
      encabezado.map((k) => e[k] ?? "").join(",")
    );
    return [encabezado.join(","), ...filas].join("\n");
  }
}

const STORAGE_KEY = "proyectoFinalSaggio_empleados";
function guardarLocal(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db.items));
}
function cargarLocal() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : null;
}

const db = new BaseEmpleados();
let orden = { campo: "apellido", asc: true };

function renderTabla(lista) {
  const tbody = $("#tbody");
  tbody.innerHTML = lista
    .map(
      (e) => `
    <tr>
      <td>${e.apellido}</td>
      <td>${e.nombre}</td>
      <td>${e.dni}</td>
      <td>${e.puesto}</td>
      <td>${fmtMoney(e.salario)}</td>
      <td>${e.fechaIngreso}</td>
      <td>${e.email || "-"}</td>
      <td>
        <button data-accion="editar" data-id="${e.id}">Editar</button>
        <button data-accion="eliminar" data-id="${
          e.id
        }" class="danger">Eliminar</button>
      </td>
    </tr>
  `
    )
    .join("");
  const { total, masaSalarial } = db.resumen();
  $(
    "#resumen"
  ).textContent = `Total empleados: ${total} · Masa salarial: ${fmtMoney(
    masaSalarial
  )}`;
}

function poblarFiltroPuesto() {
  const puestos = [...new Set(db.items.map((e) => e.puesto))].sort((a, b) =>
    a.localeCompare(b, "es")
  );
  $("#filtroPuesto").innerHTML =
    `<option value="">Todos los puestos</option>` +
    puestos.map((p) => `<option>${p}</option>`).join("");
}

function aplicarBusquedaYRender() {
  const q = $("#buscar").value;
  const f = $("#filtroPuesto").value;
  const lista = db.buscar(q, f);
  renderTabla(lista);
}

function leerForm() {
  const hiddenId = $("#empleadoId").value;
  const esEdicion = !!hiddenId;
  return new Empleado({
    id: esEdicion ? hiddenId : undefined,
    nombre: $("#nombre").value,
    apellido: $("#apellido").value,
    dni: $("#dni").value,
    puesto: $("#puesto").value,
    salario: $("#salario").value,
    fechaIngreso: $("#fechaIngreso").value,
    email: $("#email").value,
  });
}

function completarForm(emp) {
  $("#empleadoId").value = emp.id || "";
  $("#nombre").value = emp.nombre || "";
  $("#apellido").value = emp.apellido || "";
  $("#dni").value = emp.dni || "";
  $("#puesto").value = emp.puesto || "";
  $("#salario").value = emp.salario || "";
  $("#fechaIngreso").value = emp.fechaIngreso || "";
  $("#email").value = emp.email || "";
}

function limpiarForm() {
  $("#empleadoId").value = "";
  $("#dni").value = "";
  $("#salario").value = 800000;
  $("#puesto").focus();
}

$("#formEmpleado").addEventListener("submit", (e) => {
  e.preventDefault();
  try {
    const hiddenId = $("#empleadoId").value;
    const esEdicion = !!hiddenId;
    const emp = new Empleado({
      id: esEdicion ? hiddenId : undefined,
      nombre: $("#nombre").value,
      apellido: $("#apellido").value,
      dni: $("#dni").value,
      puesto: $("#puesto").value,
      salario: $("#salario").value,
      fechaIngreso: $("#fechaIngreso").value,
      email: $("#email").value,
    });
    if (
      !emp.nombre ||
      !emp.apellido ||
      !emp.dni ||
      !emp.puesto ||
      !emp.fechaIngreso
    )
      return Swal.fire(
        "Campos incompletos",
        "Completá los obligatorios",
        "warning"
      );
    if (emp.salario < 0)
      return Swal.fire(
        "Dato inválido",
        "El salario no puede ser negativo",
        "error"
      );
    if (esEdicion) {
      db.actualizar(emp);
    } else {
      db.agregar(emp);
    }
    guardarLocal(db);
    poblarFiltroPuesto();
    aplicarBusquedaYRender();
    Swal.fire({
      toast: true,
      position: "top-end",
      timer: 1400,
      showConfirmButton: false,
      icon: "success",
      title: esEdicion ? "Empleado actualizado" : "Empleado agregado",
    });
    if (!esEdicion) limpiarForm();
  } catch (err) {
    Swal.fire("Error", err.message, "error");
  }
});

$("#btnCancelar").addEventListener("click", () => {
  limpiarForm();
  completarForm({});
});

$("#tabla").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const id = btn.dataset.id;
  const accion = btn.dataset.accion;
  if (accion === "editar") {
    const emp = db.items.find((x) => x.id === id);
    if (!emp) return;
    completarForm(emp);
    Swal.fire({
      toast: true,
      position: "top-end",
      timer: 1200,
      showConfirmButton: false,
      icon: "info",
      title: "Editando empleado",
    });
  }
  if (accion === "eliminar") {
    Swal.fire({
      title: "¿Eliminar empleado?",
      text: "Esta acción no se puede deshacer",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Sí, eliminar",
      cancelButtonText: "Cancelar",
    }).then((res) => {
      if (res.isConfirmed) {
        db.eliminar(id);
        guardarLocal(db);
        poblarFiltroPuesto();
        aplicarBusquedaYRender();
        Swal.fire({
          toast: true,
          position: "top-end",
          timer: 1200,
          showConfirmButton: false,
          icon: "success",
          title: "Eliminado",
        });
      }
    });
  }
});

$("#buscar").addEventListener("input", aplicarBusquedaYRender);
$("#filtroPuesto").addEventListener("change", aplicarBusquedaYRender);

$$("th[data-sort]").forEach((th) => {
  th.addEventListener("click", () => {
    const campo = th.dataset.sort;
    if (orden.campo === campo) {
      orden.asc = !orden.asc;
    } else {
      orden = { campo, asc: true };
    }
    db.ordenarPor(orden.campo, orden.asc);
    aplicarBusquedaYRender();
  });
});

$("#exportarCsv").addEventListener("click", () => {
  const csv = db.toCSV();
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "empleados.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  Swal.fire({
    toast: true,
    position: "top-end",
    timer: 1300,
    showConfirmButton: false,
    icon: "success",
    title: "CSV exportado",
  });
});

$("#vaciarBD").addEventListener("click", () => {
  Swal.fire({
    title: "Vaciar Base de Datos",
    text: "Se borrarán todos los registros locales",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Vaciar",
    cancelButtonText: "Cancelar",
  }).then((res) => {
    if (res.isConfirmed) {
      db.cargarDesdeArray([]);
      guardarLocal(db);
      poblarFiltroPuesto();
      aplicarBusquedaYRender();
      Swal.fire({
        toast: true,
        position: "top-end",
        timer: 1200,
        showConfirmButton: false,
        icon: "success",
        title: "BD vaciada",
      });
    }
  });
});

async function init() {
  const hoy = new Date().toISOString().slice(0, 10);
  $("#fechaIngreso").value = hoy;
  const local = cargarLocal();
  if (local && Array.isArray(local) && local.length) {
    db.cargarDesdeArray(local);
  } else {
    try {
      const res = await fetch("./employees.json");
      const seed = await res.json();
      db.cargarDesdeArray(seed);
      guardarLocal(db);
    } catch (e) {
      db.cargarDesdeArray([]);
    }
  }
  setTimeout(() => {
    db.ordenarPor(orden.campo, orden.asc);
    poblarFiltroPuesto();
    aplicarBusquedaYRender();
  }, 0);
}

document.addEventListener("DOMContentLoaded", init);
