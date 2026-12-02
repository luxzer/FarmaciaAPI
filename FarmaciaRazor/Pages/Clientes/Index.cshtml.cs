using FarmaciaRazor.Modelos;
using FarmaciaRazor.Servicios;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace FarmaciaRazor.Pages.Clientes;

public class IndexModel(IFarmaciaApiServicio api) : PageModel
{
    [BindProperty(SupportsGet = true)]
    public string? Buscar { get; set; }

    [BindProperty(SupportsGet = true)]
    public string Estado { get; set; } = "todos";

    public IReadOnlyList<Cliente> Clientes { get; private set; } = [];
    public int Total { get; private set; }
    public int Activos { get; private set; }
    public double EdadPromedio { get; private set; }
    public string? ErrorApi { get; private set; }

    public async Task OnGetAsync()
    {
        try
        {
            var todos = await api.ObtenerClientesAsync(Buscar);
            Total = todos.Count;
            Activos = todos.Count(c => c.Activo);
            var edades = todos.Where(c => c.Edad is not null).Select(c => c.Edad!.Value).ToList();
            EdadPromedio = edades.Count > 0 ? edades.Average() : 0;

            Clientes = Estado switch
            {
                "activos" => todos.Where(c => c.Activo).ToList(),
                "inactivos" => todos.Where(c => !c.Activo).ToList(),
                _ => todos,
            };
        }
        catch (ApiNoDisponibleException ex)
        {
            ErrorApi = ex.Message;
        }
    }

    // Cada tarjeta recibe un color estable según el Id.
    public static int Tono(Cliente c) => (c.Id * 83 + 160) % 360;
}
