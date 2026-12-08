import { createFeature, createReducer, on } from '@ngrx/store';
import { AuthActions } from '../auth/auth.actions';
import { WorkspaceActions as A } from './workspace.actions';
import { initialWorkspace } from './workspace.state';

export const workspaceFeature = createFeature({
  name: 'workspace',
  reducer: createReducer(
    initialWorkspace,
    on(AuthActions.sessionCleared, AuthActions.loginStarted, () => initialWorkspace),
    on(A.started, (state, { pendingQuestion }) => ({ ...state, busy: true, pendingQuestion, error: null })),
    on(A.finished, state => ({ ...state, busy: false, pendingQuestion: null })),
    on(A.failed, (state, { error }) => ({ ...state, error, busy: false, pendingQuestion: null })),
    on(A.basesLoaded, (state, { bases }) => ({ ...state, bases })),
    on(A.baseSelected, (state, { base }) => ({
      ...initialWorkspace, bases: state.bases, selectedBase: base, busy: state.busy,
    })),
    on(A.documentsLoaded, (state, { documents, jobs }) => ({ ...state, documents, jobs })),
    on(A.conversationsLoaded, (state, { conversations }) => ({ ...state, conversations })),
    on(A.conversationSelected, (state, { conversation }) => ({
      ...state, selectedConversation: conversation, turns: null,
    })),
    on(A.turnsLoaded, (state, { turns }) => ({ ...state, turns })),
    on(A.jobLoaded, (state, { job }) => ({ ...state, jobs: { ...state.jobs, [job.document_id]: job } })),
    on(A.uploadReported, (state, { uploads }) => ({ ...state, uploads })),
  ),
});
