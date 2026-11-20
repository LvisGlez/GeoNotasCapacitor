/** Repository: contrato de acceso a las fotos del servidor; la implementación vive en la capa data. */
export abstract class PhotoRepository {
  /** Devuelve una URL temporal para mostrar una foto guardada en el servidor. */
  abstract getSignedUrl(path: string): Promise<string>;
}
