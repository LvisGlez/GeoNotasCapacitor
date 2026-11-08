# GeoNotas

GeoNotas es una aplicación móvil para Android que registra notas con fotografía, ubicación GPS y recordatorios. Funciona primero sin conexión: todo se guarda en el dispositivo y se sincroniza con Supabase cuando hay internet.

Está construida con Angular, Ionic y Capacitor, y reemplaza a una versión anterior escrita en Kotlin. Conserva su arquitectura y sus patrones; solo cambia la tecnología.

## Problemática y funcionalidades

Estudiantes y personal que trabaja en campo tienen sus fotos, anotaciones, ubicaciones y pendientes repartidos en varias aplicaciones. La información queda sin contexto y sin respaldo, y muchas veces se captura en lugares sin cobertura.

| Clave | Funcionalidad                     | Descripción                                                                                                                                          |
| ----- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1    | Registro e inicio de sesión       | Cuenta con correo y contraseña, o inicio de sesión con Google, mediante Supabase Auth.                                                               |
| F2    | Gestión de notas                  | Crear, consultar, editar y eliminar notas.                                                                                                           |
| F3    | Captura de fotografía             | Foto con `@capacitor/camera`, guardada en el dispositivo con `@capacitor/filesystem` hasta que se sincroniza.                                        |
| F4    | Registro de ubicación             | Coordenadas con `@capacitor/geolocation` y apertura en la app de mapas con una URL `geo:`.                                                           |
| F5    | Recordatorios                     | Notificaciones programadas con `@capacitor/local-notifications`.                                                                                     |
| F6    | Uso sin conexión y sincronización | Dexie (IndexedDB) en el dispositivo; Supabase PostgreSQL y Storage en la nube. `@capacitor/network` dispara la sincronización al volver la conexión. |
| F7    | Búsqueda y filtrado               | Búsqueda por texto y filtros por foto, ubicación o recordatorio.                                                                                     |

Estado actual: esta es la estructura base. La arquitectura, la base local, el cliente de Supabase, los servicios del dispositivo, las rutas con guard y el inicio de sesión ya funcionan. Las pantallas de notas todavía son marcadores que se completarán en las historias de usuario.

## Tecnologías y versiones

| Área                  | Tecnología                                  | Versión                 |
| --------------------- | ------------------------------------------- | ----------------------- |
| Framework web         | Angular (standalone, signals, zoneless)     | 22.2.4 (CLI 22.2.6)     |
| Lenguaje              | TypeScript (modo estricto)                  | 6.0.3                   |
| Interfaz móvil        | Ionic Angular (standalone) e Ionicons       | 9.0.10 y 8.1.0          |
| Contenedor nativo     | Capacitor (core, cli, android)              | 8.6.0                   |
| Plugins de Capacitor  | camera, filesystem, geolocation             | 8.2.6, 8.1.5, 8.2.4     |
|                       | local-notifications, network, preferences   | 8.3.1, 8.0.1, 8.0.1     |
|                       | app, browser (regreso de Google)            | 8.1.2, 8.0.5            |
| Backend               | @supabase/supabase-js                       | 2.119.0                 |
| Base local            | Dexie (IndexedDB)                           | 4.4.7                   |
| Programación reactiva | RxJS                                        | 7.8.2                   |
| Pruebas               | Vitest (runner por defecto del CLI) y jsdom | 5.1.0 y 30.1.3          |
| Calidad de código     | ESLint, angular-eslint, typescript-eslint   | 10.14.0, 22.6.0, 8.71.0 |
| Formato               | Prettier                                    | 3.9.10                  |
| Android               | Gradle, Android Gradle Plugin               | 8.14.3, 8.13.0          |
| Android SDK           | compileSdk y targetSdk / minSdk             | 36 / 24 (Android 7.0)   |

Compatibilidad: Angular 22 requiere Node `^22.22.3 || ^24.15.0 || >=26` y TypeScript `>=6.0 <6.1`. Ionic Angular 9 acepta `@angular/core >=18` y no exige zone.js. Capacitor 8 requiere Node 22 o superior y JDK 21.

## Arquitectura

La app sigue capas inspiradas en Clean Architecture con MVVM. Los componentes son la vista y los servicios de estado con signals hacen de ViewModel. Además es cliente-servidor: Supabase es el backend (Auth, PostgreSQL con RLS y Storage). No hay una API propia; se usa la API REST que Supabase genera.

![Arquitectura de GeoNotas](docs/arquitectura.svg)

Reglas de dependencia:

- `domain` no importa Angular, Ionic, Capacitor, Dexie ni Supabase. Solo usa el tipo `Observable` de RxJS.
- Las dependencias de código apuntan hacia `domain`: `data` implementa sus contratos y `features` usa sus casos de uso.
- Los casos de uso son clases de TypeScript puro. En `app.config.ts` se construyen con `useFactory` y se les inyecta el `NoteRepository`.

### Flujo de una nota

```
Página (features) -> NotesStore (signals) -> caso de uso (domain)
  -> NoteRepository (abstracto) -> NoteRepositoryImpl (data)
  -> Dexie, la fuente de verdad local -> Supabase (sincronización)
```

1. La página llama a un método del `NotesStore`, por ejemplo `save(note)`.
2. El store ejecuta `SaveNoteUseCase`, que valida la nota y la marca como `pending`.
3. El caso de uso llama a `NoteRepository.save()`. Angular entrega `NoteRepositoryImpl`.
4. La implementación guarda la nota en Dexie, sin red y al instante.
5. `liveQuery` detecta el cambio y la lista se actualiza sola.
6. Cuando hay conexión, `SyncNotesUseCase` sube las notas pendientes (y sus fotos) y descarga los cambios del servidor.

### Patrones de diseño

| Patrón     | Dónde se aplica                                                                                                                                                                                                                              |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository | `domain/repositories/note.repository.ts` define la `abstract class NoteRepository`. `data/repositories/note.repository.impl.ts` la implementa y `app.config.ts` la registra con `{ provide: NoteRepository, useClass: NoteRepositoryImpl }`. |
| Observer   | `data/local/note.local-datasource.ts` crea un `liveQuery` de Dexie y lo convierte en `Observable`. `features/notes/state/notes.store.ts` lo convierte con `toSignal`, y las vistas leen esa signal y se actualizan solas.                    |
| Singleton  | `data/local/geonotas-db.ts` (base Dexie) y `core/supabase/supabase-client.service.ts` (cliente de Supabase) son servicios `providedIn: 'root'`, con una sola instancia en toda la app.                                                       |
| Facade     | `device/reminder.service.ts` expone solo `schedule` y `cancel`. Oculta `LocalNotifications`, la solicitud de permisos y la conversión del uuid de la nota a un id numérico.                                                                  |

Otros puntos:

- MVVM: `NotesStore` expone `notes`, `visibleNotes`, `filter`, `syncing` e `isOnline` como signals. Se provee en la ruta `notes`, así que lo comparten sus páginas hijas.
- Lazy loading: cada página se carga con `loadComponent`.
- Seguridad: además de RLS, el datasource remoto filtra cada `update` y `delete` por `id` y por el `user_id` del usuario autenticado.

## Estructura del proyecto

```
GeoNotas/
├── .github/                      Plantilla de pull request
├── android/                      Proyecto nativo de Android generado por Capacitor
├── docs/                         Diagrama de arquitectura
├── public/                       Archivos estáticos (favicon)
├── scripts/                      set-env.mjs: genera environment.ts a partir de .env
├── supabase/                     schema.sql: tabla notes, RLS y bucket note-photos
└── src/
    ├── environments/             environment.ts generado (no se sube a git)
    └── app/
        ├── core/                 Servicios transversales de la app
        │   ├── config/           Lectura de la configuración del environment
        │   ├── supabase/         SupabaseClientService (Singleton) y sesión en Preferences
        │   ├── auth/             AuthService y authGuard
        │   └── network/          NetworkService (estado de la conexión)
        ├── domain/               Núcleo sin dependencias de frameworks
        │   ├── models/           Note y tipos relacionados
        │   ├── repositories/     NoteRepository (abstract class)
        │   └── use-cases/        save, delete, sync, observe y search
        ├── data/                 Implementación del acceso a datos
        │   ├── local/            Base Dexie y datasource local
        │   ├── remote/           Datasources de la tabla notes y de Storage, y el DTO
        │   ├── mappers/          Conversión entre DTO y dominio
        │   └── repositories/     NoteRepositoryImpl
        ├── device/               Cámara, ubicación, recordatorios (Facade) y mapas
        ├── features/             Pantallas
        │   ├── auth/             Funcionalidad de autenticación
        │   │   └── login/        Inicio de sesión y registro
        │   └── notes/            Funcionalidad de notas
        │       ├── notes-list/   Lista, búsqueda y botón para crear
        │       ├── note-editor/  Crear y editar una nota
        │       ├── note-detail/  Detalle de una nota
        │       └── state/        NotesStore (ViewModel con signals)
        └── shared/               Elementos reutilizables
            ├── components/       Componentes compartidos (note-card)
            └── pipes/            Pipes compartidos (coordinates)
```

## Requisitos

Versiones con las que se creó y compiló el proyecto:

| Herramienta    | Versión usada                                               | Cómo verificar                                                              |
| -------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------- |
| Node.js        | 24.22.1 (Angular 22 acepta `^22.22.3`, `^24.15.0` o `>=26`) | `node -v`                                                                   |
| npm            | 11.19.1                                                     | `npm -v`                                                                    |
| JDK            | Temurin 21.0.13 (Capacitor 8 compila con Java 21)           | `java -version` y `/usr/libexec/java_home -V` (macOS)                       |
| Android Studio | 2026.2 (build AI-262.9437.185)                              | Android Studio > About Android Studio                                       |
| Android SDK    | Platform 36, Build-Tools 35.0.0, Platform-Tools             | `ls $ANDROID_HOME/platforms` y `$ANDROID_HOME/platform-tools/adb --version` |

El JBR que trae Android Studio 2026.2 es Java 25, y Gradle 8.14.3 no corre sobre esa versión. Usa el JDK 21 tanto en la terminal como en Android Studio (ver Problemas comunes).

Variables de entorno (macOS, en `~/.zshrc`):

```bash
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/platform-tools
```

En Windows, la ruta habitual del SDK es `%LOCALAPPDATA%\Android\Sdk`.

## Configuración

1. Crea un proyecto en [Supabase](https://supabase.com) y espera a que termine de aprovisionarse.
2. Abre SQL Editor, pega el contenido de `supabase/schema.sql` y ejecútalo. El script crea:
   - la tabla `public.notes` con RLS y políticas de select, insert, update y delete limitadas a `auth.uid() = user_id`;
   - el bucket privado `note-photos`, con políticas que limitan a cada usuario a su carpeta `<user_id>/`.
3. En Authentication > Sign In / Providers, verifica que Email esté habilitado. Para pruebas puedes desactivar "Confirm email".
4. En Project Settings > API Keys, copia la Project URL y la publishable key (o la anon key).
5. Copia el archivo de ejemplo y escribe tus valores:

   ```bash
   cp .env.example .env
   ```

   ```
   SUPABASE_URL=https://<tu-proyecto>.supabase.co
   SUPABASE_ANON_KEY=<tu-anon-key>
   ```

Nunca uses la service_role key (ni una `sb_secret_...`) en la app: tiene acceso total a la base y saltaría el RLS. `scripts/set-env.mjs` se detiene si la detecta.

### Inicio de sesión con Google

1. En Google Cloud Console, abre Google Auth Platform y configura la pantalla de consentimiento. Mientras la app esté en modo de prueba, agrega en Público las cuentas que van a entrar.
2. En Clientes, crea un cliente OAuth de tipo "Aplicación web":
   - Orígenes autorizados de JavaScript: `http://localhost:4200`
   - URIs de redireccionamiento autorizados: `https://<tu-proyecto>.supabase.co/auth/v1/callback`
3. En Supabase, abre Authentication > Sign In / Providers > Google, actívalo y pega el Client ID y el Client Secret. El secreto solo se guarda en Supabase; no va en `.env` ni en la app.
4. En Authentication > URL Configuration, usa `http://localhost:4200` como Site URL y agrega estas Redirect URLs:
   - `http://localhost:4200`
   - `mx.lvisgonzalez.geonotas://login-callback`

La app usa el flujo PKCE de Supabase:

- En el navegador, redirige a Google y regresa a `http://localhost:4200` con un código que Supabase canjea solo.
- En Android, abre una pestaña de Chrome con `@capacitor/browser`. Al terminar, Supabase regresa a la app por el deep link `mx.lvisgonzalez.geonotas://login-callback`, declarado en `AndroidManifest.xml`. `@capacitor/app` recibe ese enlace y `AuthService` canjea el código por la sesión.

### Cómo se maneja la configuración

- `npm start`, `npm run build` y `npm test` ejecutan antes `scripts/set-env.mjs` mediante los scripts `prestart`, `prebuild` y `pretest`.
- El script lee `.env` y genera `src/environments/environment.ts`. Este archivo y `.env` están en `.gitignore`.
- El proyecto no usa `fileReplacements` ni un environment base versionado, así que el CLI no necesita ningún archivo en el repositorio.
- Si no existe `.env`, el script usa los valores ficticios de `.env.example`. Así la app compila y las pruebas corren, pero no podrá conectarse a Supabase.

## Desarrollo en el navegador

```bash
npm install
npm start
```

Abre `http://localhost:4200`. La base Dexie, el inicio de sesión y la sincronización funcionan igual que en el teléfono. Las funciones del dispositivo cambian en el navegador:

| Función                     | En el navegador                                                                                   |
| --------------------------- | ------------------------------------------------------------------------------------------------- |
| Cámara (F3)                 | Abre un selector de archivos en lugar de la cámara nativa; no hay edición ni opciones de calidad. |
| Filesystem (F3)             | Se emula en IndexedDB; no hay archivos reales.                                                    |
| Ubicación (F4)              | Usa la geolocalización del navegador; pide permiso y suele ser menos precisa.                     |
| URL `geo:` (F4)             | El navegador no la abre; la app abre Google Maps en una pestaña.                                  |
| Notificaciones locales (F5) | Usa la API de notificaciones del navegador; no se entregan con la pestaña cerrada.                |
| Red (F6)                    | Usa `navigator.onLine`; se puede simular sin conexión con DevTools > Network > Offline.           |
| Preferences (sesión)        | Se guarda en `localStorage`.                                                                      |

## Pruebas

```bash
npm test                     # Vitest en modo observación
npm test -- --watch=false    # una sola ejecución (CI)
npm run lint                 # ESLint con angular-eslint
npm run format:check         # verifica el formato con Prettier (npm run format lo corrige)
```

Pruebas incluidas:

- `src/app/domain/use-cases/save-note.use-case.spec.ts`: caso de uso con un repositorio falso.
- `src/app/shared/components/note-card/note-card.component.spec.ts`: prueba de componente con TestBed.

### Lista de verificación manual en el teléfono

Usa esta lista como criterio de aceptación conforme se implementa cada historia.

- F1 Registro e inicio de sesión
  - [ ] Crear una cuenta con correo y contraseña; si se pide confirmación, confirmar desde el correo.
  - [ ] Tocar "Continuar con Google": se abre Chrome, se elige la cuenta y la app regresa sola a la lista de notas.
  - [ ] Cancelar el inicio de sesión con Google: la app sigue en el login y permite intentarlo de nuevo.
  - [ ] Iniciar sesión, cerrar la app y volver a abrirla: la sesión sigue activa.
  - [ ] Cerrar sesión: la app regresa al login y no deja entrar a `/notes`.
  - [ ] Con una contraseña incorrecta aparece un mensaje de error.
- F2 Gestión de notas
  - [ ] Crear una nota con título y contenido; aparece primero en la lista.
  - [ ] Abrir el detalle, editarla y ver el cambio en la lista.
  - [ ] Eliminarla: desaparece de la lista y, tras sincronizar, del servidor.
  - [ ] No se puede guardar una nota sin título.
- F3 Fotografía
  - [ ] Tomar una foto desde el editor y verla en la nota.
  - [ ] Sin conexión, la foto se conserva tras cerrar y abrir la app.
  - [ ] Al sincronizar, la foto aparece en Storage > note-photos dentro de la carpeta del usuario.
- F4 Ubicación
  - [ ] La primera vez el sistema pide permiso de ubicación.
  - [ ] La nota guarda latitud y longitud.
  - [ ] "Abrir en mapas" abre Google Maps (u otra app de mapas) en ese punto.
- F5 Recordatorios
  - [ ] En Android 13 o superior se pide permiso de notificaciones.
  - [ ] Un recordatorio a 2 minutos llega aun con la app cerrada.
  - [ ] Al eliminar la nota o quitar el recordatorio, la notificación ya no llega.
- F6 Sin conexión y sincronización
  - [ ] Activar el modo avión, crear y editar notas: se guardan y se marcan "Pendiente de sincronizar".
  - [ ] Cerrar y abrir la app en modo avión: las notas siguen ahí.
  - [ ] Desactivar el modo avión: la sincronización inicia sola y desaparece la marca de pendiente.
  - [ ] En Supabase (Table Editor > notes) aparecen las notas con el `user_id` correcto.
  - [ ] Iniciar sesión con la misma cuenta en otro dispositivo: se descargan las notas.
  - [ ] Con otra cuenta no se ven las notas del primer usuario (RLS).
- F7 Búsqueda y filtrado
  - [ ] Buscar por una palabra del título o del contenido filtra la lista al escribir.
  - [ ] Los filtros de foto, ubicación y recordatorio muestran solo las notas que cumplen.
  - [ ] La búsqueda funciona en modo avión.

## Generar el APK para Android

1. Compila la app web (genera `dist/geonotas/browser`):

   ```bash
   npm run build
   ```

2. Copia la app web al proyecto nativo y actualiza los plugins:

   ```bash
   npx cap sync android
   ```

3. Genera el APK de depuración con una de estas opciones:
   - Con Gradle desde la terminal:

     ```bash
     cd android
     ./gradlew assembleDebug        # en Windows: gradlew.bat assembleDebug
     cd ..
     ```

   - Desde Android Studio: ejecuta `npx cap open android`, espera a que termine el Gradle Sync y usa Build > Generate App Bundles or APKs > Generate APKs.

4. El APK queda en:

   ```
   android/app/build/outputs/apk/debug/app-debug.apk
   ```

5. Instálalo en el teléfono con una de estas opciones:
   - Por USB con adb (requiere la depuración USB del paso 6):

     ```bash
     adb devices
     adb install -r android/app/build/outputs/apk/debug/app-debug.apk
     ```

   - Copiando el archivo: pasa `app-debug.apk` al teléfono (cable, Drive o correo), ábrelo desde Archivos y permite "Instalar apps de fuentes desconocidas" cuando el sistema lo pida.
   - También puedes compilar, instalar y abrir en un solo paso con el teléfono conectado: `npx cap run android`.

6. Para activar la depuración USB:
   1. En el teléfono, abre Ajustes > Acerca del teléfono y toca siete veces "Número de compilación" hasta ver "Ahora eres desarrollador".
   2. Entra a Ajustes > Sistema > Opciones para desarrolladores y activa "Depuración USB".
   3. Conecta el teléfono por USB, acepta el aviso "¿Permitir depuración USB?" y comprueba que aparezca en `adb devices`.

## Flujo de trabajo diario

| Cambio                                                                                | Qué ejecutar                                                                         |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Código web (TS, HTML, SCSS) y lo pruebas en el navegador                              | `npm start` (recarga sola)                                                           |
| Código web y lo quieres ver en el teléfono                                            | `npm run build` y `npx cap copy android` (o `sync`), luego generar o ejecutar el APK |
| Instalar, actualizar o quitar un plugin de Capacitor, o cambiar `capacitor.config.ts` | `npm run build` y `npx cap sync android`                                             |
| Archivos nativos en `android/` (por ejemplo `AndroidManifest.xml`)                    | Solo volver a compilar el APK; no hace falta sync                                    |
| Valores de `.env`                                                                     | Reiniciar `npm start` o volver a correr `npm run build`                              |

`cap copy` solo copia la app web. `cap sync` hace lo mismo y además actualiza las dependencias nativas de los plugins. Ante la duda, usa `sync`.

## Problemas comunes

- JDK incorrecto. Errores como `Cannot find a Java installation on your machine ... matching: {languageVersion=21 ...}`, `invalid source release: 21` o `Unsupported class file major version 69`.
  - Causa: Gradle corre con un JDK distinto de 21.
  - Solución: instala el JDK 21 (`brew install --cask temurin@21` o desde adoptium.net) y exporta `JAVA_HOME=$(/usr/libexec/java_home -v 21)`.
  - En Android Studio: Settings > Build, Execution, Deployment > Build Tools > Gradle > Gradle JDK, y elige el 21. El JBR 25 incluido no es compatible con Gradle 8.14.3.
- ANDROID_HOME sin configurar. Error `SDK location not found. Define a valid SDK location with an ANDROID_HOME environment variable or by setting the sdk.dir path in your project's local properties file`.
  - Solución: exporta `ANDROID_HOME` como en Requisitos, o crea `android/local.properties` con `sdk.dir=/Users/<usuario>/Library/Android/sdk`. Android Studio lo crea solo al abrir el proyecto.
  - Si `adb` no se encuentra, agrega `$ANDROID_HOME/platform-tools` al `PATH`.
- Permisos denegados.
  - Si el usuario rechaza la cámara, la ubicación o las notificaciones, el sistema no vuelve a preguntar. Actívalos en Ajustes > Apps > GeoNotas > Permisos, o desinstala y reinstala la app.
  - En Android 12 o superior, los recordatorios exactos dependen de Ajustes > Apps > GeoNotas > Alarmas y recordatorios.
  - Los permisos que se declaran están en `android/app/src/main/AndroidManifest.xml`. La cámara no requiere permisos mientras no se use `saveToGallery`.
- Los cambios no aparecen en el APK.
  - Causa: casi siempre falta `npm run build` seguido de `npx cap sync android` (o `copy`) antes de compilar. El APK empaqueta lo que hay en `android/app/src/main/assets/public`, no el código de `src/`.
  - Si sigue igual, ejecuta `./gradlew clean assembleDebug` y reinstala con `adb install -r`.
- El inicio de sesión con Google falla.
  - `Error 400: redirect_uri_mismatch`: el URI del cliente OAuth no coincide exactamente con `https://<tu-proyecto>.supabase.co/auth/v1/callback`.
  - `Error 403: access_denied`: la app está en modo de prueba y esa cuenta no está en Público > Usuarios de prueba.
  - En el teléfono se abre `localhost` en lugar de regresar a la app: falta `mx.lvisgonzalez.geonotas://login-callback` en las Redirect URLs de Supabase.
  - El navegador no regresa a la app: revisa el `intent-filter` de `AndroidManifest.xml` y vuelve a compilar el APK.
- La app no se conecta a Supabase.
  - Revisa que exista `.env` con valores reales. Sin ese archivo se usan los ficticios de `.env.example`.
  - Revisa también que hayas ejecutado `supabase/schema.sql`.

## Organización del trabajo

- Metodología Scrum con 4 sprints, cada uno con planeación, daily, revisión y retrospectiva. Propuesta de alcance:
  - Sprint 1: estructura base, F1 (autenticación) y F2 (CRUD local).
  - Sprint 2: F3 (fotografía) y F4 (ubicación y mapas).
  - Sprint 3: F6 (sincronización sin conexión) y F5 (recordatorios).
  - Sprint 4: F7 (búsqueda y filtrado), pruebas en dispositivo, corrección de errores y documentación final.
- Una rama por historia de usuario, creada desde `main` con el formato `feature/HU<número>-<descripcion-corta>`, por ejemplo `feature/HU03-crear-nota`.
- Todo cambio entra a `main` por pull request. Al menos otro integrante lo revisa y aprueba. La plantilla `.github/pull_request_template.md` incluye la Definición de Terminado.
- Commits con prefijo según el tipo de cambio:
  - `feat:` nueva funcionalidad (`feat: crear nota con título y contenido`)
  - `fix:` corrección de un error
  - `docs:` documentación
  - `chore:` configuración, dependencias o tareas de mantenimiento
  - `refactor:` cambio interno sin alterar el comportamiento
  - `test:` pruebas nuevas o actualizadas

## Equipo

- [Nombre - rol]
- [Nombre - rol]
- [Nombre - rol]
- [Nombre - rol]
