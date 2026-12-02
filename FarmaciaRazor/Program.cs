using System.Globalization;
using FarmaciaRazor.Configuracion;
using FarmaciaRazor.Servicios;
using Microsoft.AspNetCore.Localization;
using Microsoft.Extensions.Options;

var builder = WebApplication.CreateBuilder(args);

// =============================================================== Servicios

builder.Services.AddRazorPages();
builder.Services.AddMemoryCache();

// appsettings.json -> clases tipadas. Las páginas las reciben con IOptions<T>.
// ValidateOnStart detiene el arranque si falta la UrlBase o tiene mal formato.
builder.Services.AddOptions<OpcionesApi>()
    .Bind(builder.Configuration.GetSection(OpcionesApi.Seccion))
    .ValidateDataAnnotations()
    .ValidateOnStart();

builder.Services.AddOptions<OpcionesFarmacia>()
    .Bind(builder.Configuration.GetSection(OpcionesFarmacia.Seccion))
    .ValidateDataAnnotations()
    .ValidateOnStart();

// Clase de servicios con un HttpClient tipado: cada vez que una página pida
// IFarmaciaApiServicio, recibe un FarmaciaApiServicio con este HttpClient.
builder.Services.AddHttpClient<IFarmaciaApiServicio, FarmaciaApiServicio>((proveedor, cliente) =>
{
    var opciones = proveedor.GetRequiredService<IOptions<OpcionesApi>>().Value;
    cliente.BaseAddress = new Uri(opciones.UrlBase);
    cliente.Timeout = TimeSpan.FromSeconds(opciones.TiempoEsperaSegundos);
});

builder.Logging.ClearProviders();
builder.Logging.AddSimpleConsole(opciones =>
{
    opciones.SingleLine = true;
    opciones.TimestampFormat = "HH:mm:ss ";
});

var app = builder.Build();

// ================================================================ Pipeline

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error");
}

// Precios en RD$ y fechas en español dominicano.
var cultura = new CultureInfo("es-DO");
app.UseRequestLocalization(new RequestLocalizationOptions
{
    DefaultRequestCulture = new RequestCulture(cultura),
    SupportedCultures = [cultura],
    SupportedUICultures = [cultura],
});

// /pagina-que-no-existe -> página 404 propia
app.UseStatusCodePagesWithReExecute("/NoEncontrada");

app.UseRouting();
app.UseAuthorization();

app.MapStaticAssets();          // css, js, imágenes y fuentes de wwwroot
app.MapRazorPages()
   .WithStaticAssets();

var api = app.Services.GetRequiredService<IOptions<OpcionesApi>>().Value;
app.Logger.LogInformation("FarmaciaRazor listo. Consumirá la API en {Api}", api.UrlBase);

app.Run();
