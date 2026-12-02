using NominaWeb.Data;

var builder = WebApplication.CreateBuilder(args);

var cs = builder.Configuration.GetConnectionString("Nomina")!;
Db.Init(cs);

builder.Services.AddControllers();
builder.Services.AddDistributedMemoryCache();
builder.Services.AddSession(o =>
{
    o.IdleTimeout = TimeSpan.FromMinutes(30);
    o.Cookie.HttpOnly = true;
    o.Cookie.IsEssential = true;
    o.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
});

var app = builder.Build();

if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
}
app.UseHttpsRedirection();

app.UseSession();

app.Use(async (ctx, next) =>
{
    var path = ctx.Request.Path;
    var isApi = path.StartsWithSegments("/api");
    var isPublicApi = path.StartsWithSegments("/api/auth/login") ||
                      path.StartsWithSegments("/api/auth/me");
    var isProtectedPage = path.Value?.EndsWith(".html", StringComparison.OrdinalIgnoreCase) == true &&
                          !string.Equals(path.Value, "/index.html", StringComparison.OrdinalIgnoreCase);

    if ((isApi && !isPublicApi || isProtectedPage) &&
        ctx.Session.GetInt32("UsuarioID") is null)
    {
        if (isApi)
        {
            ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
            await ctx.Response.WriteAsJsonAsync(new { ok = false, mensaje = "Debe iniciar sesión." });
        }
        else
        {
            ctx.Response.Redirect("/index.html");
        }
        return;
    }
    await next();
});

app.UseDefaultFiles();
app.UseStaticFiles();

app.MapControllers();
app.Run();
