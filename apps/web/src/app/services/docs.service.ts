import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { NavigationNode } from '../models/nav.model';
import { MarkdownDocument } from '../models/doc.model';
import { SearchResult } from '../models/search.model';

@Injectable({ providedIn: 'root' })
export class DocsService {
  private http = inject(HttpClient);

  getNavigation(): Observable<NavigationNode[]> {
    return this.http.get<NavigationNode[]>('/api/navigation');
  }

  getDoc(slug: string): Observable<MarkdownDocument> {
    return this.http.get<MarkdownDocument>(`/api/docs/${slug}`);
  }

  search(q: string): Observable<SearchResult[]> {
    return this.http.get<SearchResult[]>('/api/search', { params: { q } });
  }
}
