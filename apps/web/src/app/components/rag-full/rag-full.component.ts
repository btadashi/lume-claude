import {
  Component,
  ChangeDetectionStrategy,
  input,
  output,
  signal,
  effect,
  inject,
  ViewChild,
  ElementRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MarkdownModule } from 'ngx-markdown';
import { IconComponent } from '../icon/icon.component';
import { RAGFULL_EXAMPLES } from '../../data';
import { ChatService } from '../../services/chat.service';

interface ConversationItem {
  question: string;
  answer: string;
  sources: string[];
  pending: boolean;
  error?: string;
}

@Component({
  selector: 'app-rag-full',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent, MarkdownModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ragfull-wrap">
      <div class="ragfull-h rise rise-1">
        <div class="rag-icon" style="width: 44px; height: 44px; border-radius: 12px">
          <app-icon name="sparkles" [size]="20" />
        </div>
        <h1>Pergunte <em>qualquer coisa</em>.</h1>
      </div>
      <p class="ragfull-lede rise rise-2">
        O assistente Lume tem acesso aos documentos internos. Cada resposta inclui as fontes para você auditar.
      </p>

      <form class="rag-input-wrap rise rise-3"
        style="max-width: 720px; margin-bottom: 38px"
        (ngSubmit)="submit()">
        <textarea #ta placeholder="Pergunte ao Lume…"
          [(ngModel)]="input" name="q" rows="2"
          style="min-height: 44px"
          (keydown)="onKey($event)"></textarea>
        <button type="submit" class="send-btn"
          style="width: 38px; height: 38px"
          [disabled]="!input.trim() || pending()">
          <app-icon name="send" [size]="16" />
        </button>
      </form>

      @if (conversation().length > 0) {
        <div class="rise rise-4" style="max-width: 820px; margin-bottom: 40px; display: flex; flex-direction: column; gap: 24px">
          @for (item of conversation(); track $index) {
            <div>
              <div class="rag-msg user" style="margin-bottom: 12px">{{ item.question }}</div>
              <div class="rag-msg assistant">
                <div class="av-row">
                  <span class="av"><app-icon name="sparkles" [size]="10" /></span>
                  <span>{{ item.pending ? 'pensando…' : 'respondendo a partir das fontes' }}</span>
                </div>
                @if (item.error) {
                  <div class="body" style="color: var(--danger, #c44)">{{ item.error }}</div>
                } @else if (item.pending) {
                  <div class="body"><p class="streaming">…</p></div>
                } @else {
                  <div class="body"><markdown [data]="item.answer"></markdown></div>
                  @if (item.sources.length > 0) {
                    <div class="citations">
                      @for (s of item.sources; track s; let i = $index) {
                        <button class="cite-card">
                          <span class="cite-num">{{ i + 1 }}</span>
                          <span class="cite-body">
                            <span class="cite-title">{{ s }}</span>
                            <span class="cite-path">fonte citada</span>
                          </span>
                          <app-icon name="arrow-up-right" [size]="12" class="cite-arr" />
                        </button>
                      }
                    </div>
                  }
                }
              </div>
            </div>
          }
        </div>
      }

      <div class="section-h rise rise-4" style="margin-top: 4px">
        <h2 style="font-size: 22px">Comece com um exemplo</h2>
        <span class="meta">curado pelo time</span>
      </div>

      <div class="example-grid rise rise-5">
        @for (ex of examples; track ex.q) {
          <button class="example-card" (click)="ask(ex.q)">
            <div class="lbl"><span class="dot"></span>{{ ex.lbl }}</div>
            <div class="q">{{ ex.q }}</div>
          </button>
        }
      </div>
    </div>
  `,
})
export class RagFullComponent {
  readonly initialQuestion = input<string>('');
  readonly close = output<void>();

  readonly examples = RAGFULL_EXAMPLES;
  readonly conversation = signal<ConversationItem[]>([]);
  readonly pending = signal(false);
  input = '';

  private chat = inject(ChatService);

  @ViewChild('ta') ta?: ElementRef<HTMLTextAreaElement>;

  constructor() {
    effect(() => {
      const seed = this.initialQuestion();
      if (seed && seed.trim()) {
        this.input = seed;
        queueMicrotask(() => this.ta?.nativeElement?.focus());
      }
    });
  }

  ask(question: string): void {
    if (!question.trim() || this.pending()) return;
    const item: ConversationItem = {
      question,
      answer: '',
      sources: [],
      pending: true,
    };
    this.conversation.update((c) => [...c, item]);
    this.pending.set(true);
    this.input = '';

    this.chat.chat({ question }).subscribe({
      next: (res) => {
        this.conversation.update((arr) => {
          const copy = [...arr];
          copy[copy.length - 1] = {
            ...copy[copy.length - 1],
            pending: false,
            answer: res.answer ?? '',
            sources: res.sources ?? [],
          };
          return copy;
        });
        this.pending.set(false);
      },
      error: (err) => {
        this.conversation.update((arr) => {
          const copy = [...arr];
          copy[copy.length - 1] = {
            ...copy[copy.length - 1],
            pending: false,
            error: err?.error?.message ?? 'Não foi possível obter resposta do assistente.',
          };
          return copy;
        });
        this.pending.set(false);
      },
    });
  }

  submit(): void {
    if (!this.input.trim() || this.pending()) return;
    this.ask(this.input.trim());
  }

  onKey(e: KeyboardEvent): void {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      this.submit();
    }
  }
}
