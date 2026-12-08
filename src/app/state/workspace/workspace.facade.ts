import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Action, Store } from '@ngrx/store';
import { catchError, firstValueFrom, forkJoin, of, throwError } from 'rxjs';
import { Api } from '../../core/api';
import { apiMessage } from '../../core/errors';
import { Conversation, IngestionJob, KnowledgeBase } from '../../models/api';
import { authFeature } from '../auth/auth.reducer';
import { WorkspaceActions as A } from './workspace.actions';
import { workspaceFeature } from './workspace.reducer';

@Injectable({ providedIn: 'root' })
export class WorkspaceFacade {
  private readonly store = inject(Store);
  private readonly api = inject(Api);
  private readonly token = this.store.selectSignal(authFeature.selectToken);
  readonly state = this.store.selectSignal(workspaceFeature.selectWorkspaceState);

  private async run(
    operation: (dispatch: (action: Action) => void, active: () => boolean) => Promise<void>,
    pendingQuestion: string | null = null,
  ) {
    const token = this.token();
    if (!token || this.state().busy) return;
    const active = () => this.token() === token;
    const dispatch = (action: Action) => { if (active()) this.store.dispatch(action); };
    dispatch(A.started({ pendingQuestion }));
    try {
      await operation(dispatch, active);
      dispatch(A.finished());
    } catch (error) {
      dispatch(A.failed({ error: apiMessage(error) }));
    }
  }

  loadBases(page = 1) {
    return this.run(async dispatch => {
      const bases = await firstValueFrom(this.api.knowledgeBases(page));
      dispatch(A.basesLoaded({ bases }));
    });
  }

  selectBase(base: KnowledgeBase) {
    return this.run(async (dispatch, active) => {
      dispatch(A.baseSelected({ base }));
      const [documents, conversations] = await Promise.all([
        this.loadDocuments(base.id, 1), firstValueFrom(this.api.conversations(base.id)),
      ]);
      if (!active()) return;
      dispatch(A.documentsLoaded(documents));
      dispatch(A.conversationsLoaded({ conversations }));
    });
  }

  documents(page = 1) {
    const base = this.state().selectedBase;
    if (!base) return;
    return this.run(async dispatch => dispatch(A.documentsLoaded(await this.loadDocuments(base.id, page))));
  }

  conversations(page = 1) {
    const base = this.state().selectedBase;
    return this.run(async dispatch => {
      dispatch(A.conversationsLoaded({ conversations: await firstValueFrom(this.api.conversations(base?.id ?? null, page)) }));
    });
  }

  selectConversation(conversation: Conversation) {
    const base = this.state().selectedBase;
    return this.run(async dispatch => {
      dispatch(A.conversationSelected({ conversation }));
      dispatch(A.turnsLoaded({ turns: await firstValueFrom(this.api.messages(base?.id ?? null, conversation.id)) }));
    });
  }

  messages(page: number) {
    const { selectedBase, selectedConversation } = this.state();
    if (!selectedConversation) return;
    return this.run(async dispatch => {
      dispatch(A.turnsLoaded({
        turns: await firstValueFrom(this.api.messages(selectedBase?.id ?? null, selectedConversation.id, page)),
      }));
    });
  }

  createConversation(title: string) {
    const base = this.state().selectedBase;
    return this.run(async (dispatch, active) => {
      const conversation = await firstValueFrom(this.api.createConversation(base?.id ?? null, title));
      if (!active()) return;
      dispatch(A.conversationSelected({ conversation }));
      dispatch(A.turnsLoaded({ turns: { items: [], page: 1, page_size: 20, total: 0 } }));
      dispatch(A.conversationsLoaded({ conversations: await firstValueFrom(this.api.conversations(base?.id ?? null)) }));
    });
  }

  send(question: string) {
    const { selectedBase: base, selectedConversation: conversation } = this.state();
    if (!conversation) return;
    return this.run(async (dispatch, active) => {
      const turn = await firstValueFrom(this.api.send(base?.id ?? null, conversation.id, question));
      if (!active()) return;
      const size = this.state().turns?.page_size ?? 20;
      const lastPage = Math.max(1, Math.ceil(turn.ordinal / size));
      dispatch(A.turnsLoaded({ turns: await firstValueFrom(this.api.messages(base?.id ?? null, conversation.id, lastPage)) }));
    }, question);
  }

  upload(files: File[]) {
    const base = this.state().selectedBase;
    if (!base || files.length === 0) return;
    const form = new FormData();
    for (const file of files) form.append('files', file);
    return this.run(async (dispatch, active) => {
      const { results } = await firstValueFrom(this.api.upload(base.id, form));
      dispatch(A.uploadReported({ uploads: results }));
      if (active()) dispatch(A.documentsLoaded(await this.loadDocuments(base.id, 1)));
    });
  }

  queue(document: string) {
    const base = this.state().selectedBase;
    if (!base) return;
    return this.run(async dispatch => {
      dispatch(A.jobLoaded({ job: await firstValueFrom(this.api.queue(base.id, document)) }));
    });
  }

  private async loadDocuments(id: string, page: number) {
    const documents = await firstValueFrom(this.api.documents(id, page));
    const jobs: Record<string, IngestionJob> = {};
    if (documents.items.length) {
      const statuses = await firstValueFrom(forkJoin(documents.items.map(document =>
        this.api.status(id, document.id).pipe(catchError((error: HttpErrorResponse) =>
          error.status === 404 ? of(null) : throwError(() => error),
        )),
      )));
      for (const status of statuses) if (status) jobs[status.document_id] = status;
    }
    return { documents, jobs };
  }
}
