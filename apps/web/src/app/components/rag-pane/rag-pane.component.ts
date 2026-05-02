import {
  Component,
  ChangeDetectionStrategy,
  signal,
  output,
  ElementRef,
  ViewChild,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MarkdownModule } from 'ngx-markdown';
import { IconComponent } from '../icon/icon.component';
import { RAG_EMPTY_PROMPTS } from '../../data';
import { ChatService } from '../../services/chat.service';

interface UserMsg { role: 'user'; text: string; }
interface AiMsg {
  role: 'assistant';
  pending: boolean;
  error?: string;
  answer: string;
  sources: string[];
}
type Msg = UserMsg | AiMsg;

@Component({
  selector: 'app-rag-pane',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent, MarkdownModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="rag-pane rise rise-2">
      <div class="rag-head">
        <div class="row">
          <div class="rag-icon"><app-icon name="sparkles" [size]="15" /></div>
          <div>
            <div class="rag-title">Lume Assistant</div>
            <div class="rag-sub">RAG · indexado em memória</div>
          </div>
          <button class="rag-expand" title="Abrir tela cheia" (click)="expand.emit()">
            <app-icon name="expand" [size]="14" />
          </button>
        </div>
      </div>

      <div class="rag-body" #body>
        @if (messages().length === 0) {
          <div class="rag-empty">
            <h4>Pergunte sobre qualquer parte do Lume.</h4>
            <p>Eu busco em documentos internos e respondo com fontes citadas.</p>
            <div class="rag-prompt-list">
              @for (p of prompts; track p.title) {
                <button class="rag-prompt" (click)="ask(p.title + '?')">
                  <span class="ico"><app-icon [name]="p.icon" [size]="14" /></span>
                  <span style="flex: 1; min-width: 0">
                    <strong>{{ p.title }}</strong>
                    <span class="dim">{{ p.desc }}</span>
                  </span>
                  <app-icon name="arrow" [size]="12" style="color: var(--muted)" />
                </button>
              }
            </div>
          </div>
        } @else {
          @for (m of messages(); track $index; let last = $last) {
            @if (m.role === 'user') {
              <div class="rag-msg user">{{ m.text }}</div>
            } @else {
              <div class="rag-msg assistant">
                <div class="av-row">
                  <span class="av"><app-icon name="sparkles" [size]="10" /></span>
                  <span>{{ m.pending ? 'pensando…' : 'respondendo a partir das fontes' }}</span>
                </div>
                @if (m.error) {
                  <div class="body" style="color: var(--danger, #c44)">{{ m.error }}</div>
                } @else if (m.pending) {
                  <div class="body">
                    <p class="streaming">…</p>
                  </div>
                } @else {
                  <div class="body">
                    <markdown [data]="m.answer"></markdown>
                  </div>
                  @if (m.sources.length > 0) {
                    <div class="citations">
                      @for (s of m.sources; track s; let i = $index) {
                        <button class="cite-card" (click)="openSource.emit(s)">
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
            }
          }
        }
      </div>

      <form class="rag-composer" (ngSubmit)="submit()">
        <div class="rag-input-wrap">
          <textarea placeholder="Pergunte ao Lume…"
            [(ngModel)]="input" name="q" rows="1"
            (keydown)="onKey($event)"></textarea>
          <button type="submit" class="send-btn" [disabled]="!input.trim() || pending()">
            <app-icon name="send" [size]="14" />
          </button>
        </div>
        <div class="rag-foot">
          <span class="left"><app-icon name="info" [size]="11" /> respostas com citação</span>
          <span class="right"><kbd>↵</kbd> enviar · <kbd>⇧↵</kbd> nova linha</span>
        </div>
      </form>
    </aside>
  `,
})
export class RagPaneComponent {
  readonly expand = output<void>();
  readonly openSource = output<string>();

  readonly messages = signal<Msg[]>([]);
  readonly pending = signal(false);
  input = '';

  readonly prompts = RAG_EMPTY_PROMPTS;
  private chat = inject(ChatService);

  @ViewChild('body') bodyRef?: ElementRef<HTMLDivElement>;

  ask(question: string): void {
    if (this.pending()) return;
    const userMsg: UserMsg = { role: 'user', text: question };
    const aiMsg: AiMsg = { role: 'assistant', pending: true, answer: '', sources: [] };
    this.messages.update((m) => [...m, userMsg, aiMsg]);
    this.pending.set(true);
    this.input = '';
    this.scrollBottom();

    this.chat.chat({ question }).subscribe({
      next: (res) => {
        this.messages.update((arr) => {
          const copy = [...arr];
          copy[copy.length - 1] = {
            role: 'assistant',
            pending: false,
            answer: res.answer ?? '',
            sources: res.sources ?? [],
          };
          return copy;
        });
        this.pending.set(false);
        this.scrollBottom();
      },
      error: (err) => {
        this.messages.update((arr) => {
          const copy = [...arr];
          copy[copy.length - 1] = {
            role: 'assistant',
            pending: false,
            answer: '',
            sources: [],
            error: err?.error?.message ?? 'Não foi possível obter resposta do assistente.',
          };
          return copy;
        });
        this.pending.set(false);
        this.scrollBottom();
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

  private scrollBottom(): void {
    setTimeout(() => {
      const el = this.bodyRef?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    }, 0);
  }
}
