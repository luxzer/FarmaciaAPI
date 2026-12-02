using FarmaciaRazor.Modelos;
using FarmaciaRazor.Servicios;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace FarmaciaRazor.Pages.Laboratorio;

// Fórmula pediátrica de referencia (dosis por kilo de peso).
public record Formula(
    string Clave,
    string Nombre,
    decimal MgPorKgMin,
    decimal MgPorKgMax,
    string Frecuencia,
    int TomasMaxDia,
    decimal MgPorKgDiaMax,
    decimal MgDosisMax,
    decimal MgDiaMax,
    decimal PesoMinimoKg,
    string AvisoPesoMinimo,
    Presentacion[] Presentaciones);

public record Presentacion(string Nombre, decimal Mg, decimal Ml);

public class IndexModel(IFarmaciaApiServicio api) : PageModel
{
    // ?peso=18&formula=ibuprofeno llena la calculadora al abrir la página.
    [BindProperty(SupportsGet = true)]
    public decimal Peso { get; set; } = 18;

    [BindProperty(SupportsGet = true)]
    public string Formula { get; set; } = "paracetamol";

    // Rangos pediátricos habituales de referencia; la página aclara que no sustituye al médico.
    public IReadOnlyList<Formula> Formulas { get; } =
    [
        new("paracetamol", "Paracetamol", 10, 15, "cada 4 a 6 horas", 5, 75, 1000, 4000, 3,
            "Por debajo de 3 kg (recién nacidos) la dosis la indica el pediatra.",
            [new("Suspensión 160 mg / 5 mL", 160, 5), new("Gotas 100 mg / 1 mL", 100, 1), new("Jarabe 120 mg / 5 mL", 120, 5)]),
        new("ibuprofeno", "Ibuprofeno", 5, 10, "cada 6 a 8 horas", 4, 40, 400, 1200, 5,
            "No se recomienda en menores de 6 meses (alrededor de 5 kg) sin indicación médica.",
            [new("Suspensión 100 mg / 5 mL", 100, 5), new("Suspensión 200 mg / 5 mL", 200, 5), new("Gotas 40 mg / 1 mL", 40, 1)]),
    ];

    // Para el pastillero: los nombres reales del inventario.
    public IReadOnlyList<string> NombresMedicamentos { get; private set; } = [];

    public async Task OnGetAsync()
    {
        Peso = Math.Clamp(Peso, 2, 60);
        if (Formulas.All(f => f.Clave != Formula)) Formula = "paracetamol";

        try
        {
            NombresMedicamentos = (await api.ObtenerMedicamentosAsync())
                .Where(m => m.Activo)
                .Select(m => m.Nombre)
                .ToList();
        }
        catch (ApiNoDisponibleException)
        {
            // La calculadora funciona sin la API; solo el selector del pastillero queda vacío.
        }
    }
}
