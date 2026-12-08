import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { firstValueFrom } from 'rxjs';
import { Api } from '../core/api';
import { apiMessage } from '../core/errors';
import { AuthFacade } from '../state/auth/auth.facade';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink, ButtonModule, InputTextModule, MessageModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class LoginPage {
  private readonly api = inject(Api);
  readonly auth = inject(AuthFacade);
  readonly signup = inject(ActivatedRoute).snapshot.data['signup'] === true;
  readonly showPassword = signal(false);
  readonly requesting = signal(false);
  readonly submitted = signal(false);
  readonly signupError = signal('');
  email = '';
  password = '';
  confirmation = '';

  async submit(): Promise<void> {
    const email = this.email.trim();
    const password = this.password;
    if (!email || !password || this.requesting() || this.auth.state().busy) return;

    if (!this.signup) {
      await this.auth.login({ email, password });
      return;
    }
    if (password !== this.confirmation || [...password].length < 15) return;

    this.signupError.set('');
    this.requesting.set(true);
    try {
      await firstValueFrom(this.api.signup({ email, password }));
      this.password = '';
      this.confirmation = '';
      this.showPassword.set(false);
      this.submitted.set(true);
    } catch (error) {
      this.signupError.set(apiMessage(error));
    } finally {
      this.requesting.set(false);
    }
  }
}
