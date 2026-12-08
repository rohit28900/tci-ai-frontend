import { Conversation, DocumentItem, IngestionJob, KnowledgeBase, Page, Turn, UploadResult } from '../../models/api';

export interface WorkspaceState {
  bases: Page<KnowledgeBase> | null;
  selectedBase: KnowledgeBase | null;
  documents: Page<DocumentItem> | null;
  conversations: Page<Conversation> | null;
  selectedConversation: Conversation | null;
  turns: Page<Turn> | null;
  jobs: Record<string, IngestionJob>;
  uploads: UploadResult[];
  busy: boolean;
  pendingQuestion: string | null;
  error: string | null;
}

export const initialWorkspace: WorkspaceState = {
  bases: null, selectedBase: null, documents: null, conversations: null, selectedConversation: null,
  turns: null, jobs: {}, uploads: [], busy: false, pendingQuestion: null, error: null,
};
