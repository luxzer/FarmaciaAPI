namespace FarmaciaRazor.Modelos;

// Lo que devuelve GET api/medicamentos.
public class Medicamento
{
    public int Id { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string Laboratorio { get; set; } = string.Empty;
    public string? Descripcion { get; set; }
    public decimal Precio { get; set; }
    public int Stock { get; set; }
    public bool RequiereReceta { get; set; }
    public DateOnly? FechaVencimiento { get; set; }
    public bool Activo { get; set; }
    public DateTime FechaRegistro { get; set; }

    public int? DiasParaVencer =>
        FechaVencimiento is null ? null : FechaVencimiento.Value.DayNumber - DateOnly.FromDateTime(DateTime.Today).DayNumber;

    public bool EstaVencido => DiasParaVencer < 0;
    public bool VencePronto => DiasParaVencer is >= 0 and <= 60;
}
