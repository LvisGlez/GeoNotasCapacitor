/** Repository: acceso a las fotos guardadas en el servidor; la implementación vive en la capa data. */
export abstract class PhotoRepository {
  /** Obtiene una URL temporal para mostrar una foto del servidor. */
  abstract getSignedUrl(path: string): Promise<string>;
}
