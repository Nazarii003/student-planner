import { useState, useEffect } from 'react';

export default function NoteToC({ editorHolderId }) {
  const [headings, setHeadings] = useState([]);
  const [activeId, setActiveId] = useState('');
  const [isHovered, setIsHovered] = useState(false);

  // Використання MutationObserver для автоматичного відстеження змін у структурі редактора
  useEffect(() => {
    const container = document.getElementById(editorHolderId);
    if (!container) return;

    const parseHeadings = () => {
      const elements = Array.from(container.querySelectorAll('h1, h2, h3, h4, h5, h6'));
      const parsedHeadings = elements.map((el, index) => {
        if (!el.id) {
          el.id = `toc-heading-${index}`;
        }
        return {
          id: el.id,
          text: el.innerText,
          level: parseInt(el.tagName.replace('H', ''), 10),
          element: el
        };
      });
      setHeadings(parsedHeadings);
    };

    const timeoutId = setTimeout(parseHeadings, 800);

    const observer = new MutationObserver(parseHeadings);
    observer.observe(container, { childList: true, subtree: true, characterData: true });

    return () => {
      clearTimeout(timeoutId);
      observer.disconnect();
    };
  }, [editorHolderId]);

  // Налаштування IntersectionObserver для визначення активного заголовка під час скролінгу
  useEffect(() => {
    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      { rootMargin: '-100px 0px -60% 0px', threshold: 0 }
    );

    headings.forEach((h) => observer.observe(h.element));

    return () => observer.disconnect();
  }, [headings]);

  const scrollToHeading = (id) => {
    const el = document.getElementById(id);
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 100;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  if (headings.length === 0) return null;

  return (
    <div
      className={`transition-all duration-300 ease-in-out overflow-y-auto flex flex-col ${
        isHovered
          ? 'w-64 items-start gap-2.5 bg-[#1a1a1a]/95 backdrop-blur-md border border-gray-800/80 rounded-2xl p-5 shadow-2xl max-h-[70vh]'
          : 'w-12 items-end gap-3 pr-4 bg-transparent max-h-[70vh]'
      }`}
      style={{ scrollbarWidth: isHovered ? 'auto' : 'none' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {headings.map((h) => {
        const isActive = activeId === h.id;
        const lineWidth = h.level === 1 ? 'w-8' : h.level === 2 ? 'w-6' : 'w-4';
        
        const textIndent = h.level > 1 ? `${(h.level - 1) * 1}rem` : '0px';

        return (
          <div
            key={h.id}
            onClick={() => scrollToHeading(h.id)}
            className={`cursor-pointer w-full flex ${
              !isHovered ? 'justify-end' : 'justify-start'
            }`}
          >
            {!isHovered ? (
              <div
                className={`h-1.5 rounded-full transition-colors shrink-0 ${
                  isActive ? 'bg-[#DEFF9A]' : 'bg-gray-600 hover:bg-gray-400'
                } ${lineWidth}`}
              />
            ) : (
              <div
                style={{ paddingLeft: textIndent }}
                className={`text-sm leading-snug break-words transition-colors w-full text-left py-1 ${
                  isActive ? 'text-[#DEFF9A] font-bold' : 'text-gray-400 hover:text-white'
                }`}
              >
                {h.text}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}