import { Component, ChangeDetectionStrategy, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../icon/icon.component';
import { NavSection } from '../../data';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="sidebar">
      @for (sec of nav(); track sec.section; let si = $index) {
        <div class="sb-section rise rise-{{ si + 1 > 8 ? 8 : si + 1 }}">
          <div class="sb-section-h">{{ sec.section }}</div>
          @for (item of sec.items; track item.id) {
            @if (item.children) {
              <div class="sb-group" [attr.data-open]="isGroupOpen(item) ? '1' : '0'">
                <div class="sb-group-h" (click)="toggleGroup(item.id)">
                  <app-icon name="chevron" [size]="12" class="chev" />
                  <app-icon [name]="item.icon || 'leaf'" [size]="14" class="leaf" />
                  <span>{{ item.label }}</span>
                </div>
                <div class="sb-group-children">
                  @for (child of item.children; track child.id) {
                    <div class="sb-item"
                      [class.active]="child.id === activePage()"
                      (click)="navigate.emit({ screen: 'article', id: child.id })">
                      <span>{{ child.label }}</span>
                    </div>
                  }
                </div>
              </div>
            } @else {
              <div class="sb-item"
                [class.active]="activePage() === item.id"
                (click)="navigate.emit({ screen: 'article', id: item.id })">
                <app-icon [name]="item.icon || 'leaf'" [size]="14" class="ico" />
                <span>{{ item.label }}</span>
                @if (item.badge) {
                  <span class="badge new">{{ item.badge }}</span>
                }
              </div>
            }
          }
        </div>
      }

      <div class="sb-footer-card rise rise-8">
        <svg class="leaf-bg" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
          <path d="M20 90c0-40 25-60 70-65 0 40-25 60-70 65Z" opacity=".3"/>
          <path d="M20 90c20-30 45-50 70-60" stroke="currentColor" stroke-width="2" fill="none" opacity=".5"/>
        </svg>
        <h4>Sugerir uma melhoria</h4>
        <p>Encontrou algo desatualizado? A equipe de produto revisa toda quinta.</p>
        <span class="pill"><app-icon name="arrow-up-right" [size]="11" /> abrir form</span>
      </div>
    </aside>
  `,
})
export class SidebarComponent {
  readonly nav = input<NavSection[]>([]);
  readonly activePage = input<string | null>(null);
  readonly navigate = output<{ screen: string; id: string }>();

  readonly openGroups = signal<Record<string, boolean>>({});

  toggleGroup(id: string): void {
    this.openGroups.update((g) => ({ ...g, [id]: !g[id] }));
  }

  isGroupOpen(item: { id: string; children?: { id: string }[] }): boolean {
    const explicit = this.openGroups()[item.id];
    if (explicit !== undefined) return explicit;
    const active = this.activePage();
    return !!(active && item.children?.some((c) => c.id === active));
  }
}
