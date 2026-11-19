import {
  type ApplicationConfig,
  type Provider,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  PreloadAllModules,
  RouteReuseStrategy,
  provideRouter,
  withComponentInputBinding,
  withPreloading,
} from '@angular/router';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular';
import { routes } from './app.routes';
import { providePwa } from './core/pwa/provide-pwa';
import { NoteRepositoryImpl } from './data/repositories/note.repository.impl';
import { PhotoRepositoryImpl } from './data/repositories/photo.repository.impl';
import { NoteRepository } from './domain/repositories/note.repository';
import { PhotoRepository } from './domain/repositories/photo.repository';
import { ClassifyRemindersUseCase } from './domain/use-cases/classify-reminders.use-case';
import { DeleteNoteUseCase } from './domain/use-cases/delete-note.use-case';
import { GetPhotoUrlUseCase } from './domain/use-cases/get-photo-url.use-case';
import { ObserveNotesUseCase } from './domain/use-cases/observe-notes.use-case';
import { SaveNoteUseCase } from './domain/use-cases/save-note.use-case';
import { SearchNotesUseCase } from './domain/use-cases/search-notes.use-case';
import { SyncNotesUseCase } from './domain/use-cases/sync-notes.use-case';

/** Construye los casos de uso (sin Angular) inyectándoles el NoteRepository. */
const useCaseProviders: Provider[] = [
  {
    provide: SaveNoteUseCase,
    useFactory: (repository: NoteRepository) => new SaveNoteUseCase(repository),
    deps: [NoteRepository],
  },
  {
    provide: DeleteNoteUseCase,
    useFactory: (repository: NoteRepository) => new DeleteNoteUseCase(repository),
    deps: [NoteRepository],
  },
  {
    provide: SyncNotesUseCase,
    useFactory: (repository: NoteRepository) => new SyncNotesUseCase(repository),
    deps: [NoteRepository],
  },
  {
    provide: ObserveNotesUseCase,
    useFactory: (repository: NoteRepository) => new ObserveNotesUseCase(repository),
    deps: [NoteRepository],
  },
  { provide: SearchNotesUseCase, useFactory: () => new SearchNotesUseCase() },
  { provide: ClassifyRemindersUseCase, useFactory: () => new ClassifyRemindersUseCase() },
  {
    provide: GetPhotoUrlUseCase,
    useFactory: (repository: PhotoRepository) => new GetPhotoUrlUseCase(repository),
    deps: [PhotoRepository],
  },
];

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideIonicAngular({ backButtonText: 'Atrás' }),
    provideRouter(routes, withComponentInputBinding(), withPreloading(PreloadAllModules)),
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    { provide: NoteRepository, useClass: NoteRepositoryImpl },
    { provide: PhotoRepository, useClass: PhotoRepositoryImpl },
    ...useCaseProviders,
    providePwa(),
  ],
};
