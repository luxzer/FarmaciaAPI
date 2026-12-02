using System.ComponentModel.DataAnnotations;

namespace FarmaciaRazor.Configuracion;

// Se llena con la sección "Farmacia" de appsettings.json (ver Program.cs).
public class OpcionesFarmacia
{
    public const string Seccion = "Farmacia";

    [Required]
    public string Nombre { get; set; } = string.Empty;

    public string Lema { get; set; } = string.Empty;
    public string Direccion { get; set; } = string.Empty;
    public string Telefono { get; set; } = string.Empty;
    public string Correo { get; set; } = string.Empty;
    public string Horario { get; set; } = string.Empty;
    public List<string> Equipo { get; set; } = [];
}
