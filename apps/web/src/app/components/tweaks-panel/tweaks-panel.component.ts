import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TweaksService, Tweaks } from '../../services/tweaks.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-tweaks-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (svc.panelOpen()) {
      <div class="tweaks-panel">
        <header>
          <strong>Tweaks</strong>
          <button class="close" (click)="svc.dismissPanel()" aria-label="fechar">
            <app-icon name="x" [size]="14" />
          </button>
        </header>

        <section>
          <label class="row">
            <span>Tema escuro</span>
            <input type="checkbox" [checked]="t().dark" (change)="set('dark', $any($event.target).checked)" />
          </label>
        </section>

        <section>
          <h4>Acento</h4>
          <div class="seg">
            @for (a of accents; track a) {
              <button [class.on]="t().accent === a" (click)="set('accent', a)">{{ a }}</button>
            }
          </div>
        </section>

        <section>
          <h4>Tipografia</h4>
          <div class="seg col">
            @for (f of fonts; track f) {
              <button [class.on]="t().fontPairing === f" (click)="set('fontPairing', f)">{{ f }}</button>
            }
          </div>
        </section>

        <section>
          <h4>Layout do RAG</h4>
          <div class="seg col">
            @for (l of layouts; track l) {
              <button [class.on]="t().ragLayout === l" (click)="set('ragLayout', l)">{{ l }}</button>
            }
          </div>
        </section>
      </div>
    }
  `,
  styles: [`
    .tweaks-panel {
      position: fixed; right: 18px; bottom: 18px; width: 240px;
      background: var(--surface-1, #fff);
      border: 1px solid var(--line, #e6e3dc);
      border-radius: 14px; padding: 14px 14px 10px;
      box-shadow: 0 18px 40px -22px rgba(20, 30, 22, 0.4);
      z-index: 9000; font-family: 'DM Sans', system-ui, sans-serif;
    }
    header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
    .close { background: none; border: 0; color: var(--muted, #888); cursor: pointer; padding: 4px; }
    h4 { font-size: 11px; text-transform: uppercase; letter-spacing: .08em; color: var(--muted, #888); margin: 12px 0 6px; font-weight: 600; }
    section { font-size: 13px; }
    .row { display: flex; justify-content: space-between; align-items: center; padding: 4px 0; }
    .seg { display: flex; gap: 4px; flex-wrap: wrap; }
    .seg.col { flex-direction: column; }
    .seg button {
      padding: 6px 10px; font-size: 12px; border-radius: 8px;
      border: 1px solid var(--line, #e6e3dc); background: transparent;
      color: var(--ink, #222); cursor: pointer; text-align: left; flex: 1;
    }
    .seg button.on { background: var(--accent, #2d5a3d); color: #fff; border-color: transparent; }
  `],
})
export class TweaksPanelComponent {
  readonly svc = inject(TweaksService);
  readonly t = this.svc.tweaks;

  readonly accents: Tweaks['accent'][] = ['neo', 'jade', 'mint', 'aqua'];
  readonly fonts: Tweaks['fontPairing'][] = ['fraunces', 'instrument', 'newsreader', 'mono'];
  readonly layouts: Tweaks['ragLayout'][] = ['sidebar', 'modal', 'inline'];

  set<K extends keyof Tweaks>(key: K, value: Tweaks[K]): void {
    this.svc.set(key, value);
  }
}
