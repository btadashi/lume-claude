import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  HostListener,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { catchError, of } from 'rxjs';
import { IconComponent } from '../components/icon/icon.component';
import { SidebarComponent } from '../components/sidebar/sidebar.component';
import { LandingComponent } from '../components/landing/landing.component';
import { ArticleComponent } from '../components/article/article.component';
import { RagPaneComponent } from '../components/rag-pane/rag-pane.component';
import { RagFullComponent } from '../components/rag-full/rag-full.component';
import { CmdkComponent } from '../components/cmdk/cmdk.component';
import { TweaksPanelComponent } from '../components/tweaks-panel/tweaks-panel.component';
import { TweaksService } from '../services/tweaks.service';
import { DocsService } from '../services/docs.service';
import { adaptNavigation } from '../services/nav.adapter';
import { NavSection } from '../data';

type Screen = 'home' | 'article' | 'ragfull';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    CommonModule,
    IconComponent,
    SidebarComponent,
    LandingComponent,
    ArticleComponent,
    RagPaneComponent,
    RagFullComponent,
    CmdkComponent,
    TweaksPanelComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="app"
      [attr.data-rag]="tweaks.tweaks().ragLayout"
      [attr.data-fullrag]="page() === 'ragfull' ? '1' : '0'">

      <header class="topbar">
        <div class="brand" (click)="goHome()" style="cursor: pointer">
          <div class="brand-mark">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.95">
              <path d="M6 4c0 5 2 8 6 9 4-1 6-4 6-9-3 0-6 1-6 4 0-3-3-4-6-4Z"/>
            </svg>
          </div>
          <span class="brand-name">lume<sup>docs</sup></span>
        </div>

        <div class="topbar-search">
          <button (click)="cmdkOpen.set(true)">
            <app-icon name="search" [size]="15" />
            <span>Buscar artigos, perguntar ao Lume…</span>
            <span class="kbd">⌘ K</span>
          </button>
        </div>

        <div class="topbar-actions">
          <button class="tb-btn" (click)="openRagFull('')">
            <app-icon name="sparkles" [size]="14" />
            Perguntar
          </button>
          <button class="tb-btn icon" (click)="toggleDark()" title="Alternar tema">
            <app-icon [name]="tweaks.tweaks().dark ? 'sun' : 'moon'" [size]="15" />
          </button>
          <button class="tb-btn icon" title="Configurações">
            <app-icon name="settings" [size]="15" />
          </button>
          <div class="avatar">MR</div>
        </div>
      </header>

      <app-sidebar
        [nav]="navSections()"
        [activePage]="activeSlug()"
        (navigate)="onNavigate($event)" />

      <main class="main">
        @switch (page()) {
          @case ('home') {
            <app-landing
              [featuredSlugs]="topLevelSlugs()"
              (openSearch)="cmdkOpen.set(true)"
              (navigate)="onNavigate($event)" />
          }
          @case ('article') {
            @if (activeSlug(); as slug) {
              <app-article [slug]="slug" (askRag)="openRagFull('')" />
            }
          }
          @case ('ragfull') {
            <app-rag-full [initialQuestion]="ragSeed()" (close)="goHome()" />
          }
        }
      </main>

      @if (tweaks.tweaks().ragLayout === 'sidebar' && page() !== 'ragfull') {
        <app-rag-pane (expand)="openRagFull('')" (openSource)="onOpenSource($event)" />
      }

      <app-cmdk
        [open]="cmdkOpen()"
        (close)="cmdkOpen.set(false)"
        (navigate)="onNavigate($event)"
        (askRag)="openRagFull($event)" />

      <app-tweaks-panel />
    </div>
  `,
})
export class ShellComponent {
  readonly tweaks = inject(TweaksService);
  private docs = inject(DocsService);
  private destroyRef = inject(DestroyRef);

  readonly page = signal<Screen>('home');
  readonly activeSlug = signal<string | null>(null);
  readonly cmdkOpen = signal(false);
  readonly ragSeed = signal('');
  readonly navSections = signal<NavSection[]>([]);

  readonly topLevelSlugs = computed(() =>
    this.navSections()
      .flatMap((s) => s.items)
      .slice(0, 8)
      .map((it) => ({ id: it.id, label: it.label, icon: it.icon ?? 'leaf' })),
  );

  constructor() {
    this.docs
      .getNavigation()
      .pipe(
        catchError(() => of([])),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((nodes) => {
        this.navSections.set(adaptNavigation(nodes));
      });

    window.addEventListener('lume:toggle-dark', () => this.toggleDark());
  }

  onNavigate(evt: { screen: string; id: string }): void {
    if (evt.screen === 'home') {
      this.goHome();
      return;
    }
    if (evt.screen === 'ragfull') {
      this.openRagFull('');
      return;
    }
    this.page.set('article');
    this.activeSlug.set(evt.id);
    this.scrollMainTop();
  }

  goHome(): void {
    this.page.set('home');
    this.activeSlug.set(null);
    this.scrollMainTop();
  }

  openRagFull(seed: string): void {
    this.ragSeed.set(seed);
    this.page.set('ragfull');
    this.scrollMainTop();
  }

  onOpenSource(slug: string): void {
    this.onNavigate({ screen: 'article', id: slug });
  }

  toggleDark(): void {
    this.tweaks.set('dark', !this.tweaks.tweaks().dark);
  }

  @HostListener('window:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      this.cmdkOpen.update((o) => !o);
    }
  }

  private scrollMainTop(): void {
    setTimeout(() => {
      const m = document.querySelector('.main');
      if (m) m.scrollTop = 0;
    }, 10);
  }
}
