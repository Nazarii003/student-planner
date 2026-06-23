import { apiFetch } from '../api';
import { formatAIResponse } from './Editor';

export default class AITool {
  static get isInline() { return true; }

  constructor({ api, config }) {
    this.api = api;
    this.subjectId = config.subjectId;
    this.button = null;
  }

  render() {
    this.button = document.createElement('button');
    this.button.type = 'button';
    this.button.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-sparkles-icon lucide-sparkles"><path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/></svg>
      ШІ Підсумок
    `;
    this.button.classList.add(this.api.styles.inlineToolButton);
    this.button.style.width = 'auto';
    this.button.style.display = 'flex';
    this.button.style.alignItems = 'center';
    this.button.style.justifyContent = 'center';
    this.button.style.gap = '4px';
    this.button.style.padding = '0 8px';
    this.button.style.color = '#00000';
    this.button.style.fontWeight = 'bold';
    return this.button;
  }

    async surround(range) {
    if (!range) return;
    
    const selectedText = range.toString();
    if (!selectedText.trim()) return;

    const originalHTML = this.button.innerHTML;
    this.button.innerHTML = 'Думаю...';
    this.button.disabled = true;

    try {
      const res = await apiFetch(`/subjects/${this.subjectId}/summarize`, {
        method: 'POST',
        body: JSON.stringify({ text: selectedText })
      });

      if (res.ok) {
        const data = await res.json();
        const currentBlockIndex = this.api.blocks.getCurrentBlockIndex();

        // Formatting the response into HTML
        const formattedHtml = formatAIResponse(data.summary);

        // Inserting custom block
        this.api.blocks.insert(
          'aiSummaryBlock',
          { text: formattedHtml }, 
          {},                   
          currentBlockIndex + 1, 
          true                  
        );

        this.api.inlineToolbar.close();
      } else {
        alert("Не вдалося отримати відповідь від ШІ.");
      }
    } catch (e) {
      console.error(e);
    } finally {
      this.button.innerHTML = originalHTML;
      this.button.disabled = false;
    }
  }

  checkState() { return false; }
}