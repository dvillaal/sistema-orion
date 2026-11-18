/**
 * Una regla de la asamblea impidió la acción. El mensaje está pensado para
 * mostrarse tal cual a quien la intentó.
 */
export class ErrorDeDominio extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = "ErrorDeDominio";
  }
}
