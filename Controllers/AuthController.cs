using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using NominaWeb.Data;
using NominaWeb.Models;
using NominaWeb.Services;

namespace NominaWeb.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly ILogger<AuthController> _logger;

    public AuthController(ILogger<AuthController> logger)
    {
        _logger = logger;
    }

    // --------- LOGIN ----------
    [HttpPost("login")]
    public IActionResult Login([FromBody] LoginRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.NombreUsuario) || string.IsNullOrWhiteSpace(req.Contrasena))
            return BadRequest(new LoginResponse(false, "Debe ingresar usuario y contraseña."));

        try
        {
            int usuarioID = 0, intentos = 0;
            string? hash = null, rol = null;
            bool activo = false, debeCambiar = false;
            string nombreUsuario = req.NombreUsuario;

            using (var cn = Db.Open())
            {
                cn.Open();
                using var cmd = new SqlCommand("dbo.sp_LoginUsuario", cn)
                { CommandType = System.Data.CommandType.StoredProcedure };
                cmd.Parameters.AddWithValue("@NombreUsuario", req.NombreUsuario);
                using var rd = cmd.ExecuteReader();
                if (!rd.Read())
                    return Ok(new LoginResponse(false, "Usuario o contraseña incorrectos."));

                usuarioID     = rd.GetInt32(0);
                nombreUsuario = rd.GetString(1);
                hash          = rd.GetString(2);
                rol           = rd.GetString(3);
                activo        = rd.GetBoolean(4);
                intentos      = rd.GetByte(5);
                debeCambiar   = rd.GetBoolean(6);
            }

            if (!activo || intentos >= 3)
                return Ok(new LoginResponse(false,
                    "La cuenta está bloqueada por 3 intentos fallidos. Contacte al administrador."));

            if (hash is not null && PasswordService.Verify(req.Contrasena, hash))
            {
                using (var cn = Db.Open())
                {
                    cn.Open();
                    using var cmd = new SqlCommand("dbo.sp_RegistrarLoginExitoso", cn)
                    { CommandType = System.Data.CommandType.StoredProcedure };
                    cmd.Parameters.AddWithValue("@UsuarioID", usuarioID);
                    cmd.ExecuteNonQuery();
                }

                HttpContext.Session.SetInt32("UsuarioID", usuarioID);
                HttpContext.Session.SetString("NombreUsuario", nombreUsuario);
                HttpContext.Session.SetString("Rol", rol!);

                return Ok(new LoginResponse(true,
                    debeCambiar ? "Debe cambiar su contraseña." : "Bienvenido.",
                    rol, debeCambiar, nombreUsuario));
            }

            using (var cn = Db.Open())
            {
                cn.Open();
                using var cmd = new SqlCommand("dbo.sp_RegistrarIntentoFallido", cn)
                { CommandType = System.Data.CommandType.StoredProcedure };
                cmd.Parameters.AddWithValue("@UsuarioID", usuarioID);
                cmd.ExecuteNonQuery();
            }

            string msg = (intentos + 1) >= 3
                ? "Credenciales incorrectas. La cuenta ha quedado bloqueada."
                : $"Usuario o contraseña incorrectos. Intento {intentos + 1} de 3.";

            return Ok(new LoginResponse(false, msg));
        }
        catch (SqlException ex)
        {
            _logger.LogError("Error SQL en login. Código={Codigo}", ex.Number);
            return StatusCode(500, new LoginResponse(false,
                "Error interno al validar credenciales. Intente más tarde."));
        }
    }

    // --------- ESTADO DE SESIÓN ----------
    [HttpGet("me")]
    public IActionResult Me()
    {
        var id = HttpContext.Session.GetInt32("UsuarioID");
        if (id is null)
            return Unauthorized(new { ok = false, mensaje = "No hay sesión activa." });

        return Ok(new
        {
            ok = true,
            usuarioID = id,
            nombreUsuario = HttpContext.Session.GetString("NombreUsuario"),
            rol = HttpContext.Session.GetString("Rol")
        });
    }

    // --------- LOGOUT ----------
    [HttpPost("logout")]
    public IActionResult Logout()
    {
        HttpContext.Session.Clear();
        return Ok(new { ok = true, mensaje = "Sesión cerrada." });
    }

    // --------- CAMBIO DE CONTRASEÑA ----------
    [HttpPost("cambiar-clave")]
    public IActionResult CambiarClave([FromBody] CambioClaveRequest req)
    {
        var id = HttpContext.Session.GetInt32("UsuarioID");
        if (id is null)
            return Unauthorized(new { ok = false, mensaje = "Sesión no iniciada." });

        var p = req.NuevaContrasena ?? string.Empty;

        if (p.Length < 8 || !p.Any(char.IsLetter) || !p.Any(char.IsDigit))
            return BadRequest(new { ok = false,
                mensaje = "La contraseña debe tener al menos 8 caracteres e incluir letra y número." });

        var nuevoHash = PasswordService.Hash(p);

        try
        {
            using (var cn = Db.Open())
            {
                cn.Open();
                using var cmd = new SqlCommand("dbo.sp_CambiarContrasena", cn)
                { CommandType = System.Data.CommandType.StoredProcedure };
                cmd.Parameters.AddWithValue("@UsuarioID", id.Value);
                cmd.Parameters.AddWithValue("@ContrasenaHash", nuevoHash);
                cmd.ExecuteNonQuery();
            }
            return Ok(new { ok = true, mensaje = "Contraseña actualizada correctamente." });
        }
        catch (SqlException ex)
        {
            _logger.LogError("Error SQL en cambio de clave. Código={Codigo}", ex.Number);
            return StatusCode(500, new { ok = false,
                mensaje = "Error interno al cambiar la contraseña." });
        }
    }
}