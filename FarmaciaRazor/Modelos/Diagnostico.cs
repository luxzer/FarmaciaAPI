namespace FarmaciaRazor.Modelos;

// GET api/diagnostico/salud
public class EstadoApi
{
    public string Api { get; set; } = string.Empty;
    public string? Farmacia { get; set; }
    public string? Rnc { get; set; }
    public string? Ciudad { get; set; }
    public int StockMinimoConfigurado { get; set; }
    public bool AuditoriaHabilitada { get; set; }
    public string? MotorBaseDatos { get; set; }
    public string? BaseDatos { get; set; }
    public DateTime FechaServidor { get; set; }

    public bool BaseDatosConectada => BaseDatos == "conectada";
}

// GET api/diagnostico/auditoria
public class RegistroAuditoria
{
    public int Id { get; set; }
    public string Entidad { get; set; } = string.Empty;
    public string Operacion { get; set; } = string.Empty;
    public int? IdRegistro { get; set; }
    public string? Detalle { get; set; }
    public string? Usuario { get; set; }
    public DateTime Fecha { get; set; }
}

// GET api/medicamentos/stock-bajo
public class ResultadoStockBajo
{
    public int Umbral { get; set; }
    public int Total { get; set; }
    public List<Medicamento> Medicamentos { get; set; } = [];
}
