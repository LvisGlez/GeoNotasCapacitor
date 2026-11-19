import { Injectable } from '@angular/core';
import { Camera } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { type PermissionAccess, toPermissionAccess } from './permission-access';

@Injectable({ providedIn: 'root' })
export class CameraService {
  /** Consulta el permiso de la cámara; en el navegador no hace falta porque se usa el selector de fotos. */
  async checkPermission(): Promise<PermissionAccess> {
    if (!Capacitor.isNativePlatform()) return 'granted';
    try {
      return toPermissionAccess((await Camera.checkPermissions()).camera);
    } catch {
      return 'unsupported';
    }
  }

  /** Pide el permiso de la cámara en el teléfono. */
  async requestPermission(): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) return true;
    const { camera } = await Camera.requestPermissions({ permissions: ['camera'] });
    return camera === 'granted';
  }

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
    // Un nombre nuevo en cada foto, para que la vista previa cambie al reemplazarla.
    const path = `photos/${noteId}-${Date.now()}.jpg`;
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

/** Convierte un Blob en texto base64 sin el prefijo data:. */
function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
