import { Component, ChangeDetectionStrategy, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../icon/icon.component';
import { SUGGESTIONS, FEATURED, MODULES_FEATURED } from '../../data';

interface FeaturedSlug { id: string; label: string; icon: string; }

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="landing">
      <div class="landing-hero">
        <div class="eyebrow rise rise-1">
          <span class="dot"></span>
          Documentação interna · Lume v6.4
        </div>
        <h1 class="rise rise-2">
          Como o Lume <em>floresce</em><br/>na sua consultoria.
        </h1>
        <p class="landing-lede rise rise-3">
          Manual de uso para todos os módulos: diagnóstico empresarial, playbooks, painel de indicadores, integrações e operações. Mantido pelo time de Produto + revisado por consultores seniores.
        </p>

        <div class="search-hero rise rise-4" (click)="openSearch.emit()">
          <svg class="magnify" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>
          </svg>
          <span class="ph">Buscar artigos, perguntar ao <strong>Lume</strong>, ir para um endpoint…</span>
          <kbd class="kbd">⌘ K</kbd>
        </div>

        <div class="suggestions rise rise-5">
          @for (s of suggestions; track s) {
            <button class="suggestion" (click)="openSearch.emit()">
              {{ s }}
              <span class="arrow">↗</span>
            </button>
          }
        </div>
      </div>

      <div class="rise rise-6">
        <div class="section-h">
          <h2>Módulos do sistema</h2>
          <span class="meta">5 grandes áreas · 110 artigos</span>
        </div>
        <div class="module-grid">
          @for (m of moduleCards(); track m.id) {
            <div class="module-card" (click)="navigate.emit({ screen: 'article', id: m.id })">
              <div class="ico-box"><app-icon [name]="m.icon" [size]="18" /></div>
              <h3>{{ m.title }}</h3>
              <p>{{ m.desc }}</p>
              <div class="meta-row">
                @for (x of m.meta; track x) {
                  <span>{{ x }}</span>
                }
              </div>
              <span class="arrow-go"><app-icon name="arrow" [size]="13" /></span>
            </div>
          }
        </div>
      </div>

      <div class="featured-strip rise rise-7">
        <div class="section-h" style="margin-top: 0">
          <h2>Atualizações recentes</h2>
          <span class="meta">últimos 30 dias</span>
        </div>
        <ul class="featured-list">
          @for (f of featured; track f.num; let i = $index) {
            <li class="featured-item" (click)="onFeaturedClick(i)">
              <span class="feat-num">{{ f.num }}</span>
              <span class="feat-title">{{ f.title }}</span>
              <span class="feat-tag">{{ f.tag }}</span>
              <span class="feat-arrow"><app-icon name="arrow" [size]="14" /></span>
            </li>
          }
        </ul>
      </div>
    </div>
  `,
})
export class LandingComponent {
  readonly featuredSlugs = input<FeaturedSlug[]>([]);
  readonly openSearch = output<void>();
  readonly navigate = output<{ screen: string; id: string }>();

  readonly suggestions = SUGGESTIONS;
  readonly featured = FEATURED;

  readonly moduleCards = computed(() => {
    const slugs = this.featuredSlugs();
    if (slugs.length === 0) return MODULES_FEATURED;
    return slugs.slice(0, 4).map((s, i) => {
      const fallback = MODULES_FEATURED[i % MODULES_FEATURED.length];
      return {
        id: s.id,
        title: s.label,
        desc: fallback.desc,
        icon: s.icon,
        meta: fallback.meta,
      };
    });
  });

  onFeaturedClick(index: number): void {
    const slugs = this.featuredSlugs();
    const target = slugs[index % Math.max(slugs.length, 1)];
    if (target) this.navigate.emit({ screen: 'article', id: target.id });
  }
}
