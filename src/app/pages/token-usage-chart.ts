import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import { TokenUsageBucket } from '../models/api';

@Component({
  selector: 'app-token-usage-chart',
  imports: [DatePipe, DecimalPipe],
  template: `
    <div class="chart-header">
      <span class="muted">Last hour · 5-minute intervals</span>
      <div class="chart-toggle" role="group" aria-label="Token chart type">
        <button type="button" [attr.aria-pressed]="mode() === 'line'" (click)="mode.set('line')">Line</button>
        <button type="button" [attr.aria-pressed]="mode() === 'bar'" (click)="mode.set('bar')">Bar</button>
      </div>
    </div>
    @if (buckets().length) {
      <div class="legend">
        @for (item of series; track item.key) {
          <span><i [class]="item.key"></i>{{ item.label }}</span>
        }
      </div>
      @if (hasUsage()) {
        <svg viewBox="0 0 720 245" role="img" aria-label="Tokens recorded per interval for chat and search embeddings">
          @for (tick of ticks(); track $index) {
            <line class="gridline" x1="74" x2="706" [attr.y1]="y(tick)" [attr.y2]="y(tick)"/>
            <text x="65" [attr.y]="y(tick) + 4" text-anchor="end">{{ tick | number }}</text>
          }
          @for (item of series; track item.key; let seriesIndex = $index) {
            @if (mode() === 'line') {
              <polyline [class]="item.key" fill="none" stroke-width="2.5"
                stroke-linejoin="round" [attr.points]="lines()[item.key]"/>
            }
            @for (bucket of buckets(); track bucket.start_unix_seconds; let index = $index) {
              @let count = bucket[item.key] ?? 0;
              @if (mode() === 'bar') {
                <rect [class]="item.key" [attr.x]="x(index) + (seriesIndex ? 2 : -14)" [attr.y]="y(count)"
                  width="12" [attr.height]="y(0) - y(count)" rx="2">
                  <title>{{ item.label }} · {{ bucket.start_unix_seconds * 1000 | date:'shortTime' }} · {{ count | number }} tokens</title>
                </rect>
              } @else {
                <circle [class]="item.key" [attr.cx]="x(index)" [attr.cy]="y(count)" r="3">
                  <title>{{ item.label }} · {{ bucket.start_unix_seconds * 1000 | date:'shortTime' }} · {{ count | number }} tokens</title>
                </circle>
              }
            }
          }
          @for (bucket of buckets(); track bucket.start_unix_seconds; let index = $index) {
            @if (index % 3 === 0 || index === buckets().length - 1) {
              <text [attr.x]="x(index)" y="227" text-anchor="middle">{{ bucket.start_unix_seconds * 1000 | date:'shortTime' }}</text>
            }
          }
        </svg>
      } @else {
        <p class="empty-chart muted">No token counts reported in the last hour.</p>
      }
    }
  `,
  styles: [`
    :host { display: block; margin: 14px 0; }
    .chart-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
    .chart-toggle { display: flex; gap: 4px; border: 1px solid var(--line); border-radius: 8px; padding: 3px; }
    button { padding: 5px 12px; border: 0; border-radius: 5px; background: transparent; color: var(--ink); cursor: pointer; }
    button[aria-pressed="true"] { background: var(--selected); color: var(--accent-text); font-weight: 650; }
    .legend { display: flex; flex-wrap: wrap; gap: 16px; margin: 12px 0 4px; font-size: .85rem; }
    .legend span { display: inline-flex; align-items: center; gap: 6px; }
    .legend i { width: 10px; height: 10px; border-radius: 50%; background: currentColor; }
    .chat { color: #3d81e0; }
    .embedding { color: #229c7a; }
    polyline { stroke: currentColor; }
    circle, rect { fill: currentColor; }
    .gridline { stroke: var(--line); }
    svg { display: block; width: 100%; max-height: 300px; }
    text { fill: var(--muted); font-size: 13px; }
    .empty-chart { padding: 26px 0; }
  `],
})
export class TokenUsageChart {
  readonly buckets = input.required<TokenUsageBucket[]>();
  readonly mode = signal<'line' | 'bar'>('line');
  readonly series = [{ key: 'chat', label: 'Chat' }, { key: 'embedding', label: 'Search embeddings' }] as const;
  readonly hasUsage = computed(() => this.buckets().some(bucket => bucket.chat !== null || bucket.embedding !== null));
  private readonly scale = computed(() => {
    const peak = Math.max(1, ...this.buckets().flatMap(bucket => [bucket.chat ?? 0, bucket.embedding ?? 0]));
    const step = Math.max(1, Math.ceil(peak / 4));
    return step * 4;
  });
  readonly ticks = computed(() => [0, 1, 2, 3, 4].map(tick => tick * this.scale() / 4));
  readonly lines = computed(() => ({
    chat: this.points('chat'),
    embedding: this.points('embedding'),
  }));

  x(index: number): number { return 74 + (index + .5) * 632 / this.buckets().length; }
  y(tokens: number): number { return 205 - 185 * tokens / this.scale(); }

  private points(series: 'chat' | 'embedding'): string {
    return this.buckets().map((bucket, index) => `${this.x(index)},${this.y(bucket[series] ?? 0)}`).join(' ');
  }
}
