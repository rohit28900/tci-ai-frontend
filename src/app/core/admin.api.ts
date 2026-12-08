import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { AdminDocumentRow, AdminOverview, Department, KnowledgeBase, ModelTokenUsage, Page, TokenUsageBucket, User } from '../models/api';

@Injectable({ providedIn: 'root' })
export class AdminApi {
  private readonly http = inject(HttpClient);
  private readonly root = '/api/v1/admin';

  modelUsageHistory() { return this.http.get<TokenUsageBucket[]>(this.root + '/model-usage/history'); }
  modelUsage() { return this.http.get<ModelTokenUsage[]>(this.root + '/model-usage'); }
  overview() { return this.http.get<AdminOverview>(this.root + '/overview'); }
  documents(page: number, query: string, department: string, status: string) {
    return this.http.get<Page<AdminDocumentRow>>(this.root + '/documents', {
      params: { page, query, ...(department ? { department_id: department } : {}), ...(status ? { status } : {}) },
    });
  }
  users(page = 1) { return this.http.get<Page<User>>(this.root + '/users', { params: { page } }); }
  signupRequests(page = 1) {
    return this.http.get<Page<User>>(this.root + '/signup-requests', { params: { page } });
  }
  approveSignup(id: string) {
    return this.http.post<User>(this.root + '/signup-requests/' + id + '/approve', null);
  }
  departments(page = 1) {
    return this.http.get<Page<Department>>(this.root + '/departments', { params: { page, page_size: 100 } });
  }
  createKnowledgeBase(payload: Pick<KnowledgeBase, 'name' | 'slug' | 'description' | 'department_id'>) {
    return this.http.post<KnowledgeBase>(this.root + '/knowledge-bases', payload);
  }
  createDepartment(name: string, slug: string) {
    return this.http.post<Department>(this.root + '/departments', { name, slug });
  }
  renameDepartment(id: string, name: string) {
    return this.http.patch<Department>(this.root + '/departments/' + id, { name });
  }
  assignDepartment(id: string, department: string | null) {
    return this.http.patch<User>(this.root + '/users/' + id + '/department', { department_id: department });
  }
  setAdmin(id: string, isAdmin: boolean) {
    return this.http.patch<User>(this.root + '/users/' + id + '/role', { is_admin: isAdmin });
  }
}
