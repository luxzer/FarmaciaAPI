using FarmaciaRazor.Modelos;
using FarmaciaRazor.Servicios;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace FarmaciaRazor.Pages.Medicamentos;

// /Medicamentos/Editar      -> crear
// /Medicamentos/Editar/5    -> editar o eliminar el medicamento 5
public class EditarModel(IFarmaciaApiServicio api) : PageModel
{
    [BindProperty(SupportsGet = true)]
    public int? Id { get; set; }

    // .cshtml -> .cshtml.cs: al enviar el formulario (POST), cada campo
    // name="Formulario.Nombre", "Formulario.Precio"... llena esta propiedad.
    [BindProperty]
    public MedicamentoFormulario Formulario { get; set; } = new();

    public Medicamento? Original { get; private set; }
    public bool EsNuevo => Id is null;
    public string? ErrorApi { get; private set; }

    public async Task<IActionResult> OnGetAsync()
    {
        if (EsNuevo)
        {
            Formulario.FechaVencimiento = DateOnly.FromDateTime(DateTime.Today.AddYears(1));
            return Page();
        }

        try
        {
            Original = await api.ObtenerMedicamentoAsync(Id!.Value);
            if (Original is null) return NotFound();
            Formulario = MedicamentoFormulario.DesdeMedicamento(Original);
        }
        catch (ApiNoDisponibleException ex)
        {
            ErrorApi = ex.Message;
        }
        return Page();
    }

    public async Task<IActionResult> OnPostAsync()
    {
        if (!ModelState.IsValid)
            return await RecargarAsync();

        try
        {
            var resultado = EsNuevo
                ? await api.CrearMedicamentoAsync(Formulario)
                : await api.ActualizarMedicamentoAsync(Id!.Value, Formulario);

            if (!resultado.Exito)
            {
                // Los errores de la API se pegan a su campo: "Nombre" -> "Formulario.Nombre".
                foreach (var (campo, mensajes) in resultado.Errores)
                    foreach (var mensaje in mensajes)
                        ModelState.AddModelError($"{nameof(Formulario)}.{campo}", mensaje);

                ModelState.AddModelError(string.Empty, resultado.Mensaje);
                return await RecargarAsync();
            }

            TempData["Aviso"] = resultado.Mensaje;
            return RedirectToPage("Index", new { resaltar = Id });
        }
        catch (ApiNoDisponibleException ex)
        {
            ModelState.AddModelError(string.Empty, ex.Message);
            return await RecargarAsync();
        }
    }

    // <button asp-page-handler="Eliminar"> llega a este método.
    public async Task<IActionResult> OnPostEliminarAsync()
    {
        if (EsNuevo) return RedirectToPage("Index");

        try
        {
            var resultado = await api.EliminarMedicamentoAsync(Id!.Value);
            TempData["Aviso"] = resultado.Mensaje;
            TempData["TipoAviso"] = resultado.Exito ? "exito" : "error";
        }
        catch (ApiNoDisponibleException ex)
        {
            TempData["Aviso"] = ex.Message;
            TempData["TipoAviso"] = "error";
        }
        return RedirectToPage("Index");
    }

    // Tras un error se vuelve a mostrar el formulario con lo que el usuario escribió.
    private async Task<IActionResult> RecargarAsync()
    {
        if (!EsNuevo)
        {
            try { Original = await api.ObtenerMedicamentoAsync(Id!.Value); }
            catch (ApiNoDisponibleException) { }
        }
        return Page();
    }
}
