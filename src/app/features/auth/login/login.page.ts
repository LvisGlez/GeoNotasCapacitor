import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonIcon, IonInput, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { eyeOffOutline, eyeOutline, logoGoogle } from 'ionicons/icons';
import { AuthService } from '../../../core/auth/auth.service';
import { validateEmail, validatePassword, type CredentialsAction } from './credentials-validation';

type CredentialsField = 'email' | 'password';

@Component({
  selector: 'app-login',
  imports: [IonContent, IonInput, IonButton, IonIcon, IonSpinner],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
})
export class LoginPage {
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);

  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly showPassword = signal(false);
  protected readonly busy = signal(false);
  protected readonly message = signal<string | null>(null);

  /** La última acción intentada; crear cuenta pide una contraseña más larga que entrar. */
  private readonly action = signal<CredentialsAction>('signIn');
  protected readonly emailError = computed(() => validateEmail(this.email()));
  protected readonly passwordError = computed(() =>
    validatePassword(this.password(), this.action()),
  );
  /** Campos que ya muestran su error: al salir de ellos o al intentar entrar o crear la cuenta. */
  protected readonly touched = signal<Record<CredentialsField, boolean>>({
    email: false,
    password: false,
  });

  /** Registra los iconos y abre las notas en cuanto hay sesión. */
  constructor() {
    addIcons({ eyeOffOutline, eyeOutline, logoGoogle });
    effect(() => {
      if (this.auth.isAuthenticated()) {
        void this.router.navigateByUrl('/notes', { replaceUrl: true });
      }
    });
  }

  /** Marca el campo como revisado para que muestre su error, si lo tiene. */
  protected touch(field: CredentialsField): void {
    this.touched.update((touched) => ({ ...touched, [field]: true }));
  }

  /** Inicia sesión con correo y contraseña, si los dos campos son válidos. */
  protected async signIn(): Promise<void> {
    if (!this.validate('signIn')) return;
    await this.run(() => this.auth.signIn(this.email().trim(), this.password()));
  }

  /** Crea la cuenta y avisa si Supabase pide confirmar el correo. */
  protected async signUp(): Promise<void> {
    if (!this.validate('signUp')) return;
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

  /** Muestra los errores de los dos campos para la acción y dice si se puede continuar. */
  private validate(action: CredentialsAction): boolean {
    this.action.set(action);
    this.touched.set({ email: true, password: true });
    this.message.set(null);
    return !this.emailError() && !this.passwordError();
  }

  /** Ejecuta una acción mostrando el progreso y el error, si lo hay. */
  private async run(action: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.message.set(null);
    try {
      await action();
    } catch (error) {
      this.message.set(error instanceof Error ? error.message : 'Ocurrió un error inesperado.');
    } finally {
      this.busy.set(false);
    }
  }
}
