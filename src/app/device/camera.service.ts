import { Injectable } from '@angular/core';
import { Camera, CameraErrorCode } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';

@Injectable({ providedIn: 'root' })
export class CameraService {
  /** Toma una foto, la guarda en el almacenamiento privado de la app y devuelve su ruta. */
  async takePhoto(noteId: string): Promise<string> {
    const result = await Camera.takePhoto({
      quality: 70,
      targetWidth: 1280,
      targetHeight: 1280,
      correctOrientation: true,
    });
    if (!result.webPath) throw new Error('No se obtuvo la foto.');
    const photo = await (await fetch(result.webPath)).blob();
    const path = `photos/${noteId}.jpg`;
    await Filesystem.writeFile({
      path,
      data: await blobToBase64(photo),
      directory: Directory.Data,
      recursive: true,
    });
    return path;
  }

  /** Devuelve una URL que el WebView puede usar para mostrar una foto local. */
  async getDisplayUrl(path: string): Promise<string> {
    if (Capacitor.isNativePlatform()) {
      const { uri } = await Filesystem.getUri({ path, directory: Directory.Data });
      return Capacitor.convertFileSrc(uri);
    }
    const { data } = await Filesystem.readFile({ path, directory: Directory.Data });
    return typeof data === 'string' ? `data:image/jpeg;base64,${data}` : URL.createObjectURL(data);
  }
}

/** Traduce un error de la cámara a un mensaje en español para el usuario. */
export function toCameraErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  if (code === CameraErrorCode.TakePhotoCancelled || message.includes('cancel')) {
    return 'No se tomó ninguna foto.';
  }
  if (
    code === CameraErrorCode.CameraPermissionDenied ||
    message.includes('denied') ||
    message.includes('permission')
  ) {
    return 'Permite el acceso a la cámara en Ajustes.';
  }
  if (code === CameraErrorCode.NoCameraAvailable) {
    return 'Este dispositivo no tiene cámara.';
  }
  return 'No se pudo tomar la foto. Intenta de nuevo.';
}

/** Convierte un Blob en texto base64 sin el prefijo data:. */
function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
