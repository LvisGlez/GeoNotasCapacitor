import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonList,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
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
    IonText,
  ],
  templateUrl: './login.page.html',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly busy = signal(false);
  protected readonly message = signal<string | null>(null);

  /** Inicia sesión y abre la lista de notas. */
  protected async signIn(): Promise<void> {
    await this.run(async () => {
      await this.auth.signIn(this.email(), this.password());
      await this.router.navigateByUrl('/notes', { replaceUrl: true });
    });
  }

  /** Crea la cuenta y entra si Supabase no pide confirmar el correo. */
  protected async signUp(): Promise<void> {
    await this.run(async () => {
      if (await this.auth.signUp(this.email(), this.password())) {
        await this.router.navigateByUrl('/notes', { replaceUrl: true });
      } else {
        this.message.set('Revisa tu correo para confirmar la cuenta y después inicia sesión.');
      }
    });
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
