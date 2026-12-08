import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

export const TciPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#fffbe3', 100: '#fff3b6', 200: '#ffe77c', 300: '#ffdc48',
      400: '#ffd322', 500: '#f6c600', 600: '#b58600', 700: '#876000',
      800: '#694a00', 900: '#4a3500', 950: '#2f2100',
    },
    colorScheme: {
      light: { primary: { color: '#f6c600', contrastColor: '#171409', hoverColor: '#e9b700', activeColor: '#d3a500' } },
      dark: { primary: { color: '#f6c600', contrastColor: '#171409', hoverColor: '#ffe05c', activeColor: '#e9b700' } },
    },
  },
});

@Injectable({ providedIn: 'root' })
export class Theme {
  private readonly document = inject(DOCUMENT);
  readonly dark = signal(false);

  constructor() {
    const saved = localStorage.getItem('tci-theme');
    this.set(saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  }

  toggle(): void {
    this.set(!this.dark());
    localStorage.setItem('tci-theme', this.dark() ? 'dark' : 'light');
  }

  private set(dark: boolean): void {
    this.dark.set(dark);
    this.document.documentElement.classList.toggle('tci-dark', dark);
  }
}
