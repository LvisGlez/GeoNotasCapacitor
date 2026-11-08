import { Component, effect, inject, signal } from '@angular/core';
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

  /** Registra el icono de Google y abre las notas en cuanto hay sesión. */
  constructor() {
    addIcons({ logoGoogle });
    effect(() => {
      if (this.auth.isAuthenticated()) {
        void this.router.navigateByUrl('/notes', { replaceUrl: true });
      }
    });
  }

  /** Inicia sesión con correo y contraseña. */
  protected async signIn(): Promise<void> {
    await this.run(() => this.auth.signIn(this.email(), this.password()));
  }

  /** Crea la cuenta y avisa si Supabase pide confirmar el correo. */
  protected async signUp(): Promise<void> {
    await this.run(async () => {
      if (!(await this.auth.signUp(this.email(), this.password()))) {
        this.message.set('Revisa tu correo para confirmar la cuenta y después inicia sesión.');
      }
    });
  }

  /** Abre el inicio de sesión de Google. */
  protected async signInWithGoogle(): Promise<void> {
    await this.run(() => this.auth.signInWithGoogle());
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
