using FarmaciaRazor.Modelos;
using FarmaciaRazor.Servicios;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace FarmaciaRazor.Pages.Medicamentos;

public class IndexModel(IFarmaciaApiServicio api) : PageModel
{
    // .cshtml -> .cshtml.cs: el formulario de búsqueda envía ?Busqueda=...&Filtro=...
    // y SupportsGet hace que lleguen aquí también en peticiones GET.
    [BindProperty(SupportsGet = true)]
    public string? Busqueda { get; set; }

    [BindProperty(SupportsGet = true)]
    public string Filtro { get; set; } = "todos";

    // ?resaltar=5 después de guardar, para iluminar ese medicamento.
    [BindProperty(SupportsGet = true)]
    public int? Resaltar { get; set; }

    // .cshtml.cs -> .cshtml: lo que la vista dibuja.
    public IReadOnlyList<Medicamento> Medicamentos { get; private set; } = [];
    public int Umbral { get; private set; } = 50;
    public int TotalSinFiltro { get; private set; }
    public decimal ValorInventario { get; private set; }
    public Dictionary<string, int> Cuentas { get; private set; } = [];
    public string? ErrorApi { get; private set; }

    public static readonly (string Valor, string Texto)[] Filtros =
    [
        ("todos", "Todos"),
        ("receta", "Con receta"),
        ("bajo", "Stock bajo"),
        ("vence", "Por vencer"),
    ];

    public async Task OnGetAsync()
    {
        try
        {
            var todos = await api.ObtenerMedicamentosAsync(Busqueda);
            Umbral = (await api.ObtenerEstadoAsync())?.StockMinimoConfigurado ?? 50;

            TotalSinFiltro = todos.Count;
            ValorInventario = todos.Sum(m => m.Precio * m.Stock);
            Cuentas = Filtros.ToDictionary(f => f.Valor, f => todos.Count(m => Cumple(m, f.Valor)));
            Medicamentos = todos.Where(m => Cumple(m, Filtro)).ToList();
        }
        catch (ApiNoDisponibleException ex)
        {
            ErrorApi = ex.Message;
        }
    }

    private bool Cumple(Medicamento m, string filtro) => filtro switch
    {
        "receta" => m.RequiereReceta,
        "bajo" => m.Stock <= Umbral,
        "vence" => m.EstaVencido || m.VencePronto,
        _ => true,
    };

    // Los datos que necesita el estante 3D (wwwroot/js/estante.js), ya formateados.
    public object DatosEstante() => Medicamentos.Select(m => new
    {
        m.Id,
        m.Nombre,
        m.Laboratorio,
        Precio = m.Precio.ToString("C"),
        m.Stock,
        m.RequiereReceta,
        Bajo = m.Stock <= Umbral,
        Vence = m.EstaVencido || m.VencePronto,
        Url = Url.Page("/Medicamentos/Editar", new { id = m.Id }),
    });

    public string EstadoStock(Medicamento m) =>
        m.Stock == 0 ? "critico" : m.Stock <= Umbral ? "alerta" : "normal";

    public int PorcentajeStock(Medicamento m) =>
        (int)Math.Min(100, Math.Round(m.Stock * 100.0 / Math.Max(1, Umbral * 3)));
}
