import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { Conversation, DocumentItem, IngestionJob, KnowledgeBase, Page, Turn, UploadResult } from '../../models/api';

export const WorkspaceActions = createActionGroup({
  source: 'Workspace',
  events: {
    'Started': props<{ pendingQuestion: string | null }>(),
    'Finished': emptyProps(),
    'Failed': props<{ error: string }>(),
    'Bases loaded': props<{ bases: Page<KnowledgeBase> }>(),
    'Base selected': props<{ base: KnowledgeBase }>(),
    'Documents loaded': props<{ documents: Page<DocumentItem>; jobs: Record<string, IngestionJob> }>(),
    'Conversations loaded': props<{ conversations: Page<Conversation> }>(),
    'Conversation selected': props<{ conversation: Conversation }>(),
    'Turns loaded': props<{ turns: Page<Turn> }>(),
    'Job loaded': props<{ job: IngestionJob }>(),
    'Upload reported': props<{ uploads: UploadResult[] }>(),
  },
});
