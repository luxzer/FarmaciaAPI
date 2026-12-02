namespace FarmaciaRazor.Servicios;

// Se lanza cuando FarmaciaAPI no responde (apagada, puerto equivocado o tiempo agotado).
public class ApiNoDisponibleException(string mensaje, Exception? interna = null) : Exception(mensaje, interna);
