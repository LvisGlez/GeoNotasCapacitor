import type { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { NotesStore } from './features/notes/state/notes.store';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: '/notes' },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'notes',
    canActivate: [authGuard],
    providers: [NotesStore],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/notes/notes-list/notes-list.page').then((m) => m.NotesListPage),
      },
      {
        path: 'new',
        loadComponent: () =>
          import('./features/notes/note-editor/note-editor.page').then((m) => m.NoteEditorPage),
      },
      {
        path: 'reminders',
        loadComponent: () =>
          import('./features/notes/reminders/reminders.page').then((m) => m.RemindersPage),
      },
      {
        path: ':id',
        loadComponent: () =>
          import('./features/notes/note-detail/note-detail.page').then((m) => m.NoteDetailPage),
      },
      {
        path: ':id/edit',
        loadComponent: () =>
          import('./features/notes/note-editor/note-editor.page').then((m) => m.NoteEditorPage),
      },
    ],
  },
  {
    path: 'settings',
    canActivate: [authGuard],
    loadComponent: () => import('./features/settings/settings.page').then((m) => m.SettingsPage),
  },
  { path: '**', redirectTo: '/notes' },
];
