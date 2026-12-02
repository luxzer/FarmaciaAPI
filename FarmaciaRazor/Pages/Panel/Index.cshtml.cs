using FarmaciaRazor.Configuracion;
using FarmaciaRazor.Modelos;
using FarmaciaRazor.Servicios;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.Extensions.Options;

namespace FarmaciaRazor.Pages.Panel;

public class IndexModel(IFarmaciaApiServicio api, IOptions<OpcionesApi> opcionesApi, IWebHostEnvironment entorno) : PageModel
{
    [BindProperty(SupportsGet = true)]
    public int Cantidad { get; set; } = 15;

    [BindProperty(SupportsGet = true)]
    public string Entidad { get; set; } = "todas";

    // La configuración del propio sitio, leída de appsettings.json por inyección.
    public OpcionesApi ConfiguracionApi { get; } = opcionesApi.Value;
    public string Entorno { get; } = entorno.EnvironmentName;

    public EstadoApi? Estado { get; private set; }
    public ResultadoStockBajo? StockBajo { get; private set; }
    public IReadOnlyList<RegistroAuditoria> Auditoria { get; private set; } = [];
    public long MilisegundosRespuesta { get; private set; }
    public string? ErrorApi { get; private set; }

    public async Task OnGetAsync()
    {
        Cantidad = Math.Clamp(Cantidad, 5, 200);
        try
        {
            var reloj = System.Diagnostics.Stopwatch.StartNew();
            Estado = await api.ObtenerEstadoAsync();
            MilisegundosRespuesta = reloj.ElapsedMilliseconds;

            var tareaStock = api.ObtenerStockBajoAsync();
            var tareaAuditoria = api.ObtenerAuditoriaAsync(Cantidad);
            await Task.WhenAll(tareaStock, tareaAuditoria);

            StockBajo = tareaStock.Result;
            Auditoria = tareaAuditoria.Result
                .Where(r => Entidad == "todas" || r.Entidad == Entidad)
                .ToList();
        }
        catch (ApiNoDisponibleException ex)
        {
            ErrorApi = ex.Message;
        }
    }
}
