import {
  Component,
  ChangeDetectionStrategy,
  input,
  output,
  signal,
  computed,
  effect,
  ElementRef,
  ViewChild,
  HostListener,
  inject,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Subject, debounceTime, switchMap, of, catchError } from 'rxjs';
import { IconComponent } from '../icon/icon.component';
import { DocsService } from '../../services/docs.service';
import { SearchResult } from '../../models/search.model';

interface ResultItem {
  kind: 'page' | 'ai' | 'action';
  title: string;
  path: string;
  slug?: string;
  excerpt?: string;
}
interface ResultGroup {
  group: string;
  items: ResultItem[];
}

@Component({
  selector: 'app-cmdk',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div class="cmdk-shroud" (click)="dismiss()">
        <div class="cmdk" (click)="$event.stopPropagation()">
          <div class="cmdk-input">
            <app-icon name="search" [size]="18" />
            <input #inputEl
              placeholder="Buscar artigos, perguntar ao Lume…"
              [(ngModel)]="query"
              (ngModelChange)="onQueryChange()" />
            <span class="esc">esc</span>
          </div>

          <div class="cmdk-results">
            @if (loading()) {
              <div style="padding: 32px 12px; text-align: center; color: var(--muted); font-size: 13px">
                Buscando…
              </div>
            }
            @if (!loading() && groups().length === 0) {
              <div style="padding: 32px 12px; text-align: center; color: var(--muted); font-size: 13px">
                @if (query().trim()) {
                  Sem resultados para "<span style="color: var(--ink)">{{ query() }}</span>".<br/>
                  <button style="margin-top: 14px; font-size: 12.5px; font-weight: 500; color: var(--ink); border-bottom: 1.5px solid var(--accent)"
                    (click)="askLume()">
                    Perguntar ao Lume sobre isso →
                  </button>
                } @else {
                  Digite para buscar artigos ou perguntar ao Lume.
                }
              </div>
            }
            @for (g of groups(); track g.group) {
              <div>
                <div class="cmdk-group-h">{{ g.group }}</div>
                @for (it of g.items; track it.title) {
                  <div class="cmdk-result"
                    [class.selected]="globalIndex(g.group, it.title) === selected()"
                    (mouseenter)="selected.set(globalIndex(g.group, it.title))"
                    (click)="trigger(it)">
                    <span class="ico">
                      <app-icon [name]="it.kind === 'ai' ? 'sparkles' : it.kind === 'action' ? 'command' : 'doc'" [size]="13" />
                    </span>
                    <span style="min-width: 0">
                      <div [innerHTML]="highlight(it.title)"></div>
                      <div class="sub">{{ it.path }}</div>
                    </span>
                    <span class="arr">{{ globalIndex(g.group, it.title) === selected() ? '↵' : '' }}</span>
                  </div>
                }
              </div>
            }
          </div>

          <div class="cmdk-foot">
            <span class="item"><kbd>↑</kbd><kbd>↓</kbd> navegar</span>
            <span class="item"><kbd>↵</kbd> abrir</span>
            <span class="item"><kbd>esc</kbd> fechar</span>
            <span class="item" style="margin-left: auto">
              <app-icon name="sparkles" [size]="11" /> Lume responde com fontes citadas
            </span>
          </div>
        </div>
      </div>
    }
  `,
})
export class CmdkComponent {
  readonly open = input<boolean>(false);
  readonly close = output<void>();
  readonly navigate = output<{ screen: string; id: string }>();
  readonly askRag = output<string>();

  query = '';
  readonly querySig = signal('');
  readonly selected = signal(0);
  readonly loading = signal(false);
  readonly searchResults = signal<SearchResult[]>([]);

  @ViewChild('inputEl') inputEl?: ElementRef<HTMLInputElement>;

  private sanitizer = inject(DomSanitizer);
  private docs = inject(DocsService);
  private destroyRef = inject(DestroyRef);
  private query$ = new Subject<string>();

  readonly groups = computed<ResultGroup[]>(() => {
    const q = this.querySig().trim();
    const groups: ResultGroup[] = [];

    const pageItems: ResultItem[] = this.searchResults().map((r) => ({
      kind: 'page',
      title: r.title || r.slug,
      path: r.excerpt || r.slug,
      slug: r.slug,
      excerpt: r.excerpt,
    }));
    if (pageItems.length > 0) groups.push({ group: 'Páginas', items: pageItems });

    if (q) {
      groups.push({
        group: 'Perguntar ao Lume',
        items: [
          { kind: 'ai', title: q, path: 'Perguntar ao assistente Lume com fontes citadas' },
        ],
      });
    }

    groups.push({
      group: 'Ações',
      items: [
        { kind: 'action', title: 'Alternar tema', path: 'Atalho · ⌘ + .' },
      ],
    });

    return groups;
  });

  readonly flatItems = computed(() => {
    const out: ResultItem[] = [];
    this.groups().forEach((g) => g.items.forEach((it) => out.push(it)));
    return out;
  });

  query$$ = this.query$
    .pipe(
      debounceTime(180),
      switchMap((q) => {
        const trimmed = q.trim();
        if (!trimmed) {
          this.loading.set(false);
          return of<SearchResult[]>([]);
        }
        this.loading.set(true);
        return this.docs.search(trimmed).pipe(catchError(() => of<SearchResult[]>([])));
      }),
      takeUntilDestroyed(this.destroyRef),
    )
    .subscribe((results) => {
      this.searchResults.set(results);
      this.loading.set(false);
      this.selected.set(0);
    });

  constructor() {
    effect(() => {
      if (this.open()) {
        this.query = '';
        this.querySig.set('');
        this.searchResults.set([]);
        this.selected.set(0);
        setTimeout(() => this.inputEl?.nativeElement?.focus(), 30);
      }
    });
  }

  onQueryChange(): void {
    this.querySig.set(this.query);
    this.query$.next(this.query);
    this.selected.set(0);
  }

  @HostListener('window:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if (!this.open()) return;
    if (e.key === 'Escape') { e.preventDefault(); this.dismiss(); }
    else if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.selected.update((s) => Math.min(this.flatItems().length - 1, s + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this.selected.update((s) => Math.max(0, s - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = this.flatItems()[this.selected()];
      if (item) this.trigger(item);
    }
  }

  globalIndex(group: string, title: string): number {
    let idx = 0;
    for (const g of this.groups()) {
      for (const it of g.items) {
        if (g.group === group && it.title === title) return idx;
        idx++;
      }
    }
    return -1;
  }

  dismiss(): void { this.close.emit(); }

  askLume(): void {
    const q = this.query;
    this.dismiss();
    this.askRag.emit(q);
  }

  trigger(it: ResultItem): void {
    this.dismiss();
    if (it.kind === 'ai') this.askRag.emit(it.title);
    else if (it.kind === 'page' && it.slug) this.navigate.emit({ screen: 'article', id: it.slug });
    else if (it.kind === 'action' && it.title === 'Alternar tema') {
      window.dispatchEvent(new CustomEvent('lume:toggle-dark'));
    }
  }

  highlight(text: string): SafeHtml {
    const q = this.querySig().trim();
    if (!q) return this.sanitizer.bypassSecurityTrustHtml(escapeHtml(text));
    const i = text.toLowerCase().indexOf(q.toLowerCase());
    if (i < 0) return this.sanitizer.bypassSecurityTrustHtml(escapeHtml(text));
    const html = `${escapeHtml(text.slice(0, i))}<mark>${escapeHtml(text.slice(i, i + q.length))}</mark>${escapeHtml(text.slice(i + q.length))}`;
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
