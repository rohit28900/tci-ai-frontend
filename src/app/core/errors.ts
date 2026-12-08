import { HttpErrorResponse } from '@angular/common/http';

export function apiMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) return 'Something went wrong. Try again.';
  const detail = error.error?.error;
  if (typeof detail?.message === 'string') return detail.message;
  return error.status === 0 ? 'Cannot connect to the TCI API.' : 'The request could not be completed.';
}

export function uploadIssue(code: string | null): string {
  switch (code) {
    case 'duplicate_document': return 'Already uploaded to this knowledge base.';
    case 'document_upload_in_progress': return 'An identical file is already uploading.';
    default: return code ?? '';
  }
}
