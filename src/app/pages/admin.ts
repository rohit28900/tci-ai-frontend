import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { SkeletonModule } from 'primeng/skeleton';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { DialogModule } from 'primeng/dialog';
import { TextareaModule } from 'primeng/textarea';
import { CardModule } from 'primeng/card';
import { FileUpload, FileUploadModule } from 'primeng/fileupload';
import { MessageModule } from 'primeng/message';
import { PaginatorModule } from 'primeng/paginator';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { firstValueFrom } from 'rxjs';
import { Api } from '../core/api';
import { AdminApi } from '../core/admin.api';
import { apiMessage, uploadIssue } from '../core/errors';
import { ingestionInProgress, AdminDocumentRow, AdminOverview, Department, DocumentItem, IngestionJob, KnowledgeBase, ModelTokenUsage, Page, TokenUsageBucket, UploadResult, User } from '../models/api';
import { TokenUsageChart } from './token-usage-chart';
import { AuthFacade } from '../state/auth/auth.facade';

const DEPARTMENT_ICONS: Readonly<Partial<Record<string, string>>> = {
  operations: 'pi-cog',
  ops: 'pi-cog',
  logistics: 'pi-truck',
  logistic: 'pi-truck',
  logestic: 'pi-truck',
  hr: 'pi-users',
  'human-resource': 'pi-users',
  'human-resources': 'pi-users',
};

function departmentIcon(department: Department): string {
  const name = department.name.trim().toLowerCase().replace(/\s+/g, '-');
  return DEPARTMENT_ICONS[name] ?? DEPARTMENT_ICONS[department.slug] ?? 'pi-sitemap';
}

@Component({
  selector: 'app-admin',
  imports: [TokenUsageChart, RouterLink, FormsModule, DatePipe, DecimalPipe, ButtonModule, CardModule, DialogModule, FileUploadModule, IconFieldModule, InputIconModule, InputTextModule, MessageModule, PaginatorModule, ProgressSpinnerModule, SelectModule, SkeletonModule, TableModule, TagModule, TextareaModule],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
})
export class AdminPage implements OnInit {
  private readonly api = inject(Api);
  private readonly admin = inject(AdminApi);
  private readonly toast = inject(MessageService);
  readonly uploadIssue = uploadIssue;
  readonly auth = inject(AuthFacade);
  readonly loading = signal(false);
  private readonly route = inject(ActivatedRoute);
  readonly view: 'overview' | 'departments' | 'documents' | 'users' = this.route.snapshot.data['view'];
  readonly documents = signal<Page<AdminDocumentRow> | null>(null);
  readonly documentDetail = signal<AdminDocumentRow | null>(null);
  readonly uploadDialog = signal(false);
  readonly catalogLoading = signal(false);
  readonly catalogError = signal('');
  readonly documentStatuses = [
    { id: '', name: 'All statuses' }, { id: 'in_progress', name: 'In progress' }, { id: 'uploaded', name: 'Uploaded' },
    { id: 'queued', name: 'Queued' }, { id: 'processing', name: 'Processing' },
    { id: 'extracted', name: 'Extracted' }, { id: 'indexing', name: 'Indexing' },
    { id: 'ready', name: 'Ready' }, { id: 'failed', name: 'Failed' }, { id: 'cancelled', name: 'Cancelled' },
  ];
  readonly documentDepartments = () => [{ id: '', name: 'All departments' }, ...this.departments()];
  documentQuery = '';
  documentDepartment = '';
  documentStatus = this.documentStatuses.find(item => item.id === this.route.snapshot.queryParamMap.get('status'))?.id ?? '';
  private appliedDocumentFilters = { query: '', department: '', status: this.documentStatus };
  readonly catalogHasFilters = () => Object.values(this.appliedDocumentFilters).some(Boolean);
  readonly selectedDepartment = signal<string | null | undefined>(undefined);
  readonly documentGroups = signal<{ base: KnowledgeBase; page: Page<DocumentItem> }[]>([]);
  readonly departmentOptions = () => [{ id: '', name: 'No department' }, ...this.departments()];
  private readonly destroyRef = inject(DestroyRef);
  private tokenUsageLoading = false;
  readonly tokenUsageHistory = signal<TokenUsageBucket[]>([]);
  readonly tokenUsage = signal<ModelTokenUsage[]>([]);
  readonly tokenUsageError = signal('');
  readonly overview = signal<AdminOverview | null>(null);
  readonly bases = signal<KnowledgeBase[]>([]);

  readonly departmentBases = () => this.bases().filter(base => base.department_id === this.selectedDepartment());
  readonly selectedName = () => this.selectedDepartment() === null ? 'Shared documents' :
    this.departments().find(department => department.id === this.selectedDepartment())?.name;
  readonly jobs = signal<Record<string, IngestionJob>>({});
  readonly departments = signal<Department[]>([]);
  readonly departmentQuery = signal('');
  readonly departmentCards = computed(() => {
    const baseCounts = new Map<string | null, number>();
    for (const base of this.bases()) {
      baseCounts.set(base.department_id, (baseCounts.get(base.department_id) ?? 0) + 1);
    }
    const cards = this.departments().map(department => ({
      ...department, icon: departmentIcon(department), shared: false, bases: baseCounts.get(department.id) ?? 0,
    }));
    const sharedBases = baseCounts.get(null);
    const query = this.departmentQuery().trim().toLowerCase();
    return [
      ...cards,
      ...(sharedBases ? [{ id: null, name: 'Shared documents', slug: 'shared', icon: 'pi-folder-open',
        shared: true, bases: sharedBases }] : []),
    ].filter(card => card.name.toLowerCase().includes(query) || card.slug.toLowerCase().includes(query));
  });
  readonly users = signal<Page<User> | null>(null);
  readonly signupRequests = signal<Page<User> | null>(null);
  readonly signupTarget = signal<User | null>(null);
  readonly uploads = signal<(UploadResult & { ingestion?: string })[]>([]);
  readonly roleTarget = signal<User | null>(null);
  readonly metrics = [
    { key: 'documents', label: 'Uploaded documents', icon: 'pi-file', tone: 'blue', route: '/admin/documents', action: 'Browse documents', query: {} },
    { key: 'ready_documents', label: 'Ready for search', icon: 'pi-bolt', tone: 'green', route: '/admin/documents', action: 'View indexed documents', query: { status: 'ready' } },
    { key: 'users', label: 'Users', icon: 'pi-users', tone: 'violet', route: '/admin/users', action: 'Manage user access', query: {} },
    { key: 'departments', label: 'Departments', icon: 'pi-sitemap', tone: 'amber', route: '/admin/departments', action: 'Manage departments', query: {} },
    { key: 'knowledge_bases', label: 'Active knowledge bases', icon: 'pi-book', tone: 'rose', route: '/admin/departments', action: 'Browse knowledge bases by department', query: {} },
  ] as const;
  baseId = '';
  departmentName = '';
  departmentSlug = '';
  editingDepartment = '';
  departmentDialog = false;
  knowledgeBaseDialog = false;
  knowledgeBaseName = '';
  knowledgeBaseSlug = '';
  knowledgeBaseDescription = '';

  ngOnInit() {
    void this.loadPage();
    if (this.view !== 'users') {
      const timer = setInterval(() => void this.updateLiveData(), 15_000);
      this.destroyRef.onDestroy(() => clearInterval(timer));
    }
  }

  private async updateLiveData() {
    if (this.view === 'overview') {
      await Promise.allSettled([
        this.loadTokenUsage(),
        firstValueFrom(this.admin.overview()).then(overview => this.overview.set(overview)),
      ]);
      return;
    }
    if (this.loading()) return;
    if (this.view === 'documents') {
      const previous = this.documents();
      if (!previous) return;
      const filters = this.appliedDocumentFilters;
      try {
        const page = await firstValueFrom(this.admin.documents(previous.page, filters.query, filters.department, filters.status));
        if (!this.loading() && this.documents() === previous) this.documents.set(page);
      } catch { /* Keep the current page if a background update fails. */ }
      return;
    }
    for (const group of this.documentGroups()) {
      if (group.page.items.some(item => ingestionInProgress(this.jobs()[item.id]?.status))) {
        await this.documentPage(group.base, group.page.page);
      }
    }
  }

  private loadPage() {
    return this.run(async () => {
      if (this.view === 'overview') {
        await Promise.all([
          firstValueFrom(this.admin.overview()).then(overview => this.overview.set(overview)),
          this.loadTokenUsage(),
        ]);
        return;
      }
      if (this.view === 'documents') {
        await Promise.all([this.loadDepartments(), this.loadBases(), this.loadCatalog(this.documents()?.page ?? 1)]);
        return;
      }
      if (this.view === 'users') {
        await Promise.all([this.loadDepartments(), this.loadUsers(), this.loadSignupRequests()]);
        return;
      }
      await Promise.all([this.loadDepartments(), this.loadBases()]);
      if (this.selectedDepartment() !== undefined) await this.loadGroups();
    });
  }

  private async loadTokenUsage() {
    if (this.tokenUsageLoading) return;
    this.tokenUsageLoading = true;
    this.tokenUsageError.set('');
    try {
      const [totals, history] = await Promise.all([
        firstValueFrom(this.admin.modelUsage()), firstValueFrom(this.admin.modelUsageHistory()),
      ]);
      this.tokenUsage.set(totals);
      this.tokenUsageHistory.set(history);
    } catch (error) {
      this.tokenUsageError.set(apiMessage(error));
    } finally {
      this.tokenUsageLoading = false;
    }
  }

  filterDocuments() {
    return this.run(async () => {
      const filters = { query: this.documentQuery.trim(), department: this.documentDepartment, status: this.documentStatus };
      await this.loadCatalog(1, filters);
      this.appliedDocumentFilters = filters;
    });
  }

  clearDocumentFilters() {
    this.documentQuery = '';
    this.documentDepartment = '';
    this.documentStatus = '';
    return this.filterDocuments();
  }

  documentStatusLabel(status: string): string {
    return this.documentStatuses.find(option => option.id === status)?.name ?? status;
  }

  documentIcon(filename: string): string {
    return filename.toLowerCase().endsWith('.pdf') ? 'pi-file-pdf' : 'pi-file';
  }

  uploadBaseLabel(base: KnowledgeBase): string {
    const department = this.departments().find(item => item.id === base.department_id);
    return department ? `${base.name} · ${department.name}` : base.name;
  }

  openUploadDialog() {
    this.uploads.set([]);
    this.uploadDialog.set(true);
  }

  uploadCatalogFiles(uploader: FileUpload) {
    return this.upload(uploader.files, true, () => uploader.clear());
  }

  catalogSelectionIssue(files: File[]): string {
    if (files.length > 5) return 'Choose up to 5 files per upload.';
    if (files.reduce((sum, file) => sum + file.size, 0) > 25 * 1024 ** 2) {
      return 'The selected files exceed 25 MiB in total.';
    }
    return '';
  }

  catalogPage(page: number) {
    return this.run(() => this.loadCatalog(page));
  }

  private async loadCatalog(page: number, filters = this.appliedDocumentFilters) {
    this.catalogLoading.set(true);
    this.catalogError.set('');
    try {
      this.documents.set(await firstValueFrom(
        this.admin.documents(page, filters.query, filters.department, filters.status),
      ));
    } catch (error) {
      this.catalogError.set(apiMessage(error));
      throw error;
    } finally {
      this.catalogLoading.set(false);
    }
  }

  uploadRevision(document: AdminDocumentRow, event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > 10 * 1024 ** 2) {
      this.notify('warn', 'Choose a file up to 10 MiB.');
      return;
    }
    return this.run(async () => {
      const revision = await firstValueFrom(this.api.uploadRevision(document.knowledge_base_id, document.id, file));
      this.documentDetail.set(null);
      this.notify('success', `Version ${revision.version} published. Indexing queued.`);
      await this.loadCatalog(1);
    });
  }

  private async loadBases() {
    const bases: KnowledgeBase[] = [];
    for (let page = 1; ; page++) {
      const result = await firstValueFrom(this.api.knowledgeBases(page));
      bases.push(...result.items);
      if (page * result.page_size >= result.total || !result.items.length) break;
    }
    this.bases.set(bases);
  }

  private async loadDepartments() {
    const departments: Department[] = [];
    for (let page = 1; ; page++) {
      const result = await firstValueFrom(this.admin.departments(page));
      departments.push(...result.items);
      if (page * result.page_size >= result.total || !result.items.length) break;
    }
    this.departments.set(departments);
  }

  openDepartment(id: string | null) {
    return this.run(async () => {
      this.selectedDepartment.set(id);
      this.uploads.set([]);
      this.jobs.set({});
      this.documentGroups.set([]);
      await this.loadGroups();
    });
  }

  backToDepartments() {
    this.selectedDepartment.set(undefined);
    this.documentGroups.set([]);
    this.uploads.set([]);
  }

  private async loadGroups() {
    const bases = this.departmentBases();
    if (!bases.some(base => base.id === this.baseId)) this.baseId = bases[0]?.id ?? '';
    const groups = [];
    for (const base of bases) groups.push(await this.loadDocuments(base, 1));
    this.documentGroups.set(groups);
  }

  documentPage(base: KnowledgeBase, page: number) {
    return this.run(async () => {
      const group = await this.loadDocuments(base, page);
      this.documentGroups.update(groups => groups.map(item => item.base.id === base.id ? group : item));
    });
  }

  private async loadDocuments(base: KnowledgeBase, page: number) {
    const documents = await firstValueFrom(this.api.documents(base.id, page));
    const statuses = await Promise.all(documents.items.map(async document => {
      try { return await firstValueFrom(this.api.status(base.id, document.id)); }
      catch (error) {
        if (!(error instanceof HttpErrorResponse) || error.status !== 404) throw error;
        return null;
      }
    }));
    this.jobs.update(jobs => ({
      ...jobs, ...Object.fromEntries(statuses.filter(job => job !== null).map(job => [job.document_id, job])),
    }));
    return { base, page: documents };
  }

  openKnowledgeBaseDialog() {
    this.knowledgeBaseName = '';
    this.knowledgeBaseSlug = '';
    this.knowledgeBaseDescription = '';
    this.knowledgeBaseDialog = true;
  }

  saveKnowledgeBase() {
    const departmentId = this.selectedDepartment();
    const name = this.knowledgeBaseName.trim();
    if (departmentId === undefined || !name) return;
    const slug = this.knowledgeBaseSlug.trim() ||
      name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80).replace(/-$/, '');
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      this.notify('error', 'Enter a slug using lowercase letters, numbers, and hyphens.');
      return;
    }
    return this.run(async () => {
      const created = await firstValueFrom(this.admin.createKnowledgeBase({
        name, slug, description: this.knowledgeBaseDescription.trim(), department_id: departmentId,
      }));
      this.bases.update(bases => [...bases, created]);
      this.baseId = created.id;
      this.documentGroups.update(groups => [...groups, {
        base: created, page: { items: [], page: 1, page_size: 20, total: 0 },
      }]);
      this.knowledgeBaseDialog = false;
      this.notify('success', 'Knowledge base created. You can now upload documents.');
    });
  }

  userPage(page: number) {
    return this.run(() => this.loadUsers(page));
  }

  signupPage(page: number) {
    return this.run(() => this.loadSignupRequests(page));
  }

  approveSignup() {
    const target = this.signupTarget();
    if (!target) return;
    return this.run(async () => {
      await firstValueFrom(this.admin.approveSignup(target.id));
      this.signupTarget.set(null);
      this.notify('success', 'Account approved. The user can now sign in.');
      await Promise.all([this.loadSignupRequests(), this.loadUsers()]);
    });
  }

  private async loadUsers(page = this.users()?.page ?? 1) {
    this.users.set(await firstValueFrom(this.admin.users(page)));
  }

  private async loadSignupRequests(page = this.signupRequests()?.page ?? 1) {
    const queue = await firstValueFrom(this.admin.signupRequests(page));
    const lastPage = Math.max(1, Math.ceil(queue.total / queue.page_size));
    this.signupRequests.set(page > lastPage ? await firstValueFrom(this.admin.signupRequests(lastPage)) : queue);
  }

  editDepartment(department?: Department) {
    this.editingDepartment = department?.id ?? '';
    this.departmentName = department?.name ?? '';
    this.departmentSlug = department?.slug ?? '';
    this.departmentDialog = true;
  }

  saveDepartment() {
    return this.run(async () => {
      const name = this.departmentName.trim();
      if (!name) return;
      const slug = this.departmentSlug.trim() || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (!this.editingDepartment && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
        this.notify('error', 'Enter a slug using letters, numbers, and hyphens.');
        return;
      }
      if (this.editingDepartment) {
        await firstValueFrom(this.admin.renameDepartment(this.editingDepartment, name));
      } else {
        await firstValueFrom(this.admin.createDepartment(name, slug));
      }
      this.departmentDialog = false;
      this.notify('success', this.editingDepartment ? 'Department renamed.' : 'Department created.');
      await this.loadDepartments();
    });
  }

  assignDepartment(user: User, department: string) {
    return this.run(async () => {
      const updated = await firstValueFrom(this.admin.assignDepartment(user.id, department || null));
      this.updateUser(updated);
      this.notify('success', 'Department access updated.');
    });
  }

  changeRole() {
    const target = this.roleTarget();
    if (!target) return;
    return this.run(async () => {
      const user = await firstValueFrom(this.admin.setAdmin(target.id, !target.is_admin));
      this.updateUser(user);
      this.roleTarget.set(null);
      this.notify('success', 'Administrator access updated.');
    });
  }

  upload(files: File[], indexAfterUpload = false, onReceived?: () => void) {
    if (!this.baseId || !files.length) return;
    if (this.catalogSelectionIssue(files) || files.some(file => file.size > 10 * 1024 ** 2)) {
      this.notify('warn', 'Choose up to 5 files, 10 MiB each and 25 MiB total.');
      return;
    }
    const form = new FormData();
    for (const file of files) form.append('files', file);
    return this.run(async () => {
      const base = this.baseId;
      this.uploads.set([]);
      const { results } = await firstValueFrom(this.api.upload(base, form));
      const items = results.map(result => ({
        ...result, ingestion: indexAfterUpload && result.document ? 'Submitting for indexing…' : undefined,
      }));
      this.uploads.set(items);
      onReceived?.();
      let queued = 0;
      if (indexAfterUpload) {
        for (const [position, item] of items.entries()) {
          if (!item.document) continue;
          let ingestion: string;
          try {
            const job = await firstValueFrom(this.api.queue(base, item.document.id));
            ingestion = job.status;
            queued++;
          } catch (error) {
            ingestion = apiMessage(error);
          }
          this.uploads.update(current => current.map((row, index) => index === position ? { ...row, ingestion } : row));
        }
      }
      const stored = results.filter(result => result.status === 'stored').length;
      const complete = stored === results.length && (!indexAfterUpload || queued === stored);
      const summary = indexAfterUpload ? `${stored} uploaded, ${queued} submitted for indexing.` : `${stored} of ${results.length} files uploaded.`;
      this.notify(complete ? 'success' : 'warn', summary);
      if (this.view === 'documents') await this.loadCatalog(1);
      else await this.loadGroups();
    });
  }

  queue(baseId: string, document: DocumentItem, retryFailed = false) {
    return this.run(async () => {
      const job = await firstValueFrom(this.api.queue(baseId, document.id, retryFailed));
      this.jobs.update(jobs => ({ ...jobs, [document.id]: job }));
      if (this.view === 'documents') await this.loadCatalog(this.documents()?.page ?? 1);
      this.notify(job.status === 'failed' ? 'warn' : 'success', `${document.filename}: ${job.status}.`);
    });
  }

  download(baseId: string, document: DocumentItem) {
    return this.run(async () => {
      const response = await firstValueFrom(this.api.download(baseId, document.id));
      const url = new URL(response.url);
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Invalid download URL');
      const link = window.document.createElement('a');
      link.href = url.href;
      link.rel = 'noreferrer noopener';
      link.target = '_blank';
      link.click();
    });
  }

  failureDescription(code: string): string {
    switch (code) {
      case 'vector_index_unavailable': return 'The embedding or vector storage service was unavailable. Retry after the service recovers.';
      case 'object_storage_unavailable': return 'The worker could not read the stored file. Check object storage and retry.';
      case 'lease_expired': return 'The worker did not finish the job in time. Check the worker and retry.';
      case 'pdf_no_extractable_text': return 'No text could be extracted. Upload a searchable copy or a clearer scan.';
      case 'document_text_too_large': return 'The extracted text exceeded the limit. Split the file into smaller documents.';
      default: return 'Check the ingestion error code before uploading a corrected file.';
    }
  }

  fileSize(bytes: number): string {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 ** 2) return (bytes / 1024).toFixed(1) + ' KiB';
    return (bytes / 1024 ** 2).toFixed(1) + ' MiB';
  }

  private updateUser(user: User) {
    this.users.update(page => page ? { ...page, items: page.items.map(row => row.id === user.id ? user : row) } : null);
  }

  private async run(work: () => Promise<void>) {
    if (this.loading()) return;
    this.loading.set(true);
    try { await work(); }
    catch (error) { this.notify('error', apiMessage(error)); }
    finally { this.loading.set(false); }
  }

  private notify(severity: 'success' | 'warn' | 'error', summary: string) {
    this.toast.add({ severity, summary });
  }
}
