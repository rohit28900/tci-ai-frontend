import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  Conversation, Credentials, DocumentItem, Download, IngestionJob, KnowledgeBase, Page,
  Session, Turn, UploadResult, User,
} from '../models/api';

@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);
  private readonly root = '/api/v1';

  login(credentials: Credentials) { return this.http.post<Session>(this.root + '/auth/login', credentials); }
  signup(credentials: Credentials) { return this.http.post<void>(this.root + '/auth/signup', credentials); }
  me(token: string) {
    return this.http.get<User>(this.root + '/auth/me', {
      headers: new HttpHeaders({ Authorization: 'Bearer ' + token }),
    });
  }
  logout() { return this.http.post<void>(this.root + '/auth/logout', null); }
  knowledgeBases(page = 1) {
    return this.http.get<Page<KnowledgeBase>>(this.root + '/knowledge-bases', { params: { page } });
  }
  documents(base: string, page = 1) {
    return this.http.get<Page<DocumentItem>>(this.base(base) + '/documents', { params: { page } });
  }
  conversations(base: string | null, page = 1) {
    return this.http.get<Page<Conversation>>(this.conversationsPath(base), { params: { page } });
  }
  createConversation(base: string | null, title: string) {
    return this.http.post<Conversation>(this.conversationsPath(base), { title });
  }
  messages(base: string | null, conversation: string, page = 1) {
    return this.http.get<Page<Turn>>(this.messagesPath(base, conversation), { params: { page } });
  }
  send(base: string | null, conversation: string, question: string) {
    return this.http.post<Turn>(this.messagesPath(base, conversation), { question });
  }
  upload(base: string, form: FormData) {
    return this.http.post<{ results: UploadResult[] }>(this.base(base, true) + '/documents/batch', form);
  }
  uploadRevision(base: string, document: string, file: File) {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<DocumentItem>(this.base(base, true) + '/documents/' + document + '/revisions', form);
  }
  queue(base: string, document: string, retryFailed = false) {
    return this.http.post<IngestionJob>(this.base(base, true) + '/documents/' + document + '/ingestion', null,
      { params: retryFailed ? { retry_failed: true } : {} });
  }
  status(base: string, document: string) {
    return this.http.get<IngestionJob>(this.base(base) + '/documents/' + document + '/ingestion');
  }
  download(base: string, document: string) {
    return this.http.post<Download>(this.base(base) + '/documents/' + document + '/download-url', null);
  }
  private base(id: string, admin = false) {
    return this.root + (admin ? '/admin' : '') + '/knowledge-bases/' + id;
  }
  private conversationsPath(base: string | null) {
    return (base ? this.base(base) : this.root + '/department') + '/conversations';
  }
  private messagesPath(base: string | null, conversation: string) {
    return this.conversationsPath(base) + '/' + conversation + '/messages';
  }
}
