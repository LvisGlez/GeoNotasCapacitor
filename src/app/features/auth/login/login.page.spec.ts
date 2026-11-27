import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../core/auth/auth.service';
import { LoginPage } from './login.page';

class FakeAuthService {
  readonly isAuthenticated = signal(false);
  readonly googleError = signal<string | null>(null);
  readonly signIn = vi.fn<(email: string, password: string) => Promise<void>>(() =>
    Promise.resolve(),
  );
  readonly signUp = vi.fn<(email: string, password: string) => Promise<boolean>>(() =>
    Promise.resolve(true),
  );
  readonly signInWithGoogle = vi.fn(() => Promise.resolve());
}

describe('LoginPage', () => {
  let auth: FakeAuthService;

  beforeEach(async () => {
    auth = new FakeAuthService();

    await TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        { provide: AuthService, useValue: auth },
      ],
    }).compileComponents();
  });

  /** Crea la página con el correo y la contraseña indicados. */
  async function render(email = '', password = ''): Promise<ComponentFixture<LoginPage>> {
    const fixture = TestBed.createComponent(LoginPage);
    const page = fixture.componentInstance as unknown as {
      email: { set(value: string): void };
      password: { set(value: string): void };
    };
    page.email.set(email);
    page.password.set(password);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  /** Devuelve el texto visible de la página. */
  function text(fixture: ComponentFixture<LoginPage>): string {
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  }

  it('no permite enviar mientras el correo o la contraseña no sean válidos', async () => {
    expect((await render()).componentInstance.canSubmit()).toBe(false);
    expect((await render('ana', '123456')).componentInstance.canSubmit()).toBe(false);
    expect((await render('ana@example.com', '123')).componentInstance.canSubmit()).toBe(false);
    expect((await render('ana@example.com', '123456')).componentInstance.canSubmit()).toBe(true);
  });

  it('desactiva Entrar y Crear cuenta con datos inválidos', async () => {
    const fixture = await render('ana', '123');
    const buttons = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('ion-button'),
    ) as (HTMLElement & { disabled: boolean })[];

    expect(buttons[0].disabled).toBe(true);
    expect(buttons[1].disabled).toBe(true);
    expect(buttons[2].disabled).toBe(false);
  });

  it('explica qué falta en cada campo, sin avisar mientras está vacío', async () => {
    const empty = await render();
    expect(empty.componentInstance.emailError()).toBeNull();
    expect(empty.componentInstance.passwordError()).toBeNull();

    const invalid = await render('ana', '123');
    expect(invalid.componentInstance.emailError()).toBe('Escribe un correo válido.');
    expect(invalid.componentInstance.passwordError()).toBe(
      'La contraseña debe tener al menos 6 caracteres.',
    );
  });

  it('no llama a Supabase si los datos no son válidos', async () => {
    const fixture = await render('ana', '123');

    await fixture.componentInstance.signIn();
    await fixture.componentInstance.signUp();

    expect(auth.signIn).not.toHaveBeenCalled();
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it('inicia sesión con el correo sin espacios', async () => {
    const fixture = await render('  ana@example.com ', '123456');

    await fixture.componentInstance.signIn();

    expect(auth.signIn).toHaveBeenCalledWith('ana@example.com', '123456');
  });

  it('muestra el error de Supabase traducido al español', async () => {
    auth.signIn.mockRejectedValue(
      Object.assign(new Error('Invalid login credentials'), {
        status: 400,
        code: 'invalid_credentials',
      }),
    );
    const fixture = await render('ana@example.com', '123456');

    await fixture.componentInstance.signIn();
    fixture.detectChanges();

    expect(text(fixture)).toContain('Correo o contraseña incorrectos.');
    expect(text(fixture)).not.toContain('Invalid login credentials');
  });

  it('traduce también el error del regreso de Google', async () => {
    const fixture = await render();
    auth.googleError.set('Failed to fetch');
    fixture.detectChanges();

    expect(text(fixture)).toContain('Sin conexión. Revisa tu internet e intenta de nuevo.');
  });
});
