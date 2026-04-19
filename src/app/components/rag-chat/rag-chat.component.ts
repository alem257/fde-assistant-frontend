import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import DOMPurify from 'dompurify';
import MarkdownIt from 'markdown-it';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

type ChatRole = 'user' | 'assistant';

interface ChatMessage {
  role: ChatRole;
  text: string;
}

interface ChatResponseBody {
  answer: string;
}

@Component({
  selector: 'app-rag-chat',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './rag-chat.component.html',
  styleUrl: './rag-chat.component.scss',
})
export class RagChatComponent {
  private readonly http = inject(HttpClient);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly markdownIt = new MarkdownIt({
    html: false,
    linkify: true,
    breaks: true,
  });

  question = '';
  readonly messages: ChatMessage[] = [];
  loading = false;
  error: string | null = null;

  async send(): Promise<void> {
    const q = this.question.trim();
    if (!q || this.loading) {
      return;
    }
    this.error = null;
    this.messages.push({ role: 'user', text: q });
    this.question = '';
    this.loading = true;
    try {
      const url = `${environment.apiBaseUrl.replace(/\/$/, '')}/chat`;
      const body = await firstValueFrom(
        this.http.post<ChatResponseBody>(url, { question: q }),
      );
      this.messages.push({ role: 'assistant', text: body.answer || '(sin respuesta)' });
    } catch (e) {
      this.messages.pop();
      this.question = q;
      this.error = this.formatError(e);
    } finally {
      this.loading = false;
    }
  }

  private formatError(e: unknown): string {
    if (e instanceof HttpErrorResponse) {
      const d = e.error;
      if (d && typeof d === 'object' && 'detail' in d) {
        const det = (d as { detail?: unknown }).detail;
        if (typeof det === 'string') {
          return det;
        }
        if (Array.isArray(det)) {
          return det.map((x) => JSON.stringify(x)).join('; ');
        }
      }
      return e.message || `HTTP ${e.status}`;
    }
    if (e instanceof Error) {
      return e.message;
    }
    return 'Error al contactar el asistente.';
  }

  /** Markdown → HTML seguro para respuestas del asistente. */
  assistantHtml(text: string): SafeHtml {
    const raw = this.markdownIt.render(text || '');
    const clean = DOMPurify.sanitize(raw, {
      USE_PROFILES: { html: true },
    });
    return this.sanitizer.bypassSecurityTrustHtml(clean);
  }
}
