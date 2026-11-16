# Funciones y prompts por persona

Complementa a [reparto-de-features.md](reparto-de-features.md). Para cada persona hay dos cosas:

- La tabla de funciones que crea o modifica.
- Un prompt listo para pegar en Claude Code o en Antigravity.

## Cómo usar el prompt

1. Actualiza `main` y crea la rama de tu primera historia:

   ```bash
   git checkout main
   git pull
   git checkout -b feature/HU03-crear-nota
   npm install
   ```

2. Pide el archivo `.env` a quien administra Supabase y ponlo en la raíz del proyecto. Pásenlo por mensaje privado, nunca por git.
3. Abre Claude Code en la raíz del proyecto (`claude`) o abre la carpeta en Antigravity.
4. Pega tu prompt completo y, al final, indica con qué historia empezar, por ejemplo: `Empieza solo con HU03.`
5. Revisa el plan que te proponga antes de aceptar cambios.
6. Cuando termine, prueba con `npm start`, y sigue el [flujo de Git](reparto-de-features.md#flujo-de-git-para-cada-cambio): commit, pull request y merge.
7. Para la siguiente historia, crea una rama nueva y dile: `Sigue con HU04.`

Todos los prompts incluyen las mismas reglas del proyecto, para que cada uno funcione por sí solo.

## Persona 1: F2 Gestión de notas

Ramas: `feature/HU03-crear-nota`, `feature/HU04-ver-detalle`, `feature/HU05-editar-nota`, `feature/HU06-eliminar-nota`.

| Archivo                                            | Funciones                                                        | Acción                       |
| -------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------- |
| `features/notes/note-editor/note-editor.page.ts`   | `draft` (signal), `patch(changes)`, `save()`                     | Nuevo, reemplaza el marcador |
| `features/notes/note-editor/note-editor.page.html` | Campos de título y contenido, botón Guardar, zona de componentes | Reemplaza el marcador        |
| `features/notes/note-detail/note-detail.page.ts`   | `note` (ya existe), `remove()`                                   | Agregar                      |
| `features/notes/note-detail/note-detail.page.html` | Título, contenido, fecha, Editar, Eliminar, zona de componentes  | Reemplaza el marcador        |
| Usa sin modificar                                  | `NotesStore.findById()`, `save()`, `remove()`, `createNote()`    | -                            |

```text
Soy la Persona 1 del equipo de GeoNotas. Me toca F2 Gestión de notas: HU03 Crear nota, HU04 Ver detalle, HU05 Editar nota y HU06 Eliminar nota.

Reglas del proyecto:
- Antes de escribir código, lee README.md, docs/reparto-de-features.md y los archivos que menciono abajo. Muéstrame un plan corto y espera mi visto bueno.
- Trabaja una historia a la vez y detente al terminar cada una, para que yo haga el commit y el pull request.
- Stack: Angular 22 (standalone, signals, input() y output(), control flow @if y @for, zoneless), Ionic 9 (los componentes se importan desde '@ionic/angular'), Capacitor 8, Dexie y Supabase.
- Capas: domain no importa Angular, Ionic, Capacitor, Dexie ni Supabase. Las páginas y componentes usan NotesStore, casos de uso o servicios de device/; nunca importan nada de data/.
- Cada función lleva un solo comentario breve que diga para qué sirve. Sin emojis. Textos de la interfaz en español.
- No modifiques domain/models/note.ts ni supabase/schema.sql. Solo toca los archivos de mi lista; si necesitas otro, pregúntame antes.
- Agrega pruebas con Vitest para la lógica nueva. Si renderizas componentes de Ionic en una prueba, agrega provideIonicAngular() a los providers de TestBed.
- Al terminar ejecuta npm run lint, npm test -- --watch=false y npm run build, y corrige hasta que pasen. No hagas commit ni push.
- Termina con un resumen de los archivos que cambiaste y de cómo probarlo en el navegador y en el teléfono.

Punto de partida:
- features/notes/note-editor/ y features/notes/note-detail/ son marcadores. La ruta /notes/new abre el editor vacío, /notes/:id el detalle y /notes/:id/edit el editor de una nota existente. El id llega como input() gracias a withComponentInputBinding.
- NotesStore (features/notes/state/notes.store.ts) ya tiene findById(id), save(note) y remove(id). No lo modifiques.
- createNote(id) de domain/models/note.ts crea una nota vacía.

Qué hacer:
1. HU03 y HU05, el editor (note-editor.page.ts y .html):
   - Una signal draft con la nota en edición: si hay id, la de store.findById(id); si no, createNote(crypto.randomUUID()). Cárgala una sola vez, para que una sincronización no borre lo que el usuario está escribiendo.
   - patch(changes: Partial<Note>), que combina los cambios en draft. Lo usarán los componentes de foto, ubicación y recordatorio de mis compañeros: <app-note-photo-field [note]="draft()" (changed)="patch($event)" />.
   - Campos de título (ion-input) y contenido (ion-textarea).
   - save(), que llama a store.save(draft()), muestra el error si falta el título y regresa a la lista.
   - En la plantilla, un bloque marcado con un comentario HTML donde irán los componentes de mis compañeros.
2. HU04, el detalle (note-detail.page.ts y .html): título, contenido, fecha de la última modificación y botón Editar (ya existe). Si la nota no existe, muestra "Nota no encontrada". También un bloque marcado para los componentes de solo lectura de mis compañeros, por ejemplo <app-note-photo [note]="current" />.
3. HU06, eliminar: botón Eliminar en el detalle con confirmación (AlertController). Llama a store.remove(id) y navega a /notes.
4. Pruebas: como mínimo, patch y save del editor, con un NotesStore falso en TestBed.

Archivos que puedo tocar: features/notes/note-editor/*, features/notes/note-detail/* y sus pruebas.
```

## Persona 2: F3 Fotografía

Ramas: `feature/HU07-tomar-foto`, `feature/HU08-ver-foto`.

| Archivo                                          | Funciones                                                                               | Acción  |
| ------------------------------------------------ | --------------------------------------------------------------------------------------- | ------- |
| `shared/components/note-photo-field/`            | `takePhoto()`, `removePhoto()`, vista previa                                            | Nuevo   |
| `shared/components/note-photo/`                  | Carga de la URL (local o firmada)                                                       | Nuevo   |
| `domain/repositories/photo.repository.ts`        | `getSignedUrl(path)` (abstracta)                                                        | Nuevo   |
| `domain/use-cases/get-photo-url.use-case.ts`     | `execute(path)`                                                                         | Nuevo   |
| `data/repositories/photo.repository.impl.ts`     | `getSignedUrl(path)`                                                                    | Nuevo   |
| `app.config.ts`                                  | Dos providers                                                                           | Agregar |
| `note-editor.page.html`, `note-detail.page.html` | Una línea en cada una para integrar                                                     | Agregar |
| Usa sin modificar                                | `CameraService.takePhoto()`, `getDisplayUrl()`, `PhotoStorageDataSource.getSignedUrl()` | -       |

```text
Soy la Persona 2 del equipo de GeoNotas. Me toca F3 Fotografía: HU07 Tomar foto y HU08 Ver foto.

Reglas del proyecto:
- Antes de escribir código, lee README.md, docs/reparto-de-features.md y los archivos que menciono abajo. Muéstrame un plan corto y espera mi visto bueno.
- Trabaja una historia a la vez y detente al terminar cada una, para que yo haga el commit y el pull request.
- Stack: Angular 22 (standalone, signals, input() y output(), control flow @if y @for, zoneless), Ionic 9 (los componentes se importan desde '@ionic/angular'), Capacitor 8, Dexie y Supabase.
- Capas: domain no importa Angular, Ionic, Capacitor, Dexie ni Supabase. Las páginas y componentes usan NotesStore, casos de uso o servicios de device/; nunca importan nada de data/.
- Cada función lleva un solo comentario breve que diga para qué sirve. Sin emojis. Textos de la interfaz en español.
- No modifiques domain/models/note.ts ni supabase/schema.sql. Solo toca los archivos de mi lista; si necesitas otro, pregúntame antes.
- Agrega pruebas con Vitest para la lógica nueva. Si renderizas componentes de Ionic en una prueba, agrega provideIonicAngular() a los providers de TestBed.
- Al terminar ejecuta npm run lint, npm test -- --watch=false y npm run build, y corrige hasta que pasen. No hagas commit ni push.
- Termina con un resumen de los archivos que cambiaste y de cómo probarlo en el navegador y en el teléfono.

Punto de partida:
- device/camera.service.ts: takePhoto(noteId) toma la foto, la guarda con Filesystem y devuelve su ruta local. getDisplayUrl(path) devuelve una URL que el WebView puede mostrar.
- data/remote/photo.storage-datasource.ts: getSignedUrl(path) genera una URL temporal del bucket privado note-photos.
- La sincronización (NoteRepositoryImpl) ya sube la foto cuando la nota tiene localPhotoPath y photoPath es null. No la modifiques: es de la Persona 4.
- Note tiene localPhotoPath (ruta en el teléfono) y photoPath (ruta en Storage).

Qué hacer:
1. HU07: componente shared/components/note-photo-field/note-photo-field.component.ts (selector app-note-photo-field):
   - note = input.required<Note>() y changed = output<Partial<Note>>().
   - takePhoto(): usa CameraService.takePhoto(note().id) y emite { localPhotoPath: ruta, photoPath: null }.
   - removePhoto(): emite { localPhotoPath: null, photoPath: null }.
   - Vista previa y botones Tomar foto, Cambiar y Quitar. Si el usuario cancela la cámara o niega el permiso, muestra un mensaje sin romper nada.
2. HU08: componente shared/components/note-photo/note-photo.component.ts (selector app-note-photo), de solo lectura:
   - Si hay localPhotoPath, usa CameraService.getDisplayUrl().
   - Si solo hay photoPath (una nota que vino de otro dispositivo), obtén una URL firmada con un caso de uso nuevo:
     - domain/repositories/photo.repository.ts con abstract class PhotoRepository { abstract getSignedUrl(path: string): Promise<string> }.
     - domain/use-cases/get-photo-url.use-case.ts con GetPhotoUrlUseCase y execute(path).
     - data/repositories/photo.repository.impl.ts con PhotoRepositoryImpl, que usa PhotoStorageDataSource.getSignedUrl().
     - En app.config.ts agrega { provide: PhotoRepository, useClass: PhotoRepositoryImpl } y el provider del caso de uso con useFactory, igual que los demás. Solo agrega, sin reordenar.
   - Si no hay foto, no muestra nada.
3. Pruebas: GetPhotoUrlUseCase con un PhotoRepository falso, y app-note-photo con un CameraService falso.

Mientras la Persona 1 no termine el editor (HU03) y el detalle (HU04), prueba tus componentes solo con pruebas unitarias. Cuando estén en main, intégralos con una línea:
- En el editor: <app-note-photo-field [note]="draft()" (changed)="patch($event)" />
- En el detalle: <app-note-photo [note]="current" />

Archivos que puedo tocar: shared/components/note-photo-field/*, shared/components/note-photo/*, device/camera.service.ts, los tres archivos nuevos de domain y data, los providers de app.config.ts y, solo para integrar, una línea en note-editor.page.html y otra en note-detail.page.html.
```

## Persona 3: F4 Ubicación y F5 Recordatorios

Ramas: `feature/HU09-registrar-ubicacion`, `feature/HU10-abrir-en-mapas`, `feature/HU11-programar-recordatorio`, `feature/HU12-abrir-desde-notificacion`, `feature/HU19-reprogramar-recordatorios`.

| Archivo                                          | Funciones                                                                                                                           | Acción    |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | --------- |
| `shared/components/note-location-field/`         | `useCurrentLocation()`, `clearLocation()`                                                                                           | Nuevo     |
| `shared/components/note-location/`               | `openInMaps()`                                                                                                                      | Nuevo     |
| `shared/components/note-reminder-field/`         | `setReminder(value)`, `clearReminder()`                                                                                             | Nuevo     |
| `device/reminder.service.ts`                     | `onNotificationTap(handler)`, `rescheduleAll(notes)`                                                                                | Agregar   |
| `app.ts`                                         | Registrar `onNotificationTap` para abrir la nota                                                                                    | Modificar |
| `features/notes/state/notes.store.ts`            | Llamar a `rescheduleAll` al final de `sync()` (solo HU19)                                                                           | Una línea |
| `note-editor.page.html`, `note-detail.page.html` | Una línea por componente para integrar                                                                                              | Agregar   |
| Usa sin modificar                                | `LocationService.getCurrentPosition()`, `MapsLauncherService.open()`, `ReminderService.schedule()` y `cancel()`, pipe `coordinates` | -         |

```text
Soy la Persona 3 del equipo de GeoNotas. Me tocan F4 Ubicación y F5 Recordatorios: HU09 Registrar ubicación, HU10 Abrir en mapas, HU11 Programar recordatorio, HU12 Abrir la nota desde la notificación y, al final, HU19 Reprogramar recordatorios tras sincronizar.

Reglas del proyecto:
- Antes de escribir código, lee README.md, docs/reparto-de-features.md y los archivos que menciono abajo. Muéstrame un plan corto y espera mi visto bueno.
- Trabaja una historia a la vez y detente al terminar cada una, para que yo haga el commit y el pull request.
- Stack: Angular 22 (standalone, signals, input() y output(), control flow @if y @for, zoneless), Ionic 9 (los componentes se importan desde '@ionic/angular'), Capacitor 8, Dexie y Supabase.
- Capas: domain no importa Angular, Ionic, Capacitor, Dexie ni Supabase. Las páginas y componentes usan NotesStore, casos de uso o servicios de device/; nunca importan nada de data/.
- Cada función lleva un solo comentario breve que diga para qué sirve. Sin emojis. Textos de la interfaz en español.
- No modifiques domain/models/note.ts ni supabase/schema.sql. Solo toca los archivos de mi lista; si necesitas otro, pregúntame antes.
- Agrega pruebas con Vitest para la lógica nueva. Si renderizas componentes de Ionic en una prueba, agrega provideIonicAngular() a los providers de TestBed.
- Al terminar ejecuta npm run lint, npm test -- --watch=false y npm run build, y corrige hasta que pasen. No hagas commit ni push.
- Termina con un resumen de los archivos que cambiaste y de cómo probarlo en el navegador y en el teléfono.

Punto de partida:
- device/location.service.ts: getCurrentPosition() devuelve { latitude, longitude } y pide el permiso si hace falta.
- device/maps-launcher.service.ts: open(point, label) abre la app de mapas con una URL geo: (en el navegador abre Google Maps).
- device/reminder.service.ts (patrón Facade): schedule(note, at) y cancel(noteId). Ya maneja los permisos y los ids, y cada notificación lleva extra.noteId.
- NotesStore.save() ya programa o cancela el recordatorio según reminderAt, y remove() lo cancela.
- shared/pipes/coordinates.pipe.ts formatea las coordenadas.

Qué hacer:
1. HU09: shared/components/note-location-field/ (selector app-note-location-field) con note = input.required<Note>() y changed = output<Partial<Note>>(). useCurrentLocation() emite { latitude, longitude } y clearLocation() emite { latitude: null, longitude: null }. Muestra un indicador mientras obtiene la ubicación y un mensaje si falla o si se niega el permiso.
2. HU10: shared/components/note-location/ (selector app-note-location), de solo lectura: las coordenadas con el pipe coordinates y un botón Abrir en mapas que llama a MapsLauncherService.open() con el título de la nota. Si no hay ubicación, no muestra nada.
3. HU11: shared/components/note-reminder-field/ (selector app-note-reminder-field): ion-datetime con fecha y hora que no permita fechas pasadas. setReminder(value) emite { reminderAt } en milisegundos y clearReminder() emite { reminderAt: null }.
4. HU12: en ReminderService agrega onNotificationTap(handler: (noteId: string) => void), que escuche localNotificationActionPerformed y entregue extra.noteId. Regístralo en el constructor de app.ts para navegar a /notes/:id.
5. HU19 (no empezar hasta que la HU14 de la Persona 4 esté en main): agrega rescheduleAll(notes: Note[]) en ReminderService, que programe las notas con reminderAt en el futuro. Llámalo en NotesStore.sync() al terminar la sincronización.
6. Pruebas: los tres componentes, con LocationService y MapsLauncherService falsos en TestBed.

Cuando la HU03 y la HU04 de la Persona 1 estén en main, integra los componentes con una línea cada uno:
- En el editor: <app-note-location-field [note]="draft()" (changed)="patch($event)" /> y <app-note-reminder-field [note]="draft()" (changed)="patch($event)" />
- En el detalle: <app-note-location [note]="current" />

Archivos que puedo tocar: device/location.service.ts, device/maps-launcher.service.ts, device/reminder.service.ts, shared/components/note-location-field/*, shared/components/note-location/*, shared/components/note-reminder-field/*, app.ts y, solo para integrar, una línea por componente en note-editor.page.html y note-detail.page.html. Para HU19, solo el método sync() de NotesStore.
```

## Persona 4: F6 Sin conexión y sincronización

Ramas: `feature/HU13-estado-sincronizacion`, `feature/HU14-sincronizacion-confiable`, `feature/HU15-datos-por-usuario`.

| Archivo                                          | Funciones                                             | Acción             |
| ------------------------------------------------ | ----------------------------------------------------- | ------------------ |
| `features/notes/notes-list/notes-list.page.ts`   | `refresh(event)`, aviso de errores, `signOut()`       | Agregar, modificar |
| `features/notes/notes-list/notes-list.page.html` | `ion-refresher` e `ion-progress-bar` (barra superior) | Agregar            |
| `data/repositories/note.repository.impl.ts`      | `sync()`, `push()`, `clearLocal()`                    | Modificar, agregar |
| `data/local/note.local-datasource.ts`            | `clear()`                                             | Agregar            |
| `domain/repositories/note.repository.ts`         | `clearLocal()` (abstracta)                            | Agregar            |
| `domain/use-cases/clear-local-notes.use-case.ts` | `execute()`                                           | Nuevo              |
| `features/notes/state/notes.store.ts`            | `clearLocalData()`                                    | Agregar            |
| `app.config.ts`                                  | Un provider                                           | Agregar            |
| `data/repositories/note.repository.impl.spec.ts` | Pruebas de la sincronización                          | Nuevo              |
| `domain/use-cases/save-note.use-case.spec.ts`    | `clearLocal()` en el repositorio falso                | Agregar            |

```text
Soy la Persona 4 del equipo de GeoNotas. Me toca F6 Sin conexión y sincronización: HU13 Estado de la sincronización, HU14 Sincronización confiable y HU15 Datos separados por usuario.

Reglas del proyecto:
- Antes de escribir código, lee README.md, docs/reparto-de-features.md y los archivos que menciono abajo. Muéstrame un plan corto y espera mi visto bueno.
- Trabaja una historia a la vez y detente al terminar cada una, para que yo haga el commit y el pull request.
- Stack: Angular 22 (standalone, signals, input() y output(), control flow @if y @for, zoneless), Ionic 9 (los componentes se importan desde '@ionic/angular'), Capacitor 8, Dexie y Supabase.
- Capas: domain no importa Angular, Ionic, Capacitor, Dexie ni Supabase. Las páginas y componentes usan NotesStore, casos de uso o servicios de device/; nunca importan nada de data/.
- Cada función lleva un solo comentario breve que diga para qué sirve. Sin emojis. Textos de la interfaz en español.
- No modifiques domain/models/note.ts ni supabase/schema.sql. Solo toca los archivos de mi lista; si necesitas otro, pregúntame antes.
- Agrega pruebas con Vitest para la lógica nueva. Si renderizas componentes de Ionic en una prueba, agrega provideIonicAngular() a los providers de TestBed.
- Al terminar ejecuta npm run lint, npm test -- --watch=false y npm run build, y corrige hasta que pasen. No hagas commit ni push.
- Termina con un resumen de los archivos que cambiaste y de cómo probarlo en el navegador y en el teléfono.

Punto de partida:
- NotesStore: sync() sincroniza si hay conexión; expone syncing, lastError e isOnline, y un effect sincroniza solo al volver la red.
- data/repositories/note.repository.impl.ts: sync() sube las notas pendientes con push() (incluida la foto) y descarga las remotas con mergeRemote().
- data/local/note.local-datasource.ts usa Dexie y Filesystem, y data/remote/ usa Supabase. Toda actualización o eliminación remota filtra por id y por user_id; mantenlo así.
- notes-list ya tiene el botón de sincronizar, el aviso de sin conexión y signOut().

Qué hacer:
1. HU13 en notes-list (solo en la barra superior y el área de la lista; los filtros debajo de la búsqueda son de la Persona 5):
   - ion-refresher con refresh(event), que llama a store.sync() y completa el refresher.
   - ion-progress-bar mientras store.syncing() sea true.
   - Un toast (ToastController) cuando store.lastError() tenga un mensaje.
2. HU14 en NoteRepositoryImpl:
   - Si una nota falla al subir, continúa con las demás y al final lanza un error que diga cuántas fallaron. No cambies SyncResult.
   - Al subir una nota eliminada que tenía photoPath, borra su foto con PhotoStorageDataSource.remove().
   - Pruebas de NoteRepositoryImpl con TestBed y versiones falsas de NoteLocalDataSource, NoteRemoteDataSource, PhotoStorageDataSource y AuthService: sube las pendientes, no pisa los cambios locales pendientes y continúa si una nota falla.
3. HU15, cerrar sesión sin dejar datos:
   - abstract clearLocal(): Promise<void> en NoteRepository.
   - clear() en NoteLocalDataSource, que vacía la tabla notes y borra la carpeta photos de Filesystem.
   - ClearLocalNotesUseCase en domain/use-cases/, registrado en app.config.ts.
   - clearLocalData() en NotesStore.
   - En notes-list.page.ts, signOut() intenta sincronizar primero. Si quedan notas pendientes (por ejemplo, sin conexión), pide confirmación porque se perderán. Después limpia los datos locales y cierra la sesión.
   - Agrega clearLocal() al FakeNoteRepository de domain/use-cases/save-note.use-case.spec.ts.

Archivos que puedo tocar: data/**, core/network/*, domain/repositories/note.repository.ts (solo para agregar clearLocal), domain/use-cases/clear-local-notes.use-case.ts (nuevo), los providers de app.config.ts, la parte de sincronización de features/notes/state/notes.store.ts, notes-list.page.* (barra superior, refresher y signOut) y save-note.use-case.spec.ts (solo el repositorio falso).
```

## Persona 5: F7 Búsqueda y filtrado, mejoras de F1

Ramas: `feature/HU16-filtros`, `feature/HU17-busqueda-sin-acentos`, `feature/HU18-mensajes-login`.

| Archivo                                          | Funciones                                                     | Acción             |
| ------------------------------------------------ | ------------------------------------------------------------- | ------------------ |
| `domain/use-cases/search-notes.use-case.ts`      | `execute()`, `normalize(text)`                                | Modificar, agregar |
| `domain/use-cases/search-notes.use-case.spec.ts` | Pruebas de texto, acentos y filtros                           | Nuevo              |
| `features/notes/notes-list/notes-list.page.ts`   | `toggleFilter(key)`                                           | Agregar            |
| `features/notes/notes-list/notes-list.page.html` | Chips de filtro y mensaje "Sin resultados" (bajo la búsqueda) | Agregar            |
| `core/auth/auth-errors.ts`                       | `toSpanishMessage(error)`                                     | Nuevo              |
| `features/auth/login/login.page.ts` y `.html`    | `canSubmit` (computed), uso de `toSpanishMessage` en `run()`  | Modificar          |
| Usa sin modificar                                | `NotesStore.filter`, `visibleNotes`, `updateFilter()`         | -                  |

```text
Soy la Persona 5 del equipo de GeoNotas. Me tocan F7 Búsqueda y filtrado y mejoras de F1: HU16 Filtrar por foto, ubicación y recordatorio, HU17 Búsqueda sin importar acentos y HU18 Mensajes de inicio de sesión en español.

Reglas del proyecto:
- Antes de escribir código, lee README.md, docs/reparto-de-features.md y los archivos que menciono abajo. Muéstrame un plan corto y espera mi visto bueno.
- Trabaja una historia a la vez y detente al terminar cada una, para que yo haga el commit y el pull request.
- Stack: Angular 22 (standalone, signals, input() y output(), control flow @if y @for, zoneless), Ionic 9 (los componentes se importan desde '@ionic/angular'), Capacitor 8, Dexie y Supabase.
- Capas: domain no importa Angular, Ionic, Capacitor, Dexie ni Supabase. Las páginas y componentes usan NotesStore, casos de uso o servicios de device/; nunca importan nada de data/.
- Cada función lleva un solo comentario breve que diga para qué sirve. Sin emojis. Textos de la interfaz en español.
- No modifiques domain/models/note.ts ni supabase/schema.sql. Solo toca los archivos de mi lista; si necesitas otro, pregúntame antes.
- Agrega pruebas con Vitest para la lógica nueva. Si renderizas componentes de Ionic en una prueba, agrega provideIonicAngular() a los providers de TestBed.
- Al terminar ejecuta npm run lint, npm test -- --watch=false y npm run build, y corrige hasta que pasen. No hagas commit ni push.
- Termina con un resumen de los archivos que cambiaste y de cómo probarlo en el navegador y en el teléfono.

Punto de partida:
- domain/use-cases/search-notes.use-case.ts filtra por texto (título y contenido) y por withPhoto, withLocation y withReminder de NoteFilter.
- NotesStore expone filter, visibleNotes y updateFilter(changes). La barra de búsqueda de notes-list ya filtra por texto.
- features/auth/login/ tiene el formulario de correo y contraseña y el botón de Google. core/auth/auth.service.ts lanza los errores de Supabase tal cual llegan, en inglés.

Qué hacer:
1. HU16 en notes-list (solo debajo de la barra de búsqueda; la barra superior es de la Persona 4):
   - Chips Con foto, Con ubicación y Con recordatorio, y toggleFilter(key) en notes-list.page.ts, que llama a store.updateFilter().
   - El mensaje "Sin resultados" cuando hay notas pero ninguna cumple el filtro, distinto del mensaje de lista vacía.
2. HU17 en SearchNotesUseCase:
   - Búsqueda que no distinga acentos ni mayúsculas ("camion" encuentra "Camión"), con una función privada normalize(text).
   - search-notes.use-case.spec.ts con pruebas de texto, de acentos y de cada filtro.
3. HU18, mensajes de inicio de sesión:
   - core/auth/auth-errors.ts con toSpanishMessage(error), que traduzca los errores comunes de Supabase (credenciales inválidas, correo no confirmado, usuario ya registrado, contraseña débil, demasiados intentos y sin conexión) y dé un mensaje genérico para el resto. Úsalo en el método run() de login.page.ts.
   - En login.page.ts, valida el correo y la contraseña (mínimo 6 caracteres) antes de llamar a Supabase, y desactiva Entrar y Crear cuenta mientras no sean válidos.
   - Pruebas de toSpanishMessage.

Archivos que puedo tocar: domain/use-cases/search-notes.use-case.ts y su prueba, la zona de filtros de notes-list.page.* (debajo de la barra de búsqueda), features/auth/login/*, core/auth/auth-errors.ts (nuevo) y su prueba.
```
