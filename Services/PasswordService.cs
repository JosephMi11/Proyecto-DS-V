using BCrypt.Net;

namespace NominaWeb.Services;

public static class PasswordService
{
    public static string Hash(string plain) => BCrypt.Net.BCrypt.HashPassword(plain, workFactor: 12);

    public static bool Verify(string plain, string hash)
    {
        try { return BCrypt.Net.BCrypt.Verify(plain, hash); }
        catch { return false; }
    }
}