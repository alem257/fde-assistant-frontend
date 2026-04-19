import { Component } from '@angular/core';
import { RagChatComponent } from './components/rag-chat/rag-chat.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RagChatComponent],
  template: '<app-rag-chat />',
})
export class AppComponent {}
