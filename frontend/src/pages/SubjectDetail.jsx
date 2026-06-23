import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import Editor from '../components/Editor';
import NoteToC from '../components/NoteToC';
import { apiFetch } from '../api';
import { Sparkles, Settings, Pencil, Trash2, Flame, FileText, Check, X, Search, GraduationCap, Clock, Bot, FilePenLine } from 'lucide-react';

export default function SubjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [subject, setSubject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [noteData, setNoteData] = useState(null);
  const [saveStatus, setSaveStatus] = useState('saved'); 
  
  // СТАН ДЛЯ КНОПКИ ШІ
  const [isSummarizing, setIsSummarizing] = useState(false);

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null); 
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useState(false);

  const [taskForm, setTaskForm] = useState({
    title: '', description: '', task_type: 'task', priority: 'medium', deadline: ''
  });

  const [subjectForm, setSubjectForm] = useState({
    name: '', category: 'lecture', academic_year: '', teacher_name: '', teacher_info: '', description: ''
  });

  // Ініціалізація стану для відстеження оновлень контенту
  const [contentVersion, setContentVersion] = useState(Date.now());
  // Ініціалізація запобіжника для блокування фантомних автозбережень
  const isUserEditing = useRef(false);

  const fetchData = async () => {
    try {
      const subRes = await apiFetch(`/subjects/${id}`);
      if (subRes.ok) {
        const subData = await subRes.json();
        setSubject(subData);
        setSubjectForm({
          name: subData.name || '', category: subData.category || 'lecture', 
          academic_year: subData.academic_year || '', teacher_name: subData.teacher_name || '', 
          teacher_info: subData.teacher_info || '', description: subData.description || ''
        });
      }

      const taskRes = await apiFetch(`/tasks/subject/${id}`);
      if (taskRes.ok) setTasks(await taskRes.json());

      const noteRes = await apiFetch(`/subjects/${id}/notes`);
      if (noteRes.ok) {
        const noteDataDB = await noteRes.json();
        if (noteDataDB.content) setNoteData(JSON.parse(noteDataDB.content));
      }
    } catch (e) { 
      console.error(e); 
    } finally { 
      setIsLoading(false); 
    }
  };

  useEffect(() => { fetchData(); }, [id]);

  useEffect(() => {
  // Блокування автозбереження, якщо редактор порожній або зміни не ініційовані користувачем
  if (!noteData || !isUserEditing.current) return;

  setSaveStatus('waiting');
  const timer = setTimeout(async () => {
    setSaveStatus('saving');
    try {
      await apiFetch(`/subjects/${id}/notes`, {
        method: 'POST', body: JSON.stringify({ content: JSON.stringify(noteData) })
      });
      setSaveStatus('saved');
    } catch (e) { 
      setSaveStatus('error'); 
    }
  }, 1500);
  return () => clearTimeout(timer);
}, [noteData, id]);

  const handleSubjectSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await apiFetch(`/subjects/${id}`, {
        method: 'PUT',
        body: JSON.stringify(subjectForm)
      });
      if (response.ok) {
        setIsSubjectModalOpen(false);
        fetchData();
      }
    } catch (e) { console.error(e); }
  };

  const handleDeleteSubject = async () => {
    if (!window.confirm('Видалити цей курс і всі його завдання та нотатки? Цю дію неможливо скасувати!')) return;
    try {
      const res = await apiFetch(`/subjects/${id}`, { method: 'DELETE' });
      if (res.ok) navigate('/');
    } catch (e) { console.error(e); }
  };

  const openTaskModal = (task = null) => {
    if (task) {
      setEditingTaskId(task.id);
      setTaskForm({
        title: task.title || '', description: task.description || '', 
        task_type: task.task_type || 'task', priority: task.priority || 'medium', 
        deadline: task.deadline ? task.deadline.split('T')[0] : '' 
      });
    } else {
      setEditingTaskId(null);
      setTaskForm({ title: '', description: '', task_type: 'task', priority: 'medium', deadline: '' });
    }
    setIsTaskModalOpen(true);
  };

  const handleTaskSubmit = async (e) => {
    e.preventDefault();
    try {
      const url = editingTaskId ? `/tasks/${editingTaskId}` : '/tasks/';
      const method = editingTaskId ? 'PUT' : 'POST';
      
      const payload = { ...taskForm };
      if (!editingTaskId) payload.subject_id = parseInt(id);
      if (!payload.deadline) payload.deadline = null;

      const response = await apiFetch(url, { 
        method, 
        body: JSON.stringify(payload)
      });
      
      if (response.ok) {
        setIsTaskModalOpen(false);
        fetchData();
      }
    } catch (e) { console.error(e); }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Видалити це завдання?')) return;
    try {
      const res = await apiFetch(`/tasks/${taskId}`, { method: 'DELETE' });
      if (res.ok) fetchData();
    } catch (e) { console.error(e); }
  };

  const toggleTask = async (taskId) => {
    try {
      const response = await apiFetch(`/tasks/${taskId}/toggle`, { method: 'PATCH' });
      if (response.ok) {
        setTasks(tasks.map(t => t.id === taskId ? { ...t, is_completed: !t.is_completed } : t));
      }
    } catch (error) { console.error(error); }
  };

  const checkIsUrgent = (deadline, isCompleted) => {
    if (!deadline || isCompleted) return false;
    const d = new Date(deadline);
    const today = new Date();
    d.setHours(0,0,0,0); today.setHours(0,0,0,0);
    return d <= today; 
  };

  const renderPriorityBadge = (priority) => {
    if (priority === 'high') {
      return <span className="text-[10px] px-2 py-0.5 bg-red-500/10 text-red-400 rounded font-bold uppercase tracking-wider border border-red-500/20">Important</span>;
    }
    if (priority === 'medium') {
      return <span className="text-[10px] px-2 py-0.5 bg-blue-500/10 text-blue-400 rounded font-medium uppercase tracking-wider border border-blue-500/20">Medium</span>;
    }
    return <span className="text-[10px] px-2 py-0.5 bg-gray-800 text-gray-400 rounded font-normal uppercase tracking-wider border border-gray-700">Low</span>;
  };



  // Функція для перетворення блоків Editor.js у звичайний текст для ШІ
const extractTextFromBlocks = (blocks) => {
  if (!blocks || !Array.isArray(blocks)) return "";
  
  let fullText = "";

  blocks.forEach((block) => {
    // Пропускаємо вже існуючі підсумки ШІ, щоб не генерувати підсумок підсумку
    if (block.type === 'aiSummaryBlock') return;

    switch (block.type) {
      case 'paragraph':
      case 'header':
        fullText += `${block.data.text}\n\n`;
        break;
      case 'list':
        block.data.items.forEach((item, index) => {
          const prefix = block.data.style === 'ordered' ? `${index + 1}. ` : '• ';
          fullText += `${prefix}${item}\n`;
        });
        fullText += '\n';
        break;
      case 'checklist':
        block.data.items.forEach(item => {
          const checked = item.checked ? '[x]' : '[ ]';
          fullText += `${checked} ${item.text}\n`;
        });
        fullText += '\n';
        break;
      case 'quote':
        fullText += `Цитата: "${block.data.text}"`;
        if (block.data.caption) fullText += ` - ${block.data.caption}`;
        fullText += '\n\n';
        break;
      case 'warning':
        fullText += `Увага: ${block.data.title}\n${block.data.message}\n\n`;
        break;
      case 'code':
        fullText += `Код:\n${block.data.code}\n\n`;
        break;
      case 'table':
        fullText += `Таблиця:\n`;
        if (block.data.content && Array.isArray(block.data.content)) {
          block.data.content.forEach((row) => {
            fullText += row.join(' | ') + '\n';
          });
        }
        fullText += '\n';
        break;
      case 'toggle':
        fullText += `${block.data.text}\n`;
        if (block.data.items) {
          block.data.items.forEach(item => fullText += `- ${item}\n`);
        }
        fullText += '\n';
        break;
      default:
        // Резервний варіант: якщо блок має поле text, хоча тип невідомий
        if (block.data && block.data.text) {
          fullText += `${block.data.text}\n\n`;
        }
        break;
    }
  });

  // Очищення тексту від HTML-тегів (<b>, <i>, <br>, &nbsp;), які Editor.js залишає у тексті
  return fullText.replace(/<[^>]*>?/gm, '').replace(/&nbsp;/g, ' ').trim();
}; 




  // Функція підсумку всього тексту
  const handleSummarizeAll = async () => {
  if (!noteData || !noteData.blocks || noteData.blocks.length === 0) {
    alert("Ваш конспект поки що порожній!");
    return;
  }

  setIsSummarizing(true);
  try {
    // 1. Використовуємо нову функцію-парсер для збирання ВСЬОГО контенту (код, таблиці, списки)
    const fullText = extractTextFromBlocks(noteData.blocks);

    // Захист від ситуації, коли блоки є, але в них немає корисного тексту (наприклад, тільки порожні таблиці)
    if (!fullText) {
      alert("Не знайдено тексту для підсумку.");
      setIsSummarizing(false);
      return;
    }

    // 2. Відправлення запиту до бекенду (який спілкується з Groq Llama 3)
    const res = await apiFetch(`/subjects/${id}/summarize`, {
      method: 'POST',
      body: JSON.stringify({ text: fullText })
    });

    if (res.ok) {
      const data = await res.json();
      // 3. Відправлення події, щоб Editor.jsx її перехопив і вставив блок
      document.dispatchEvent(new CustomEvent('insertAISummary', { detail: data.summary }));
    } else {
      alert("Помилка генерації підсумку");
    }
  } catch (e) {
    console.error(e);
    alert("Виникла помилка під час з'єднання з ШІ");
  } finally {
    setIsSummarizing(false);
  }
};

  if (isLoading) return <div className="p-10 text-white">Завантаження...</div>;

  return (
    <div className="space-y-10 max-w-5xl mx-auto">
      <div>
        <Link to="/" className="text-gray-500 hover:text-white transition flex items-center gap-2 mb-6">
          <span>←</span> На головну
        </Link>
        <div className="bg-[#1a1a1a] border border-gray-800 rounded-3xl p-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#DEFF9A] opacity-5 rounded-full blur-3xl -mr-20 -mt-20"></div>
          <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <span className="bg-gray-800 text-[#DEFF9A] text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-md">
                  {subject?.category === 'lecture' ? 'Лекція' : subject?.category === 'lab' ? 'Лабораторна' : 'Практика'}
                </span>
                {subject?.academic_year && <span className="text-gray-500 text-sm">{subject.academic_year}</span>}
              </div>
              <h1 className="text-4xl font-bold text-white mb-2">{subject?.name}</h1>
              {subject?.teacher_name && (
                <p className="text-gray-400 flex items-center gap-2 mt-3">
                  <GraduationCap size={16} className="mr-1 inline" /> {subject.teacher_name} {subject?.teacher_info && <span className="text-gray-600 text-sm">({subject.teacher_info})</span>}
                </p>
              )}
              {subject?.description && <p className="text-gray-500 mt-4 max-w-2xl text-sm leading-relaxed">{subject.description}</p>}
            </div>
            <button onClick={() => setIsSubjectModalOpen(true)} className="bg-gray-800 hover:bg-gray-700 text-gray-300 p-3 rounded-xl transition">
              <Settings size={16} className="mr-2 inline-block" /> Редагувати
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex justify-between items-center border-b border-gray-800 pb-4">
          <h2 className="text-2xl font-bold text-white">План завдань</h2>
          <button onClick={() => openTaskModal()} className="bg-[#DEFF9A] text-black px-4 py-2 rounded-xl font-bold hover:bg-[#c5e683] transition">
            + Нове завдання
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tasks.length === 0 ? (
            <p className="text-gray-500 italic py-4">Завдань ще немає...</p>
          ) : (
            tasks.map(task => {
              const isUrgent = checkIsUrgent(task.deadline, task.is_completed);
              return (
                <div key={task.id} className={`bg-[#1a1a1a] border ${task.is_completed ? 'border-[#DEFF9A]/20 opacity-60' : 'border-gray-800'} p-5 rounded-2xl flex items-start gap-4 transition-all group`}>
                  <div className="relative flex items-center justify-center shrink-0 w-6 h-6 mt-0.5">
                    <input 
                      type="checkbox" 
                      checked={task.is_completed} 
                      onChange={() => toggleTask(task.id)} 
                      className="peer appearance-none w-6 h-6 border-2 border-gray-600 rounded-full checked:bg-[#DEFF9A] checked:border-[#DEFF9A] hover:border-[#DEFF9A]/50 cursor-pointer transition-all focus:outline-none" 
                    />
                    <Check size={14} className="absolute text-black opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity" strokeWidth={4} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start gap-2">
                      <h4 className={`text-lg font-medium truncate ${task.is_completed ? 'line-through text-gray-500' : 'text-white'}`}>{task.title}</h4>
                      <button onClick={() => openTaskModal(task)} className="opacity-100 md:opacity-0 md:group-hover:opacity-100 text-gray-500 hover:bg-gray-700 hover:text-[#DEFF9A] p-2 rounded-lg text-sm transition ml-2 shrink-0">
                        <Pencil size={16} />
                      </button>
                    </div>
                    {task.description && <p className="text-gray-500 text-sm mt-1 line-clamp-2">{task.description}</p>}
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      {renderPriorityBadge(task.priority)}
                      <span className="text-[10px] px-2 py-0.5 bg-gray-900 text-gray-400 rounded uppercase font-medium border border-gray-700">{task.task_type}</span>
                      {task.deadline && (
                        <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${isUrgent ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-gray-800 text-gray-400 border border-gray-700'}`}>
                          Due: {new Date(task.deadline).toLocaleDateString('uk-UA', {day: '2-digit', month: '2-digit'})}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* БЛОК КОНСПЕКТУ З КНОПКОЮ ШІ */}
      <div className="pt-8 mt-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div className="flex items-center gap-10">
            <h2 className="text-2xl font-bold text-white"><><FileText className="mr-2 inline-block" /> Конспект</></h2>
            <button 
              onClick={handleSummarizeAll}
              disabled={isSummarizing}
              className="bg-[#DEFF9A]/10 text-[#DEFF9A] border border-[#DEFF9A]/20 hover:bg-[#DEFF9A]/20 px-1 py-1.5 rounded-lg text-sm font-bold transition flex items-center gap-2 disabled:opacity-50"
            >
              {isSummarizing ? (
  <> <Clock size={16} className="animate-pulse" /> Аналіз... </>
) : (
  <> <Sparkles size={13} /> Підсумувати все </>
)}
            </button>
          </div>
          <div className="text-sm font-medium flex items-center gap-2">
            {saveStatus === 'waiting' && <span className="text-gray-500"><FilePenLine size={14} className="mr-1 inline-block"/> Редагування...</span>}
            {saveStatus === 'saving' && <span className="text-[#DEFF9A] animate-pulse"><Clock size={14} className="animate-pulse mr-1 inline-block" /> Зберігаємо...</span>}
            {saveStatus === 'saved' && <span className="text-gray-400"><Check size={14} className="mr-1 inline-block" /> Збережено</span>}
            {saveStatus === 'error' && <span className="text-red-400"><X size={14} className="mr-1 inline-block" /> Помилка</span>}
          </div>
        </div>
        <div className="relative min-h-[600px]">
          <div className="max-w-3xl mx-auto">
            <Editor 
              holder="editorjs-container" 
              data={noteData} 
              onChange={(content) => {
                isUserEditing.current = true;
                setNoteData(content);
              }} 
              subjectId={id} 
            />
          </div>
          
          {/* Невидимий трек, обмежений секцією нотаток, з відступом 20px від краю екрана */}
          <div
            className="hidden lg:block absolute top-0 bottom-0 w-56 pointer-events-none z-40"
            style={{ right: 'calc(50% - 50vw + 20px)' }}
          >
            {/* Sticky-контейнер висотою рівно в екран браузера */}
            <div className="sticky top-0 h-screen flex flex-col justify-center">
              {/* Сам зміст, який автоматично стає ідеально по центру екрана */}
              <div className="pointer-events-auto flex justify-end w-full">
                <NoteToC editorHolderId="editorjs-container" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {isSubjectModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a1a1a] p-8 rounded-3xl border border-gray-800 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <h3 className="text-2xl font-bold text-white mb-6">Налаштування курсу</h3>
            <form onSubmit={handleSubjectSubmit} className="space-y-4">
              <div><label className="text-sm text-gray-400">Назва</label><input type="text" value={subjectForm.name} onChange={e => setSubjectForm({...subjectForm, name: e.target.value})} className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl focus:border-[#DEFF9A] outline-none" required /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-sm text-gray-400">Категорія</label><select value={subjectForm.category} onChange={e => setSubjectForm({...subjectForm, category: e.target.value})} className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none"><option value="lecture">Лекція</option><option value="practice">Практика</option><option value="lab">Лабораторна</option></select></div>
                <div><label className="text-sm text-gray-400">Навчальний рік / Семестр</label><input type="text" value={subjectForm.academic_year} onChange={e => setSubjectForm({...subjectForm, academic_year: e.target.value})} placeholder="Напр. семестр 1, 2026" className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-sm text-gray-400">Викладач</label><input type="text" value={subjectForm.teacher_name} onChange={e => setSubjectForm({...subjectForm, teacher_name: e.target.value})} className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none" /></div>
                <div><label className="text-sm text-gray-400">Контакти викладача</label><input type="text" value={subjectForm.teacher_info} onChange={e => setSubjectForm({...subjectForm, teacher_info: e.target.value})} placeholder="Email або Telegram" className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none" /></div>
              </div>
              <div><label className="text-sm text-gray-400">Опис курсу</label><textarea value={subjectForm.description} onChange={e => setSubjectForm({...subjectForm, description: e.target.value})} className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none min-h-[100px]" /></div>
              <div className="flex gap-4 pt-6 border-t border-gray-800"><button type="button" onClick={handleDeleteSubject} className="px-4 text-red-400 bg-red-500/10 hover:bg-red-500/20 rounded-xl font-bold transition">Видалити</button><div className="flex-1 flex gap-4"><button type="button" onClick={() => setIsSubjectModalOpen(false)} className="flex-1 text-gray-400 bg-gray-800 py-3 rounded-xl font-bold">Скасувати</button><button type="submit" className="flex-1 bg-[#DEFF9A] text-black py-3 rounded-xl font-bold">Зберегти</button></div></div>
            </form>
          </div>
        </div>
      )}

      {isTaskModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a1a1a] p-8 rounded-3xl border border-gray-800 w-full max-w-md">
            <h3 className="text-2xl font-bold text-white mb-6">{editingTaskId ? 'Редагувати завдання' : 'Нове завдання'}</h3>
            <form onSubmit={handleTaskSubmit} className="space-y-4">
              <div><label className="text-sm text-gray-400">Назва</label><input type="text" value={taskForm.title} onChange={e => setTaskForm({...taskForm, title: e.target.value})} className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none focus:border-[#DEFF9A]" required /></div>
              <div><label className="text-sm text-gray-400">Опис (опціонально)</label><textarea value={taskForm.description} onChange={e => setTaskForm({...taskForm, description: e.target.value})} className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none" rows="2" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-sm text-gray-400">Тип</label><select value={taskForm.task_type} onChange={e => setTaskForm({...taskForm, task_type: e.target.value})} className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none"><option value="task">Завдання</option><option value="lab">Лабораторна</option><option value="exam">Екзамен</option></select></div>
                <div><label className="text-sm text-gray-400">Дедлайн</label><input type="date" value={taskForm.deadline} onChange={e => setTaskForm({...taskForm, deadline: e.target.value})} className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none" /></div>
              </div>
              <div><label className="text-sm text-gray-400">Пріоритет (Тег)</label><select value={taskForm.priority} onChange={e => setTaskForm({...taskForm, priority: e.target.value})} className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none"><option value="low">Низький</option><option value="medium">Середній</option><option value="high">Високий (Important)</option></select></div>
              <div className="flex gap-4 pt-6">
                {editingTaskId && <button type="button" onClick={() => { handleDeleteTask(editingTaskId); setIsTaskModalOpen(false); }} className="px-4 text-red-400 bg-red-500/10 hover:bg-red-500/20 rounded-xl font-bold transition">Видалити</button>}
                <button type="button" onClick={() => setIsTaskModalOpen(false)} className="flex-1 text-gray-400 bg-gray-800 py-3 rounded-xl font-bold">Скасувати</button>
                <button type="submit" className="flex-1 bg-[#DEFF9A] text-black py-3 rounded-xl font-bold">Зберегти</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}