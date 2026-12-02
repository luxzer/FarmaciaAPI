using FarmaciaRazor.Configuracion;
using FarmaciaRazor.Modelos;
using FarmaciaRazor.Servicios;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.Extensions.Options;

namespace FarmaciaRazor.Pages;

// Landing. Las propiedades públicas son lo que Index.cshtml lee con @Model.
public class IndexModel(IFarmaciaApiServicio api, IOptions<OpcionesFarmacia> farmacia) : PageModel
{
    public OpcionesFarmacia Farmacia { get; } = farmacia.Value;

    public IReadOnlyList<Medicamento> Medicamentos { get; private set; } = [];
    public IReadOnlyList<Medicamento> MasDisponibles { get; private set; } = [];
    public int TotalClientes { get; private set; }
    public int UnidadesEnEstante { get; private set; }
    public int ConStockBajo { get; private set; }
    public int Umbral { get; private set; } = 50;
    public int StockMaximo { get; private set; } = 1;
    public string? ErrorApi { get; private set; }

    public string Saludo => DateTime.Now.Hour switch
    {
        < 12 => "Buenos días",
        < 19 => "Buenas tardes",
        _ => "Buenas noches",
    };

    public async Task OnGetAsync()
    {
        try
        {
            // Las tres peticiones salen a la vez y se espera a que terminen todas.
            var tareaMedicamentos = api.ObtenerMedicamentosAsync();
            var tareaClientes = api.ObtenerClientesAsync();
            var tareaEstado = api.ObtenerEstadoAsync();
            await Task.WhenAll(tareaMedicamentos, tareaClientes, tareaEstado);

            Medicamentos = tareaMedicamentos.Result;
            TotalClientes = tareaClientes.Result.Count;
            Umbral = tareaEstado.Result?.StockMinimoConfigurado ?? 50;

            UnidadesEnEstante = Medicamentos.Sum(m => m.Stock);
            ConStockBajo = Medicamentos.Count(m => m.Stock <= Umbral);
            MasDisponibles = Medicamentos.OrderByDescending(m => m.Stock).Take(6).ToList();
            StockMaximo = Math.Max(1, MasDisponibles.FirstOrDefault()?.Stock ?? 1);
        }
        catch (ApiNoDisponibleException ex)
        {
            ErrorApi = ex.Message;
        }
    }
}
