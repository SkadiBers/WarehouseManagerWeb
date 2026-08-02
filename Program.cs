var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.UseDefaultFiles();
app.UseStaticFiles();
app.MapGet("/health", () => Results.Ok(new
{
    status = "ok",
    app = "Warehouse Manager Web",
    version = "0.3",
    utc = DateTime.UtcNow
}));
app.MapFallbackToFile("index.html");
app.Run();
