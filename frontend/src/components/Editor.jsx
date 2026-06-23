import { useEffect, useRef } from 'react';
import EditorJS from '@editorjs/editorjs';
import Header from '@editorjs/header';
import List from '@editorjs/list';
import Checklist from '@editorjs/checklist';
import Paragraph from '@editorjs/paragraph';
import AITool from './AITool';
import CodeTool from '@editorjs/code';
import Warning from '@editorjs/warning';
import Table from '@editorjs/table';
import Quote from '@editorjs/quote';
import Delimiter from '@editorjs/delimiter';

// Custom block for AI
class AISummaryBlock {
  constructor({ data }) {
    this.data = data;
  }
  static get toolbox() {
    return null;
  }
  render() {
    const wrapper = document.createElement('div');
    wrapper.className = 'bg-[#1e1e1e] border-l-4 border-[#DEFF9A] p-5 my-6 rounded-r-xl text-sm text-gray-300 shadow-lg';
    wrapper.innerHTML = this.data.text || '';
    return wrapper;
  }
  save(blockContent) {
    return { text: blockContent.innerHTML };
  }
}

// Parsing markdown into HTMl
export const formatAIResponse = (text) => {
  if (!text) return '';
  
  let html = text.replace(/^ШІ Підсумок:\s*/i, '');

  const codeBlocks = [];
  
  // 1. Muliline blocks of code
  html = html.replace(/```[a-zA-Z]*\n?([\s\S]*?)```/g, function(match, code) {
    codeBlocks.push(`<div class="bg-[#121212] border border-gray-700 p-3 rounded-md my-4 font-mono text-[11px] text-[#DEFF9A] overflow-x-auto whitespace-pre-wrap">${code.trim()}</div>`);
    return `___BLOCK_${codeBlocks.length - 1}___`;
  });

  // 2. Inline code
  html = html.replace(/`([^`\n]+)`/g, function(match, code) {
    // Очищаємо тексту всередині бульбашки від бекслешів (\) та залишкових бектіків (`)
    const cleanCode = code.replace(/[`\\]/g, '').trim();
    codeBlocks.push(`<code class="bg-[#1a1a1a] border border-gray-800 text-[#DEFF9A] px-1.5 py-0.5 rounded font-mono text-[11px] mx-1">${cleanCode}</code>`);
    return `___BLOCK_${codeBlocks.length - 1}___`;
  });

  // 3. Bold text
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-bold">$1</strong>');

  // 4. Перетворення переносів (щоб зберегти абзаци)
  html = html.replace(/\n/g, '<br>');

  // 5. Списки (Нумеровані та всі види маркованих)
  html = html.replace(/(?:<br>|^)\s*(\d+\.)\s+/g, '<br><span class="text-[#DEFF9A] mr-1.5 font-bold inline-block mt-2 mb-0.5">$1</span> ');
  
  // Універсальні марковані: перехоплення зірки (*), мінуса (-) або плюса (+) і перетворення їх на крапку (•)
  html = html.replace(/(?:<br>|^)\s*[*\-+]\s+/g, '<br><span class="text-[#DEFF9A] mr-1.5 font-bold inline-block mt-2 mb-0.5">•</span> ');

  // 6. Глобальне очищення: знищення будь-якиз залишкових бектіків у звичайному тексті
  html = html.replace(/`/g, '');

  // 7. Повертання чистого блоку коду на їхні місця
  html = html.replace(/___BLOCK_(\d+)___/g, function(match, index) {
    return codeBlocks[index];
  });

  // 8. Нормалізація відступів (максимум 2 <br> підряд)
  html = html.replace(/(<br>\s*){3,}/g, '<br><br>');
  html = html.replace(/^(<br>\s*)+/, '');

  return `
    <div class="font-bold text-[#DEFF9A] mb-3 uppercase tracking-widest text-[11px] border-b border-gray-700 pb-2">
      ШІ Підсумок
    </div>
    <div class="leading-relaxed text-[13px]">
      ${html}
    </div>
  `;
};



// Custom block for code
class CodeToolWithCopy extends CodeTool {
  render() {
    // Отримання стандартного HTML-елемента від оригінального плагіна
    const wrapper = super.render();
    wrapper.style.position = 'relative';

    // Створення кнопки копіювання
    const copyBtn = document.createElement('button');
    copyBtn.innerText = 'Copy';
    copyBtn.className = 'absolute top-3 right-3 bg-gray-800 border border-gray-700 text-gray-400 hover:text-[#DEFF9A] hover:border-[#DEFF9A] text-[10px] uppercase font-bold px-2 py-1 rounded transition-all z-10 cursor-pointer';

    // Обробник кліку для копіювання в буфер обміну
    copyBtn.addEventListener('click', (e) => {
      e.preventDefault(); 
      const textarea = wrapper.querySelector('textarea');
      
      if (textarea && textarea.value) {
        navigator.clipboard.writeText(textarea.value);
        
        // Візуальний зворотний зв'язок після копіювання
        copyBtn.innerText = 'Copied!';
        copyBtn.classList.replace('bg-gray-800', 'bg-[#DEFF9A]/20');
        copyBtn.classList.replace('text-gray-400', 'text-[#DEFF9A]');
        
        // Повернення кнопки до початкового стану через 2 секунди
        setTimeout(() => {
          copyBtn.innerText = 'Copy';
          copyBtn.classList.replace('bg-[#DEFF9A]/20', 'bg-gray-800');
          copyBtn.classList.replace('text-[#DEFF9A]', 'text-gray-400');
        }, 2000);
      }
    });

    wrapper.appendChild(copyBtn);
    return wrapper;
  }
}



export default function Editor({ data, onChange, holder, subjectId }) {
  const ejInstance = useRef(null);

  useEffect(() => {
    if (ejInstance.current) {
      return;
    }

    const editor = new EditorJS({
      holder: holder,
      data: data || {}, 
      placeholder: 'Почніть писати тут, або "/" для пошуку команд',
      tools: {
        // Registration of custom block
        aiSummaryBlock: AISummaryBlock,
        
        aiSummary: {
          class: AITool,
          config: { subjectId: subjectId } 
        },
        paragraph: {
          class: Paragraph,
          inlineToolbar: true, 
        },
        header: {
          class: Header,
          inlineToolbar: ['aiSummary', 'link'] 
        },
        list: List,
        checklist: Checklist,
        code: CodeToolWithCopy,
        warning: Warning,
        table: Table,
        quote: Quote,
        delimiter: Delimiter
      },
      onChange: async () => {
        try {
          const content = await editor.save();
          onChange(content);
        } catch (e) {
          console.error("Помилка збереження даних:", e);
        }
      },
    });

    ejInstance.current = editor;

    

    return () => {
      if (ejInstance.current && ejInstance.current.destroy) {
        ejInstance.current.isReady
          .then(() => {
            if (ejInstance.current) {
              ejInstance.current.destroy();
              ejInstance.current = null;
            }
          })
          .catch(() => console.error("Помилка очищення"));
      }
    };
  }, [data, holder, onChange, subjectId]);

  useEffect(() => {
    const handleInsertSummary = (e) => {
      if (ejInstance.current) {
        // Пропускання сирого тексту через парсер
        const formattedHtml = formatAIResponse(e.detail);
        
        // Вставляння 'aiSummaryBlock', а не 'paragraph'
        ejInstance.current.blocks.insert(
          'aiSummaryBlock',
          { text: formattedHtml },
          {},
          ejInstance.current.blocks.getBlocksCount(), 
          true 
        );
      }
    };

    document.addEventListener('insertAISummary', handleInsertSummary);
    return () => document.removeEventListener('insertAISummary', handleInsertSummary);
  }, []);

  // Забезпечення видимості курсора та автоматичного прокручування сторінки
  useEffect(() => {
    const editorElement = document.getElementById(holder);
    if (!editorElement) return;

    const handleAutoScroll = () => {
      const selection = window.getSelection();
      if (!selection.rangeCount) return;

      const range = selection.getRangeAt(0);
      let rect = range.getBoundingClientRect();

      // Використання координат активного блоку у разі створення повністю порожнього рядка
      if (rect.bottom === 0 && rect.top === 0) {
        const activeEl = document.activeElement;
        if (activeEl && editorElement.contains(activeEl)) {
          rect = activeEl.getBoundingClientRect();
        }
      }

      // Встановлення невидимої безпечної зони від нижнього краю екрана
      const safeZone = 60; 
      const distanceToBottom = window.innerHeight - rect.bottom;

      // Виконання плавного прокручування у разі перетину межі безпечної зони
      if (distanceToBottom < safeZone && rect.bottom > 0) {
        window.scrollBy({
          top: safeZone - distanceToBottom,
          behavior: 'smooth'
        });
      }
    };

    // Відстеження подій вводу та натискання клавіш (зокрема Enter)
    editorElement.addEventListener('keyup', handleAutoScroll);
    editorElement.addEventListener('input', handleAutoScroll);

    return () => {
      editorElement.removeEventListener('keyup', handleAutoScroll);
      editorElement.removeEventListener('input', handleAutoScroll);
    };
  }, [holder]);


  return <div id={holder} className="prose prose-invert max-w-none min-h-[400px]"></div>;
}