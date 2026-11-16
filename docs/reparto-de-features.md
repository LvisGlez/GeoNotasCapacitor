# Reparto de funcionalidades de GeoNotas

Plan para un equipo de 5 personas. Cada persona es dueña de una funcionalidad y de sus archivos, para trabajar en paralelo sin bloquearse. Las pocas dependencias que existen están en la sección [Dependencias](#dependencias), con la forma de evitar que bloqueen el trabajo.

## Punto de partida

Ya funciona:

- F1: inicio de sesión con correo y contraseña, y con Google (HU01 y HU02).
- La base de la arquitectura: Dexie, el cliente de Supabase, el repositorio con sincronización, el `NotesStore` con signals, las rutas con guard, la lista de notas con búsqueda por texto y los servicios de dispositivo (`CameraService`, `LocationService`, `ReminderService`, `MapsLauncherService`, `NetworkService`).

Lo que falta es, sobre todo, interfaz: el editor y el detalle de la nota todavía son marcadores.

El modelo `Note` (`domain/models/note.ts`) y la tabla `notes` (`supabase/schema.sql`) ya tienen todos los campos: foto, ubicación, recordatorio y sincronización. Nadie debería necesitar cambiarlos. Si alguien lo necesita, lo acuerda antes con todo el equipo, porque afecta a todos.

## Resumen

| Persona   | Funcionalidad                         | Historias         | Depende de                                                            |
| --------- | ------------------------------------- | ----------------- | --------------------------------------------------------------------- |
| Persona 1 | F2 Gestión de notas                   | HU03 a HU06       | Nadie                                                                 |
| Persona 2 | F3 Fotografía                         | HU07 y HU08       | Solo para integrar: el editor de Persona 1                            |
| Persona 3 | F4 Ubicación y F5 Recordatorios       | HU09 a HU12, HU19 | Solo para integrar: el editor de Persona 1; HU19 depende de Persona 4 |
| Persona 4 | F6 Sin conexión y sincronización      | HU13 a HU15       | Nadie                                                                 |
| Persona 5 | F7 Búsqueda y filtrado, mejoras de F1 | HU16 a HU18       | Nadie                                                                 |

## Persona 1: F2 Gestión de notas

Es dueña del editor y del detalle, donde Persona 2 y Persona 3 integran sus componentes.

| HU   | Historia      | Criterio de aceptación                                                                                                    |
| ---- | ------------- | ------------------------------------------------------------------------------------------------------------------------- |
| HU03 | Crear nota    | Formulario con título y contenido; Guardar llama a `NotesStore.save()` y regresa a la lista; sin título muestra un error. |
| HU04 | Ver detalle   | Muestra título, contenido y fecha de la última modificación; botón Editar.                                                |
| HU05 | Editar nota   | El editor carga la nota por id con `NotesStore.findById()` y guarda los cambios.                                          |
| HU06 | Eliminar nota | Botón Eliminar en el detalle con confirmación; llama a `NotesStore.remove()` y regresa a la lista.                        |

- Archivos: `features/notes/note-editor/` y `features/notes/note-detail/`.
- Primera entrega: en HU03, el editor maneja la nota en edición con una signal `draft` y un método `patch(changes: Partial<Note>)`. Así los demás pueden conectar sus componentes (ver [Contrato de los componentes](#contrato-de-los-componentes)). Conviene subir este PR en los primeros días del sprint.

## Persona 2: F3 Fotografía

| HU   | Historia   | Criterio de aceptación                                                                                                                                 |
| ---- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| HU07 | Tomar foto | Componente `app-note-photo-field` con los botones Tomar foto, Cambiar y Quitar, y vista previa. Usa `CameraService.takePhoto()`.                       |
| HU08 | Ver foto   | Componente `app-note-photo` para el detalle. Muestra la foto local o, si la nota viene de otro dispositivo, la del bucket privado con una URL firmada. |

- Archivos: `shared/components/note-photo-field/`, `shared/components/note-photo/` y `device/camera.service.ts`.
- Para la foto remota, el componente no debe importar nada de `data/`. Crea un caso de uso `get-photo-url` en `domain/` con su implementación en `data/`, que use `PhotoStorageDataSource.getSignedUrl()`, y regístralo en `app.config.ts`.
- El componente del editor emite `{ localPhotoPath, photoPath: null }` al tomar una foto y `{ localPhotoPath: null, photoPath: null }` al quitarla. La subida a Storage ya la hace la sincronización.

## Persona 3: F4 Ubicación y F5 Recordatorios

| HU   | Historia                                   | Criterio de aceptación                                                                                                                                                              |
| ---- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HU09 | Registrar ubicación                        | Componente `app-note-location-field` con Usar mi ubicación y Quitar; emite `{ latitude, longitude }`.                                                                               |
| HU10 | Abrir en mapas                             | Componente `app-note-location` para el detalle: muestra las coordenadas (pipe `coordinates`) y abre la app de mapas con `MapsLauncherService.open()`.                               |
| HU11 | Programar recordatorio                     | Componente `app-note-reminder-field` con fecha y hora (`ion-datetime`) y Quitar; emite `{ reminderAt }` en milisegundos. `NotesStore.save()` ya programa o cancela la notificación. |
| HU12 | Abrir la nota desde la notificación        | Al tocar la notificación se abre `/notes/:id`; el id ya viaja en `extra.noteId`. Se agrega en `ReminderService`.                                                                    |
| HU19 | Reprogramar recordatorios tras sincronizar | Las notas que llegan de otro dispositivo con `reminderAt` futuro programan su notificación. Ver dependencias.                                                                       |

- Archivos: `device/location.service.ts`, `device/maps-launcher.service.ts`, `device/reminder.service.ts`, `shared/components/note-location-field/`, `shared/components/note-location/`, `shared/components/note-reminder-field/` y `app.ts` (para HU12).

## Persona 4: F6 Sin conexión y sincronización

| HU   | Historia                    | Criterio de aceptación                                                                                                                                                                                                    |
| ---- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HU13 | Estado de la sincronización | En la lista: indicador mientras sincroniza, deslizar hacia abajo para sincronizar (`ion-refresher`) y aviso si falla (`NotesStore.lastError`).                                                                            |
| HU14 | Sincronización confiable    | Pruebas de `NoteRepositoryImpl` con datasources falsos: subir pendientes, descargar y no pisar cambios locales. Una nota que falle no detiene a las demás. Al sincronizar una nota eliminada se borra su foto de Storage. |
| HU15 | Datos separados por usuario | Al cerrar sesión se borran las notas y fotos locales, para que otra cuenta en el mismo teléfono no las vea.                                                                                                               |

- Archivos: `data/` (local, remote, mappers y repositories), `core/network/`, la parte de sincronización de `features/notes/state/notes.store.ts` y la barra superior de `notes-list`.
- HU15 agrega un método a `NoteRepository`. En el mismo PR hay que actualizar el `FakeNoteRepository` de `save-note.use-case.spec.ts` y avisar al equipo.

## Persona 5: F7 Búsqueda y filtrado, mejoras de F1

| HU   | Historia                                   | Criterio de aceptación                                                                                                                                                  |
| ---- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HU16 | Filtrar por foto, ubicación y recordatorio | Chips debajo de la barra de búsqueda que llaman a `NotesStore.updateFilter()`. Si el filtro no encuentra nada, se muestra "Sin resultados", distinto de la lista vacía. |
| HU17 | Búsqueda sin importar acentos              | "camion" encuentra "camión". Incluye pruebas unitarias de `SearchNotesUseCase`.                                                                                         |
| HU18 | Mensajes de inicio de sesión en español    | Traduce los errores de Supabase (por ejemplo, "Invalid login credentials" pasa a "Correo o contraseña incorrectos") y valida correo y contraseña antes de enviar.       |

- Archivos: `domain/use-cases/search-notes.use-case.ts` y su prueba, la zona de filtros de `notes-list`, `features/auth/login/` y `core/auth/auth-errors.ts` (nuevo).

## Contrato de los componentes

Para que Persona 2 y Persona 3 no dependan del editor mientras trabajan, cada campo de la nota es un componente independiente con esta forma:

```ts
// Campo editable: lo monta el editor de Persona 1
export class NotePhotoFieldComponent {
  readonly note = input.required<Note>();
  readonly changed = output<Partial<Note>>();
}

// Vista de solo lectura: la monta el detalle de Persona 1
export class NotePhotoComponent {
  readonly note = input.required<Note>();
}
```

Integrarlos cuesta una línea por componente:

```html
<!-- note-editor.page.html -->
<app-note-photo-field [note]="draft()" (changed)="patch($event)" />
<app-note-location-field [note]="draft()" (changed)="patch($event)" />
<app-note-reminder-field [note]="draft()" (changed)="patch($event)" />

<!-- note-detail.page.html -->
<app-note-photo [note]="current" />
<app-note-location [note]="current" />
```

| Componente                | Campos que emite              |
| ------------------------- | ----------------------------- |
| `app-note-photo-field`    | `localPhotoPath`, `photoPath` |
| `app-note-location-field` | `latitude`, `longitude`       |
| `app-note-reminder-field` | `reminderAt`                  |

## Dependencias

| Quién            | Depende de                                  | Tipo                       | Cómo evitar el bloqueo                                                                                                                                             |
| ---------------- | ------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Persona 2 y 3    | Editor y detalle de Persona 1 (HU03 y HU04) | Solo para integrar         | Desarrollan y prueban sus componentes por separado, con pruebas unitarias. Los integran con una línea en cuanto HU03 y HU04 estén en `main`.                       |
| Persona 3 (HU19) | Persona 4 (HU14)                            | Real                       | Es la única dependencia real: reprogramar los recordatorios necesita saber cuándo termina la sincronización. Se hace al final, cuando HU11 y HU14 estén en `main`. |
| Persona 5 (HU16) | Notas con foto, ubicación o recordatorio    | Solo para probar en la app | Prueba con pruebas unitarias, o crea notas de prueba en Supabase (Table Editor > notes) y sincroniza.                                                              |
| Todo el equipo   | Persona 4 (HU15)                            | Aviso                      | HU15 cambia `NoteRepository`; Persona 4 actualiza los repositorios falsos de las pruebas en el mismo PR.                                                           |

Fuera de estas, ninguna historia depende de otra.

## Archivos compartidos

| Archivo                                        | Quién lo toca                                         | Regla                                                               |
| ---------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------- |
| `note-editor.page.*`, `note-detail.page.*`     | Persona 1, y una línea cada una Persona 2 y Persona 3 | Persona 1 decide la estructura; los demás solo agregan su etiqueta. |
| `notes-list.page.*`                            | Persona 4 (barra superior) y Persona 5 (filtros)      | Cada quien trabaja en su zona del template.                         |
| `notes.store.ts`                               | Persona 4 (sincronización) y Persona 3 (HU19)         | HU19 entra después de HU14.                                         |
| `app.config.ts`                                | Persona 2 y Persona 4, si agregan casos de uso        | Solo agregar providers, sin reordenar.                              |
| `domain/models/note.ts`, `supabase/schema.sql` | Nadie                                                 | Cualquier cambio se acuerda con todo el equipo.                     |

## Orden sugerido

| Sprint   | Historias                                                                                                            |
| -------- | -------------------------------------------------------------------------------------------------------------------- |
| Sprint 1 | Hecho: estructura base, HU01 y HU02.                                                                                 |
| Sprint 2 | HU03 (lo antes posible), HU04, HU07, HU09, HU11, HU13, HU16.                                                         |
| Sprint 3 | HU05, HU06, HU08, HU10, HU12, HU14, HU15, HU17, HU18, y la integración de los componentes en el editor y el detalle. |
| Sprint 4 | HU19, pruebas en el teléfono con la lista de verificación del README, corrección de errores y APK final.             |

## Flujo de Git para cada cambio

Cada historia, y cada integración de un componente, sigue estos pasos: rama, commits, pull request y merge. Nadie hace commit directamente en `main`.

1. Actualiza `main`:

   ```bash
   git checkout main
   git pull origin main
   ```

2. Crea la rama de la historia:

   ```bash
   git checkout -b feature/HU07-tomar-foto
   ```

3. Haz commits pequeños mientras avanzas. Usa el prefijo del tipo de cambio (`feat`, `fix`, `docs`, `chore`, `refactor` o `test`) y pon la historia al final:

   ```bash
   git add src/app/shared/components/note-photo-field
   git commit -m "feat: tomar foto desde el editor (HU07)"
   ```

   Antes de cada commit revisa con `git status` que no vayan `.env` ni `src/environments/environment.ts`.

4. Antes de subir, trae a tu rama lo último de `main` y verifica que todo pase:

   ```bash
   git fetch origin
   git merge origin/main
   npm run lint
   npm test -- --watch=false
   npm run build
   ```

   Si hay conflictos, resuélvelos y termina el merge con `git add` y `git commit`.

5. Sube la rama:

   ```bash
   git push -u origin feature/HU07-tomar-foto
   ```

6. Abre el pull request hacia `main`, en GitHub o con `gh pr create --base main --fill`. Llena la plantilla de `.github/pull_request_template.md` y pide la revisión de otro integrante.

7. Cuando esté aprobado, haz el merge con "Create a merge commit" en GitHub, o con `gh pr merge --merge --delete-branch`.

8. Regresa a `main`, actualízalo y borra tu rama local:

   ```bash
   git checkout main
   git pull origin main
   git branch -d feature/HU07-tomar-foto
   ```

Reglas:

- Una rama, un pull request y un merge por historia.
- La integración de un componente en el editor o en el detalle va en su propia rama, por ejemplo `feature/HU07-integrar-foto`.
- Mejor varios merges pequeños que uno grande al final del sprint.
- Si tocas un archivo compartido (ver [Archivos compartidos](#archivos-compartidos)), repite el paso 4 justo antes de abrir el pull request.
- Quien administra el repositorio puede proteger `main` en GitHub, en Settings > Branches, para exigir un pull request con al menos una aprobación.
