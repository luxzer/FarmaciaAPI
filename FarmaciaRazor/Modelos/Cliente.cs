namespace FarmaciaRazor.Modelos;

public class Cliente
{
    public int Id { get; set; }
    public string Nombres { get; set; } = string.Empty;
    public string Apellidos { get; set; } = string.Empty;
    public string Documento { get; set; } = string.Empty;
    public string? Telefono { get; set; }
    public string? Email { get; set; }
    public string? Direccion { get; set; }
    public DateOnly? FechaNacimiento { get; set; }
    public bool Activo { get; set; }
    public DateTime FechaRegistro { get; set; }

    public string NombreCompleto => $"{Nombres} {Apellidos}";

    public string Iniciales =>
        $"{Nombres.Trim().FirstOrDefault()}{Apellidos.Trim().FirstOrDefault()}".ToUpperInvariant();

    public int? Edad
    {
        get
        {
            if (FechaNacimiento is not { } nacimiento) return null;
            var hoy = DateOnly.FromDateTime(DateTime.Today);
            var edad = hoy.Year - nacimiento.Year;
            if (nacimiento > hoy.AddYears(-edad)) edad--;
            return edad;
        }
    }
}
