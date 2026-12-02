using FarmaciaRazor.Modelos;

namespace FarmaciaRazor.Servicios;

// Contrato de la clase de servicios. Las páginas dependen de esta interfaz,
// no de la clase concreta: así se registra una sola vez en Program.cs.
public interface IFarmaciaApiServicio
{
    Task<IReadOnlyList<Medicamento>> ObtenerMedicamentosAsync(string? nombre = null, CancellationToken ct = default);
    Task<Medicamento?> ObtenerMedicamentoAsync(int id, CancellationToken ct = default);
    Task<ResultadoStockBajo?> ObtenerStockBajoAsync(CancellationToken ct = default);
    Task<ResultadoOperacion> CrearMedicamentoAsync(MedicamentoFormulario formulario, CancellationToken ct = default);
    Task<ResultadoOperacion> ActualizarMedicamentoAsync(int id, MedicamentoFormulario formulario, CancellationToken ct = default);
    Task<ResultadoOperacion> EliminarMedicamentoAsync(int id, CancellationToken ct = default);

    Task<IReadOnlyList<Cliente>> ObtenerClientesAsync(string? buscar = null, CancellationToken ct = default);

    Task<EstadoApi?> ObtenerEstadoAsync(CancellationToken ct = default);
    Task<IReadOnlyList<RegistroAuditoria>> ObtenerAuditoriaAsync(int cantidad = 20, CancellationToken ct = default);
}
