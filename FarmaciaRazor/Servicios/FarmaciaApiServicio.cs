using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using FarmaciaRazor.Modelos;

namespace FarmaciaRazor.Servicios;

// Clase de servicios: el único lugar del sitio que sabe hablar con FarmaciaAPI.
// El HttpClient llega por inyección de dependencias, ya configurado en
// Program.cs con la UrlBase y el tiempo de espera de appsettings.json.
public class FarmaciaApiServicio(HttpClient http, ILogger<FarmaciaApiServicio> logger) : IFarmaciaApiServicio
{
    // La API usa camelCase; Web = camelCase + sin distinguir mayúsculas.
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    // ------------------------------------------------------------ Medicamentos
    public Task<IReadOnlyList<Medicamento>> ObtenerMedicamentosAsync(string? nombre = null, CancellationToken ct = default)
    {
        var ruta = string.IsNullOrWhiteSpace(nombre)
            ? "api/medicamentos"
            : $"api/medicamentos?nombre={Uri.EscapeDataString(nombre.Trim())}";
        return ObtenerListaAsync<Medicamento>(ruta, ct);
    }

    public Task<Medicamento?> ObtenerMedicamentoAsync(int id, CancellationToken ct = default)
        => ObtenerAsync<Medicamento>($"api/medicamentos/{id}", ct);

    public Task<ResultadoStockBajo?> ObtenerStockBajoAsync(CancellationToken ct = default)
        => ObtenerAsync<ResultadoStockBajo>("api/medicamentos/stock-bajo", ct);

    public Task<ResultadoOperacion> CrearMedicamentoAsync(MedicamentoFormulario formulario, CancellationToken ct = default)
        => EnviarAsync(HttpMethod.Post, "api/medicamentos", formulario, $"{formulario.Nombre} se agregó al inventario.", ct);

    public Task<ResultadoOperacion> ActualizarMedicamentoAsync(int id, MedicamentoFormulario formulario, CancellationToken ct = default)
        => EnviarAsync(HttpMethod.Put, $"api/medicamentos/{id}", formulario, $"{formulario.Nombre} se actualizó.", ct);

    public Task<ResultadoOperacion> EliminarMedicamentoAsync(int id, CancellationToken ct = default)
        => EnviarAsync<object>(HttpMethod.Delete, $"api/medicamentos/{id}", null, "El medicamento se eliminó.", ct);

    // ---------------------------------------------------------------- Clientes
    public Task<IReadOnlyList<Cliente>> ObtenerClientesAsync(string? buscar = null, CancellationToken ct = default)
    {
        var ruta = string.IsNullOrWhiteSpace(buscar)
            ? "api/clientes"
            : $"api/clientes?buscar={Uri.EscapeDataString(buscar.Trim())}";
        return ObtenerListaAsync<Cliente>(ruta, ct);
    }

    // ------------------------------------------------------------- Diagnóstico
    public async Task<EstadoApi?> ObtenerEstadoAsync(CancellationToken ct = default)
    {
        // /salud responde 503 si MySQL no contesta, pero el cuerpo trae los datos igual.
        var respuesta = await SolicitarAsync(() => http.GetAsync("api/diagnostico/salud", ct), "api/diagnostico/salud");
        return await respuesta.Content.ReadFromJsonAsync<EstadoApi>(Json, ct);
    }

    public Task<IReadOnlyList<RegistroAuditoria>> ObtenerAuditoriaAsync(int cantidad = 20, CancellationToken ct = default)
        => ObtenerListaAsync<RegistroAuditoria>($"api/diagnostico/auditoria?cantidad={Math.Clamp(cantidad, 1, 200)}", ct);

    // ------------------------------------------------------------- Auxiliares
    private async Task<T?> ObtenerAsync<T>(string ruta, CancellationToken ct)
    {
        var respuesta = await SolicitarAsync(() => http.GetAsync(ruta, ct), ruta);
        if (respuesta.StatusCode == HttpStatusCode.NotFound) return default;
        respuesta.EnsureSuccessStatusCode();
        return await respuesta.Content.ReadFromJsonAsync<T>(Json, ct);
    }

    private async Task<IReadOnlyList<T>> ObtenerListaAsync<T>(string ruta, CancellationToken ct)
        => await ObtenerAsync<List<T>>(ruta, ct) ?? [];

    private async Task<ResultadoOperacion> EnviarAsync<T>(HttpMethod metodo, string ruta, T? cuerpo, string mensajeExito, CancellationToken ct)
    {
        using var peticion = new HttpRequestMessage(metodo, ruta);
        if (cuerpo is not null) peticion.Content = JsonContent.Create(cuerpo, options: Json);

        var respuesta = await SolicitarAsync(() => http.SendAsync(peticion, ct), $"{metodo} {ruta}");
        if (respuesta.IsSuccessStatusCode)
        {
            logger.LogInformation("{Metodo} {Ruta} -> {Codigo}", metodo, ruta, (int)respuesta.StatusCode);
            return ResultadoOperacion.Correcto(mensajeExito);
        }

        // La API responde { mensaje } en 400/404/409, o { errors } en validaciones.
        RespuestaError? error = null;
        try
        {
            error = await respuesta.Content.ReadFromJsonAsync<RespuestaError>(Json, ct);
        }
        catch (JsonException)
        {
            // cuerpo vacío o no JSON: se usa el mensaje genérico
        }
        var mensaje = error?.Mensaje
            ?? (error?.Errors?.Count > 0 ? "Revisa los campos marcados." : $"La API respondió {(int)respuesta.StatusCode}.");
        logger.LogWarning("{Metodo} {Ruta} -> {Codigo}: {Mensaje}", metodo, ruta, (int)respuesta.StatusCode, mensaje);
        return ResultadoOperacion.Fallido(mensaje, error?.Errors);
    }

    // Convierte los fallos de red en ApiNoDisponibleException, con un mensaje claro.
    private async Task<HttpResponseMessage> SolicitarAsync(Func<Task<HttpResponseMessage>> accion, string descripcion)
    {
        try
        {
            logger.LogDebug("-> {Descripcion}", descripcion);
            return await accion();
        }
        catch (HttpRequestException ex)
        {
            logger.LogError("FarmaciaAPI no responde ({Descripcion}): {Error}", descripcion, ex.Message);
            throw new ApiNoDisponibleException("No se pudo conectar con FarmaciaAPI. ¿Está corriendo en el puerto configurado?", ex);
        }
        catch (TaskCanceledException ex) when (ex.InnerException is TimeoutException)
        {
            logger.LogError("FarmaciaAPI tardó demasiado ({Descripcion}).", descripcion);
            throw new ApiNoDisponibleException("FarmaciaAPI tardó demasiado en responder.", ex);
        }
    }

    private sealed class RespuestaError
    {
        public string? Mensaje { get; set; }
        public Dictionary<string, string[]>? Errors { get; set; }
    }
}
