import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DrawerModule } from 'primeng/drawer';
import { ToastModule } from 'primeng/toast';
import { ButtonModule } from 'primeng/button';
import { Theme } from './core/theme';
import { AuthFacade } from './state/auth/auth.facade';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, ButtonModule, DrawerModule, ToastModule],
  template: `
    <header class="app-header">
      <div class="brand">
        @if (auth.state().user) {
          <button pButton type="button" class="p-button-text" aria-label="Open navigation"
            [attr.aria-expanded]="navigationOpen()" aria-controls="main-navigation"
            (click)="navigationOpen.set(true)">
            <i class="pi pi-bars" aria-hidden="true"></i>
          </button>
        }
        <img class="brand-logo" [src]="theme.dark() ? 'brand/tci-dark.png' : 'brand/tci-light.png'"
          alt="TCI Logistics" width="140" height="47"/>
      </div>
      <div class="header-actions">
        <p-button [icon]="theme.dark() ? 'pi pi-sun' : 'pi pi-moon'" [text]="true"
          [ariaLabel]="theme.dark() ? 'Switch to light theme' : 'Switch to dark theme'" (onClick)="theme.toggle()"/>
        @if (auth.state().user; as user) {
          <span class="account">{{ user.email }}</span>
          <p-button label="Sign out" icon="pi pi-sign-out" [outlined]="true" size="small" (onClick)="navigationOpen.set(false); auth.logout()"/>
        }
      </div>
    </header>
    <p-toast position="top-right"/>
    @if (auth.state().user) {
      <p-drawer header="Navigation" position="left" ariaCloseLabel="Close navigation"
        [visible]="navigationOpen()" (visibleChange)="navigationOpen.set($event)"
        [dismissible]="true" [closeOnEscape]="true" [blockScroll]="true"
        [style]="{ width: 'min(18rem, 90vw)' }">
        <nav id="main-navigation" class="drawer-navigation" aria-label="Main navigation">
          @for (item of navigation(); track item.routerLink) {
            <a [routerLink]="item.routerLink" routerLinkActive="current" ariaCurrentWhenActive="page"
              (click)="navigationOpen.set(false)">
              <i class="pi {{ item.icon }}" aria-hidden="true"></i>
              {{ item.label }}
            </a>
          }
        </nav>
      </p-drawer>
    }
    <div [class.navigation-shell]="auth.state().user">
      @if (auth.state().user) {
        <nav class="navigation-rail" aria-label="Quick navigation">
          @for (item of navigation(); track item.routerLink) {
            <a [routerLink]="item.routerLink" routerLinkActive="current" ariaCurrentWhenActive="page"
              [attr.aria-label]="item.label" [attr.title]="item.label">
              <i class="pi {{ item.icon }}" aria-hidden="true"></i>
            </a>
          }
        </nav>
      }
      <div class="application-content"><router-outlet/></div>
    </div>
  `,
})
export class App {
  readonly theme = inject(Theme);
  readonly auth = inject(AuthFacade);
  readonly navigationOpen = signal(false);
  readonly navigation = computed(() => [
    ...(this.auth.state().user?.is_admin ? [
      { label: 'Overview', icon: 'pi pi-th-large', routerLink: '/admin/overview' },
      { label: 'Departments', icon: 'pi pi-sitemap', routerLink: '/admin/departments' },
      { label: 'Documents', icon: 'pi pi-folder-open', routerLink: '/admin/documents' },
      { label: 'Users', icon: 'pi pi-users', routerLink: '/admin/users' },
    ] : []),
    { label: 'Chat', icon: 'pi pi-comments', routerLink: '/workspace' },
  ]);
}
