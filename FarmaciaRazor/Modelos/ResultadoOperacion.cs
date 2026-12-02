namespace FarmaciaRazor.Modelos;

// Resultado de un POST, PUT o DELETE contra la API.
public class ResultadoOperacion
{
    public bool Exito { get; init; }
    public string Mensaje { get; init; } = string.Empty;

    // Errores de validación por campo, tal como los devuelve ASP.NET ("Nombre": ["..."]).
    public Dictionary<string, string[]> Errores { get; init; } = [];

    public static ResultadoOperacion Correcto(string mensaje) => new() { Exito = true, Mensaje = mensaje };
    public static ResultadoOperacion Fallido(string mensaje, Dictionary<string, string[]>? errores = null)
        => new() { Exito = false, Mensaje = mensaje, Errores = errores ?? [] };
}
