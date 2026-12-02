const API = '/api/auth';
const $ = (id) => document.getElementById(id);

// ---------- LOGIN ----------
const form = $('loginForm');
if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const usuario = $('usuario').value.trim();
    const clave   = $('clave').value;
    const msg     = $('mensaje');
    const btn     = $('btnLogin');

    msg.textContent = '';
    msg.className = 'mensaje';
    btn.disabled = true;
    btn.textContent = 'Validando...';

    try {
      const res = await fetch(`${API}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ nombreUsuario: usuario, contrasena: clave })
      });

      if (!res.ok) {
        msg.textContent = 'No se pudo contactar al servidor.';
        msg.className = 'mensaje error';
        return;
      }

      const data = await res.json();

      if (!data.ok) {
        msg.textContent = data.mensaje;
        msg.className = 'mensaje error';
        $('clave').value = '';
        $('clave').focus();
        return;
      }

      if (data.debeCambiar) {
        sessionStorage.setItem('cambioObligatorio', '1');
        window.location.href = 'cambiar-clave.html';
      } else {
        window.location.href = 'dashboard.html';
      }
    } catch (err) {
      console.error('Fallo de red en login');
      msg.textContent = 'Error de red. Intente de nuevo.';
      msg.className = 'mensaje error';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Iniciar sesión';
    }
  });

  window.addEventListener('pagehide', () => {
    const clave = document.getElementById('clave');
    if (clave) clave.value = '';
  });
}

// ---------- CIERRE DE SESIÓN ----------
async function cerrarSesion() {
  try {
    await fetch(`${API}/logout`, { method: 'POST', credentials: 'same-origin' });
  } finally {
    window.location.href = 'index.html';
  }
}