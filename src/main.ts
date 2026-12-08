import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideEffects } from '@ngrx/effects';
import { provideStore } from '@ngrx/store';
import { MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';
import { App } from './app/app';
import { adminGuard, authGuard } from './app/core/auth.guard';
import { authInterceptor } from './app/core/auth.interceptor';
import { TciPreset } from './app/core/theme';
import { AuthEffects } from './app/state/auth/auth.effects';
import { authFeature } from './app/state/auth/auth.reducer';
import { workspaceFeature } from './app/state/workspace/workspace.reducer';

bootstrapApplication(App, {
  providers: [
    provideRouter([
      { path: 'login', loadComponent: () => import('./app/pages/login').then(module => module.LoginPage) },
      { path: 'signup', data: { signup: true }, loadComponent: () => import('./app/pages/login').then(module => module.LoginPage) },
      { path: 'admin', pathMatch: 'full', redirectTo: 'admin/overview' },
      { path: 'admin/overview', canActivate: [adminGuard], data: { view: 'overview' }, loadComponent: () => import('./app/pages/admin').then(module => module.AdminPage) },
      { path: 'admin/departments', canActivate: [adminGuard], data: { view: 'departments' }, loadComponent: () => import('./app/pages/admin').then(module => module.AdminPage) },
      { path: 'admin/documents', canActivate: [adminGuard], data: { view: 'documents' }, loadComponent: () => import('./app/pages/admin').then(module => module.AdminPage) },
      { path: 'admin/users', canActivate: [adminGuard], data: { view: 'users' }, loadComponent: () => import('./app/pages/admin').then(module => module.AdminPage) },
      { path: 'workspace', canActivate: [authGuard], loadComponent: () => import('./app/pages/workspace').then(module => module.WorkspacePage) },
      { path: '', pathMatch: 'full', redirectTo: 'workspace' },
      { path: '**', redirectTo: 'workspace' },
    ]),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideStore({ auth: authFeature.reducer, workspace: workspaceFeature.reducer }),
    provideEffects(AuthEffects),
    MessageService,
    providePrimeNG({ theme: { preset: TciPreset, options: { darkModeSelector: '.tci-dark' } } }),
  ],
}).catch(error => console.error('TCI workspace could not start', error));
