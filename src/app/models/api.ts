export interface Credentials { email: string; password: string }
export interface Session { access_token: string; expires_in: number }
export interface User { id: string; email: string; is_admin: boolean; department_id: string | null }
export interface Page<T> { items: T[]; page: number; page_size: number; total: number }
export interface KnowledgeBase {
  id: string; name: string; slug: string; description: string; department_id: string | null; is_active: boolean;
}
export interface DocumentItem { id: string; version?: number; filename: string; size_bytes: number; media_type: string; created_at: string }
export interface UploadResult { filename: string; status: 'stored' | 'rejected' | 'failed'; code: string | null; document?: DocumentItem | null }
export interface IngestionJob {
  id: string; document_id: string;
  status: 'queued' | 'processing' | 'extracted' | 'indexing' | 'ready' | 'failed' | 'cancelled';
  error_code: string | null;
}
export interface Conversation { id: string; title: string }
export interface Citation { source: number; document_id: string; filename: string; page_number: number | null; excerpt: string }
export interface Turn {
  ordinal: number;
  question: string;
  response: { status: 'answered' | 'insufficient_evidence'; answer: string; citations: Citation[] };
}
export function ingestionInProgress(status: string | undefined): boolean {
  return status === 'queued' || status === 'processing' || status === 'extracted' || status === 'indexing';
}
export interface Download { url: string; expires_in: number }
export interface Department { id: string; name: string; slug: string }
export interface AdminDocumentRow extends DocumentItem {
  knowledge_base_id: string;
  knowledge_base_name: string;
  department_name: string | null;
  status: IngestionJob['status'] | 'uploaded';
  can_retry: boolean;
  error_code: string | null;
}
export interface TokenUsageBucket {
  start_unix_seconds: number;
  chat: number | null;
  embedding: number | null;
}
export interface ModelTokenUsage {
  operation: 'chat' | 'embedding';
  input_tokens: number | null;
  output_tokens: number | null;
  total_tokens: number | null;
}
export interface AdminOverview {
  documents: number; ready_documents: number; processing_documents: number; failed_documents: number; users: number; departments: number; knowledge_bases: number;
}
