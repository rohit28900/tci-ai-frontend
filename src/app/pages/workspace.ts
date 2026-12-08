import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { firstValueFrom } from 'rxjs';
import { ingestionInProgress } from '../models/api';
import { Api } from '../core/api';
import { apiMessage, uploadIssue } from '../core/errors';
import { AuthFacade } from '../state/auth/auth.facade';
import { WorkspaceFacade } from '../state/workspace/workspace.facade';

@Component({
  selector: 'app-workspace',
  imports: [FormsModule, ButtonModule, InputTextModule, MessageModule, TagModule, TextareaModule],
  templateUrl: './workspace.html',
})
export class WorkspacePage implements OnInit {
  readonly uploadIssue = uploadIssue;
  readonly facade = inject(WorkspaceFacade);
  readonly auth = inject(AuthFacade);
  private readonly api = inject(Api);
  private readonly destroyRef = inject(DestroyRef);
  readonly tab = signal<'chat' | 'documents'>('chat');
  readonly notice = signal('');
  readonly downloading = signal(false);
  title = '';
  question = '';

  ngOnInit(): void {
    const user = this.auth.state().user;
    if (user?.is_admin) {
      void this.facade.loadBases();
      const timer = setInterval(() => {
        const { documents, jobs, busy } = this.facade.state();
        if (this.tab() === 'documents' && !busy &&
            documents?.items.some(item => ingestionInProgress(jobs[item.id]?.status))) {
          void this.facade.documents(documents.page);
        }
      }, 15_000);
      this.destroyRef.onDestroy(() => clearInterval(timer));
    }
    else if (user?.department_id) void this.facade.conversations();
  }

  async newChat(): Promise<void> {
    const title = this.title.trim();
    if (!title) return;
    await this.facade.createConversation(title);
    if (!this.facade.state().error) this.title = '';
  }

  async send(): Promise<void> {
    const question = this.question.trim();
    if (!question) return;
    await this.facade.send(question);
    if (!this.facade.state().error) this.question = '';
  }

  chooseFiles(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    this.notice.set('');
    if (files.length > 5 || files.some(file => file.size > 10 * 1024 ** 2) ||
        files.reduce((sum, file) => sum + file.size, 0) > 25 * 1024 ** 2) {
      this.notice.set('Choose up to 5 files, 10 MiB each and 25 MiB total.');
      return;
    }
    void this.facade.upload(files);
  }

  async download(documentId: string): Promise<void> {
    const base = this.facade.state().selectedBase;
    if (!base || this.downloading()) return;
    const user = this.auth.state().user;
    this.downloading.set(true);
    this.notice.set('');
    try {
      const response = await firstValueFrom(this.api.download(base.id, documentId));
      if (this.auth.state().user !== user) return;
      const url = new URL(response.url);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('Invalid download URL');
      const link = document.createElement('a');
      link.href = url.href;
      link.rel = 'noreferrer noopener';
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      this.notice.set(apiMessage(error));
    } finally {
      this.downloading.set(false);
    }
  }
}
