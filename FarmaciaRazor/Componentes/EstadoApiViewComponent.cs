using FarmaciaRazor.Configuracion;
using FarmaciaRazor.Modelos;
using FarmaciaRazor.Servicios;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;

namespace FarmaciaRazor.Componentes;

// Indicador "API conectada" del header. Se usa en _Encabezado.cshtml con
// <vc:estado-api />. Todo lo que necesita llega por inyección de dependencias.
public class EstadoApiViewComponent(
    IFarmaciaApiServicio api,
    IMemoryCache cache,
    IOptions<OpcionesApi> opciones) : ViewComponent
{
    public async Task<IViewComponentResult> InvokeAsync()
    {
        var estado = await cache.GetOrCreateAsync("estado-api", async entrada =>
        {
            entrada.AbsoluteExpirationRelativeToNow = TimeSpan.FromSeconds(opciones.Value.SegundosCacheEstado);
            try
            {
                return await api.ObtenerEstadoAsync();
            }
            catch (ApiNoDisponibleException)
            {
                return null;
            }
        });

        return View(estado);
    }
}
