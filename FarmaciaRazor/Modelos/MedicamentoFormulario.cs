using System.ComponentModel.DataAnnotations;

namespace FarmaciaRazor.Modelos;

// Lo que se envía en POST/PUT api/medicamentos. Las reglas son las mismas
// que valida MedicamentoDto en la API, así el error se ve antes de enviar.
public class MedicamentoFormulario
{
    [Required(ErrorMessage = "El nombre es obligatorio.")]
    [StringLength(150, MinimumLength = 3, ErrorMessage = "El nombre debe tener entre 3 y 150 caracteres.")]
    [Display(Name = "Nombre")]
    public string Nombre { get; set; } = string.Empty;

    [Required(ErrorMessage = "El laboratorio es obligatorio.")]
    [StringLength(100, ErrorMessage = "Máximo 100 caracteres.")]
    [Display(Name = "Laboratorio")]
    public string Laboratorio { get; set; } = string.Empty;

    [StringLength(1000, ErrorMessage = "Máximo 1000 caracteres.")]
    [Display(Name = "Descripción")]
    public string? Descripcion { get; set; }

    [Range(0, 99_999_999.99, ErrorMessage = "El precio debe ser positivo.")]
    [Display(Name = "Precio (RD$)")]
    public decimal Precio { get; set; }

    [Range(0, int.MaxValue, ErrorMessage = "El stock no puede ser negativo.")]
    [Display(Name = "Stock")]
    public int Stock { get; set; }

    [Display(Name = "Requiere receta")]
    public bool RequiereReceta { get; set; }

    [DataType(DataType.Date)]
    [Display(Name = "Vencimiento")]
    public DateOnly? FechaVencimiento { get; set; }

    [Display(Name = "Activo en catálogo")]
    public bool Activo { get; set; } = true;

    public static MedicamentoFormulario DesdeMedicamento(Medicamento m) => new()
    {
        Nombre = m.Nombre,
        Laboratorio = m.Laboratorio,
        Descripcion = m.Descripcion,
        Precio = m.Precio,
        Stock = m.Stock,
        RequiereReceta = m.RequiereReceta,
        FechaVencimiento = m.FechaVencimiento,
        Activo = m.Activo,
    };
}
