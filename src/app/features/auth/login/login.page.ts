import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonList,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { logoGoogle } from 'ionicons/icons';
import { isValidEmail, isValidPassword, toSpanishMessage } from '../../../core/auth/auth-errors';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-login',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonList,
    IonItem,
    IonInput,
    IonButton,
    IonIcon,
    IonText,
  ],
  templateUrl: './login.page.html',
})
export class LoginPage {
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);

  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly busy = signal(false);
  protected readonly message = signal<string | null>(null);

  readonly emailError = computed(() =>
    this.email() && !isValidEmail(this.email()) ? 'Escribe un correo válido.' : null,
  );
  readonly passwordError = computed(() =>
    this.password() && !isValidPassword(this.password())
      ? 'La contraseña debe tener al menos 6 caracteres.'
      : null,
  );
  readonly canSubmit = computed(
    () => !this.busy() && isValidEmail(this.email()) && isValidPassword(this.password()),
  );
  readonly googleMessage = computed(() => {
    const error = this.auth.googleError();
    return error
      ? toSpanishMessage(error, 'No se pudo iniciar sesión con Google. Intenta de nuevo.')
      : null;
  });

  /** Registra el icono de Google y abre las notas en cuanto hay sesión. */
  constructor() {
    addIcons({ logoGoogle });
    effect(() => {
      if (this.auth.isAuthenticated()) {
        void this.router.navigateByUrl('/notes', { replaceUrl: true });
      }
    });
  }

  /** Inicia sesión con correo y contraseña si los datos son válidos. */
  async signIn(): Promise<void> {
    if (!this.canSubmit()) return;
    await this.run(() => this.auth.signIn(this.email().trim(), this.password()));
  }

  /** Crea la cuenta si los datos son válidos y avisa si Supabase pide confirmar el correo. */
  async signUp(): Promise<void> {
    if (!this.canSubmit()) return;
    await this.run(async () => {
      if (!(await this.auth.signUp(this.email().trim(), this.password()))) {
        this.message.set('Revisa tu correo para confirmar la cuenta y después inicia sesión.');
      }
    });
  }

  /** Abre el inicio de sesión de Google. */
  protected async signInWithGoogle(): Promise<void> {
    await this.run(() => this.auth.signInWithGoogle());
  }

  /** Ejecuta una acción mostrando el progreso y el error traducido, si lo hay. */
  private async run(action: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.message.set(null);
    try {
      await action();
    } catch (error) {
      this.message.set(toSpanishMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
