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
  inject,
  AfterViewInit,
  AfterViewChecked,
  OnDestroy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { MarkdownModule } from 'ngx-markdown';
import { IconComponent } from '../icon/icon.component';
import { DocsService } from '../../services/docs.service';
import { MarkdownDocument } from '../../models/doc.model';

interface TocEntry {
  id: string;
  label: string;
  level: number;
}

@Component({
  selector: 'app-article',
  standalone: true,
  imports: [CommonModule, IconComponent, MarkdownModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="article-shell">
      <div class="article-content" #content>
        @if (loading()) {
          <p class="lede rise rise-1" style="opacity: 0.6">Carregando…</p>
        } @else if (error()) {
          <div class="callout">
            <app-icon name="info" [size]="18" class="ico" />
            <div>
              <strong>Não foi possível carregar este documento</strong>
              <p>{{ error() }}</p>
            </div>
          </div>
        } @else {
          @if (doc(); as d) {
            @if (breadcrumb().length > 0) {
              <div class="breadcrumb rise rise-1">
                @for (b of breadcrumb(); track $index; let last = $last) {
                  <span [class.current]="last">{{ b }}</span>
                  @if (!last) { <span class="sep">/</span> }
                }
              </div>
            }

            <h1 class="rise rise-2">{{ d.title }}</h1>
            @if (d.description) {
              <p class="lede rise rise-3">{{ d.description }}</p>
            }

            <div class="markdown-body rise rise-4">
              <markdown [data]="d.content"></markdown>
            </div>
          }
        }
      </div>

      <aside class="toc">
        <div class="toc-h">Nesta página</div>
        <ul>
          @for (t of tocItems(); track t.id) {
            <li [class.h3]="t.level === 3"
              [class.active]="activeToc() === t.id"
              (click)="goTo(t.id)">{{ t.label }}</li>
          }
          @if (tocItems().length === 0) {
            <li style="opacity: 0.4; cursor: default">—</li>
          }
        </ul>
        <div class="toc-foot">
          <a><app-icon name="thumbs" [size]="11" /> isto foi útil?</a>
          <a (click)="askRag.emit()" style="cursor: pointer"><app-icon name="sparkles" [size]="11" /> perguntar ao Lume</a>
        </div>
      </aside>
    </div>
  `,
})
export class ArticleComponent implements AfterViewInit, AfterViewChecked, OnDestroy {
  readonly slug = input.required<string>();
  readonly askRag = output<void>();

  private docsService = inject(DocsService);
  private host: ElementRef<HTMLElement> = inject(ElementRef);

  readonly doc = signal<MarkdownDocument | null>(null);
  readonly loading = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  readonly tocItems = signal<TocEntry[]>([]);
  readonly activeToc = signal<string>('');

  @ViewChild('content') contentEl?: ElementRef<HTMLDivElement>;

  private scrollHandler?: () => void;
  private mainEl: HTMLElement | null = null;
  private lastRenderedSlug: string | null = null;

  readonly breadcrumb = computed<string[]>(() => {
    const d = this.doc();
    if (!d?.slug) return [];
    return d.slug.split('/').map(formatSegment);
  });

  constructor() {
    effect(() => {
      const slug = this.slug();
      if (!slug) return;
      this.loadDoc(slug);
    });
  }

  ngAfterViewInit(): void {
    this.mainEl = document.querySelector<HTMLElement>('.main');
    if (!this.mainEl) return;
    this.scrollHandler = () => this.updateActiveToc();
    this.mainEl.addEventListener('scroll', this.scrollHandler, { passive: true });
  }

  ngAfterViewChecked(): void {
    const d = this.doc();
    if (d && d.slug !== this.lastRenderedSlug) {
      this.lastRenderedSlug = d.slug;
      queueMicrotask(() => {
        this.buildToc();
        this.updateActiveToc();
      });
    }
  }

  ngOnDestroy(): void {
    if (this.mainEl && this.scrollHandler) {
      this.mainEl.removeEventListener('scroll', this.scrollHandler);
    }
  }

  goTo(id: string): void {
    const el = this.host.nativeElement.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
    if (this.mainEl && el) {
      this.mainEl.scrollTo({ top: el.offsetTop - 80, behavior: 'smooth' });
    }
  }

  private loadDoc(slug: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.docsService.getDoc(slug).subscribe({
      next: (doc) => {
        this.doc.set(doc);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.message ?? `Documento "${slug}" não encontrado.`);
        this.doc.set(null);
        this.loading.set(false);
      },
    });
  }

  private buildToc(): void {
    const root = this.contentEl?.nativeElement;
    if (!root) {
      this.tocItems.set([]);
      return;
    }
    const headings = Array.from(root.querySelectorAll<HTMLHeadingElement>('h2, h3'));
    const entries: TocEntry[] = [];
    for (const h of headings) {
      let id = h.id;
      if (!id) {
        id = slugify(h.textContent ?? '');
        h.id = id;
      }
      entries.push({
        id,
        label: h.textContent?.trim() ?? '',
        level: h.tagName === 'H3' ? 3 : 2,
      });
    }
    this.tocItems.set(entries);
  }

  private updateActiveToc(): void {
    const items = this.tocItems();
    if (items.length === 0 || !this.mainEl) return;
    const top = this.mainEl.scrollTop + 120;
    let current = items[0].id;
    for (const t of items) {
      const el = this.host.nativeElement.querySelector<HTMLElement>(`#${CSS.escape(t.id)}`);
      if (el && el.offsetTop <= top) current = t.id;
    }
    if (current !== this.activeToc()) this.activeToc.set(current);
  }
}

function formatSegment(seg: string): string {
  return seg
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
