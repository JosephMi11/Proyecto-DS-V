using Microsoft.Data.SqlClient;

namespace NominaWeb.Data;

public static class Db
{
    private static string _cs = "";
    public static void Init(string cs) => _cs = cs;
    public static SqlConnection Open() => new SqlConnection(_cs);
}