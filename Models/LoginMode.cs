namespace NominaWeb.Models;

public record LoginRequest(string NombreUsuario, string Contrasena);

/// <summary>
/// DTO de respuesta de login. PROHIBIDO añadir aquí ContrasenaHash.
/// Solo viaja hacia el cliente lo mínimo necesario.
/// </summary>
public record LoginResponse(
    bool Ok,
    string Mensaje,
    string? Rol = null,
    bool DebeCambiar = false,
    string? NombreUsuario = null);

public record CambioClaveRequest(string NuevaContrasena);