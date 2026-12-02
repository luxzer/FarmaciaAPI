using System.ComponentModel.DataAnnotations;

namespace FarmaciaRazor.Configuracion;

// Se llena con la sección "FarmaciaApi" de appsettings.json (ver Program.cs).
public class OpcionesApi
{
    public const string Seccion = "FarmaciaApi";

    [Required, Url]
    public string UrlBase { get; set; } = string.Empty;

    [Range(1, 60)]
    public int TiempoEsperaSegundos { get; set; } = 8;

    [Range(0, 600)]
    public int SegundosCacheEstado { get; set; } = 20;
}
