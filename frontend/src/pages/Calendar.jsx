import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, 
  eachDayOfInterval, isSameMonth, isSameDay, isToday, addMonths, subMonths 
} from 'date-fns';
import { uk } from 'date-fns/locale';
import { apiFetch } from '../api';
import { Pencil, Check } from 'lucide-react';

export default function Calendar() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [allTasks, setAllTasks] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [selectedDay, setSelectedDay] = useState(null);
  const [isDayModalOpen, setIsDayModalOpen] = useState(false);
  const [dayFilter, setDayFilter] = useState('all'); 

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [taskForm, setTaskForm] = useState({
    title: '', description: '', task_type: 'task', priority: 'medium', deadline: '', subject_id: ''
  });

  const fetchData = async () => {
    try {
      const tasksRes = await apiFetch('/tasks/all');
      if (tasksRes.ok) setAllTasks(await tasksRes.json());

      const subRes = await apiFetch('/subjects/');
      if (subRes.ok) setSubjects(await subRes.json());
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });
  const weekDays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

  const checkIsUrgent = (deadline, isCompleted) => {
    if (!deadline || isCompleted) return false;
    const d = new Date(deadline);
    const today = new Date();
    d.setHours(0,0,0,0); today.setHours(0,0,0,0);
    return d <= today;
  };

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  const handleDayClick = (day) => {
    setSelectedDay(day);
    setDayFilter('all'); // Скидання фільтру при відкритті нового дня
    setIsDayModalOpen(true);
  };

  const openTaskModal = (task = null, defaultDate = null) => {
    if (task) {
      setEditingTaskId(task.id);
      setTaskForm({
        title: task.title || '', description: task.description || '',
        task_type: task.task_type || 'task', priority: task.priority || 'medium',
        deadline: task.deadline ? task.deadline.split('T')[0] : '',
        subject_id: task.subject_id || ''
      });
    } else {
      setEditingTaskId(null);
      setTaskForm({
        title: '', description: '', task_type: 'task', priority: 'medium',
        deadline: defaultDate ? format(defaultDate, 'yyyy-MM-dd') : '',
        subject_id: subjects[0]?.id || ''
      });
    }
    setIsTaskModalOpen(true);
  };

  const handleTaskSubmit = async (e) => {
    e.preventDefault();
    try {
      const url = editingTaskId ? `/tasks/${editingTaskId}` : '/tasks/';
      const method = editingTaskId ? 'PUT' : 'POST';
      
      const payload = { ...taskForm, subject_id: parseInt(taskForm.subject_id) };
      if (!payload.deadline) payload.deadline = null;

      const response = await apiFetch(url, { method, body: JSON.stringify(payload) });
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
      if (res.ok) {
        setIsTaskModalOpen(false);
        fetchData();
      }
    } catch (e) { console.error(e); }
  };

  const toggleTask = async (taskId) => {
    try {
      const response = await apiFetch(`/tasks/${taskId}/toggle`, { method: 'PATCH' });
      if (response.ok) {
        setAllTasks(allTasks.map(t => t.id === taskId ? { ...t, is_completed: !t.is_completed } : t));
      }
    } catch (error) { console.error(error); }
  };

  // Фільтрація завдань для модального вікна дня
  const getSelectedDayTasks = () => {
    if (!selectedDay) return [];
    return allTasks
      .filter(task => {
        const isSameDate = task.deadline && isSameDay(new Date(task.deadline), selectedDay);
        if (!isSameDate) return false;

        if (dayFilter === 'high') return task.priority === 'high';
        if (dayFilter === 'lab') return task.task_type === 'lab';
        if (dayFilter === 'exam') return task.task_type === 'exam';
        return true;
      })
      .sort((a, b) => {
        // Завжди показувати важливі першими
        if (a.priority === 'high' && b.priority !== 'high') return -1;
        if (b.priority === 'high' && a.priority !== 'high') return 1;
        // Потім незроблені
        return a.is_completed - b.is_completed;
      });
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

  if (isLoading) return <div className="p-10 text-white">Завантаження календаря...</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      
      {/* ----- Шапка Календаря ----- */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-800 pb-6">
        <div>
          <Link to="/" className="text-gray-500 hover:text-white transition flex items-center gap-2 mb-2 text-sm">
            <span>←</span> На головну
          </Link>
          <h1 className="text-3xl font-bold text-white capitalize">
            {format(currentMonth, 'LLLL yyyy', { locale: uk })}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={prevMonth} className="p-2.5 bg-[#1a1a1a] border border-gray-800 text-gray-400 hover:text-white rounded-xl transition">◀</button>
          <button onClick={() => setCurrentMonth(new Date())} className="px-4 py-2 bg-[#1a1a1a] border border-gray-800 text-gray-300 hover:text-white text-sm font-medium rounded-xl transition">Сьогодні</button>
          <button onClick={nextMonth} className="p-2.5 bg-[#1a1a1a] border border-gray-800 text-gray-400 hover:text-white rounded-xl transition">▶</button>
        </div>
      </div>

      {/* ----- Сітка Календаря ----- */}
      <div className="bg-[#1a1a1a] border border-gray-800 rounded-3xl p-6 shadow-2xl overflow-x-auto">
        <div className="min-w-[540px]">
          <div className="grid grid-cols-7 gap-2 mb-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">
            {weekDays.map(day => <div key={day} className="py-2">{day}</div>)}
          </div>
          
          <div className="grid grid-cols-7 gap-2" style={{ gridAutoRows: 'clamp(80px, 10vw, 120px)' }}>
            {calendarDays.map((day, idx) => {
              const isCurrentMonth = isSameMonth(day, currentMonth);
              const isCurrentDay = isToday(day);
              
              // Фільтрація та Сортування (Важливі зверху) завдань на цей день
              const dayTasks = allTasks
                .filter(t => t.deadline && isSameDay(new Date(t.deadline), day) && !t.is_completed)
                .sort((a, b) => {
                  if (a.priority === 'high' && b.priority !== 'high') return -1;
                  if (b.priority === 'high' && a.priority !== 'high') return 1;
                  return 0;
                });

              return (
                <div 
                  key={idx} 
                  onClick={() => handleDayClick(day)}
                  className={`border p-2 rounded-2xl flex flex-col transition-all cursor-pointer relative group overflow-hidden ${
                    !isCurrentMonth ? 'border-transparent opacity-30' : 'border-gray-800 bg-[#121212]/40 hover:bg-gray-800/40 hover:border-gray-700'
                  } ${isCurrentDay ? 'border-[#DEFF9A]/50 bg-[#DEFF9A]/5 shadow-inner' : ''}`}
                >
                  <span className={`text-sm font-bold w-6 h-6 flex items-center justify-center rounded-full mb-1 ${
                    isCurrentDay ? 'bg-[#DEFF9A] text-black shadow' : 'text-gray-400 group-hover:text-white'
                  }`}>
                    {format(day, 'd')}
                  </span>

                  {/* ----- Міні індикатори завдань ----- */}
                  <div className="space-y-1 overflow-hidden flex-1">
                    {dayTasks.slice(0, 3).map(t => (
                      <div key={t.id} className={`text-[10px] px-1.5 py-0.5 rounded truncate font-medium border ${
                        t.priority === 'high' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-gray-800 text-gray-400 border-gray-700'
                      }`}>
                        {t.title}
                      </div>
                    ))}
                    {dayTasks.length > 3 && (
                      <div className="text-[9px] text-gray-500 italic pl-1 font-medium">+ ще {dayTasks.length - 3}</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ----- Модальне вікно плану на день ----- */}
      {isDayModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-40 p-4">
          <div className="bg-[#1a1a1a] border border-gray-800 p-8 rounded-3xl w-full max-w-lg shadow-2xl">
            <div className="flex justify-between items-start border-b border-gray-800 pb-4 mb-6">
              <div>
                <h3 className="text-2xl font-bold text-white capitalize">
                  {format(selectedDay, 'dd MMMM', { locale: uk })}
                </h3>
                <p className="text-sm text-gray-500">Завдання на цей день</p>
              </div>
              <button onClick={() => setIsDayModalOpen(false)} className="text-gray-500 hover:text-white transition text-lg">✕</button>
            </div>

            {/* ----- Вкладки Сортування ----- */}
            <div className="flex gap-2 mb-4 overflow-x-auto pb-2 [&::-webkit-scrollbar]:h-1 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-800">
              <button onClick={() => setDayFilter('all')} className={`px-3 py-1.5 text-xs font-bold border rounded-lg transition shrink-0 ${dayFilter === 'all' ? 'bg-[#DEFF9A] text-black border-[#DEFF9A]' : 'border-gray-800 text-gray-400 hover:text-white'}`}>Усі</button>
              <button onClick={() => setDayFilter('high')} className={`px-3 py-1.5 text-xs font-bold border rounded-lg transition shrink-0 ${dayFilter === 'high' ? 'bg-red-500/10 text-red-400 border-red-500/30' : 'border-gray-800 text-gray-400 hover:text-white'}`}>Важливі</button>
              <button onClick={() => setDayFilter('lab')} className={`px-3 py-1.5 text-xs font-bold border rounded-lg transition shrink-0 ${dayFilter === 'lab' ? 'bg-blue-500/10 text-blue-400 border-blue-500/30' : 'border-gray-800 text-gray-400 hover:text-white'}`}>Лабораторні</button>
              <button onClick={() => setDayFilter('exam')} className={`px-3 py-1.5 text-xs font-bold border rounded-lg transition shrink-0 ${dayFilter === 'exam' ? 'bg-purple-500/10 text-purple-400 border-purple-500/30' : 'border-gray-800 text-gray-400 hover:text-white'}`}>Екзамени</button>
            </div>

            {/* ----- Список Завдань ----- */}
            <div className="space-y-3 max-h-[350px] overflow-y-auto pr-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-800">
              {getSelectedDayTasks().length === 0 ? (
                <div className="text-gray-500 italic py-8 border border-dashed border-gray-800 rounded-xl text-center text-sm">
                  У цій категорії завдань немає.
                </div>
              ) : (
                getSelectedDayTasks().map(task => {
                  return (
                    <div key={task.id} className={`p-4 bg-[#121212] border ${task.is_completed ? 'border-gray-800/50 opacity-50' : 'border-gray-800'} rounded-xl flex justify-between items-start gap-4 group transition-all`}>
                      <div className="relative flex items-center justify-center shrink-0 w-6 h-6 mt-0.5">
                        <input 
                          type="checkbox" 
                          checked={task.is_completed} 
                          onChange={() => toggleTask(task.id)} 
                          className="peer appearance-none w-6 h-6 border-2 border-gray-600 rounded-full checked:bg-[#DEFF9A] checked:border-[#DEFF9A] hover:border-[#DEFF9A]/50 cursor-pointer transition-all focus:outline-none" 
                        />
                        <Check size={14} className="absolute text-black opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity" strokeWidth={4} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <h4 className={`font-bold text-base truncate ${task.is_completed ? 'line-through text-gray-500' : 'text-white'}`}>{task.title}</h4>
                        <div className="flex flex-wrap items-center gap-2 mt-2">
                          {renderPriorityBadge(task.priority)}
                          <span className="text-[9px] bg-gray-800 border border-gray-700 px-2 py-0.5 rounded text-[#DEFF9A] uppercase font-medium">{task.subject_name}</span>
                          <span className="text-[9px] bg-gray-800 border border-gray-700 px-2 py-0.5 rounded text-gray-400 uppercase">{task.task_type}</span>
                        </div>
                      </div>
                      
                      <button onClick={() => openTaskModal(task)} className="opacity-100 md:opacity-0 md:group-hover:opacity-100 text-gray-500 hover:bg-gray-700 hover:text-[#DEFF9A] p-2 rounded-lg text-sm transition ml-2 shrink-0">
                        <Pencil size={16} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex gap-4 pt-6 border-t border-gray-800 mt-6">
              <button onClick={() => openTaskModal(null, selectedDay)} className="w-full bg-[#DEFF9A] text-black py-3 rounded-xl font-bold hover:bg-[#c5e683] transition text-center shadow-lg shadow-[#DEFF9A]/10">
                + Додати завдання на цей день
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ----- Модальне Вікно Для Створення/Редагування Завдання ----- */}
      {isTaskModalOpen && (
        <div className="fixed inset-0 bg-black/95 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a1a1a] p-8 rounded-3xl border border-gray-800 w-full max-w-md shadow-2xl">
            <h3 className="text-2xl font-bold text-white mb-6">
              {editingTaskId ? 'Редагувати завдання' : 'Створити завдання'}
            </h3>
            <form onSubmit={handleTaskSubmit} className="space-y-4">
              
              {/* ----- Вибір Курсу ----- */}
              {!editingTaskId && (
                <div>
                  <label className="text-sm text-gray-400 mb-1 block">Прив'язати до курсу</label>
                  <select 
                    value={taskForm.subject_id} 
                    onChange={e => setTaskForm({...taskForm, subject_id: e.target.value})} 
                    className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none focus:border-[#DEFF9A]"
                    required
                  >
                    {subjects.length === 0 && <option value="">Створіть курс спочатку</option>}
                    {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              )}

              <div>
                <label className="text-sm text-gray-400">Назва завдання</label>
                <input type="text" value={taskForm.title} onChange={e => setTaskForm({...taskForm, title: e.target.value})} className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none focus:border-[#DEFF9A]" required />
              </div>
              <div>
                <label className="text-sm text-gray-400">Опис (опціонально)</label>
                <textarea value={taskForm.description} onChange={e => setTaskForm({...taskForm, description: e.target.value})} className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none" rows="2" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-400">Тип</label>
                  <select value={taskForm.task_type} onChange={e => setTaskForm({...taskForm, task_type: e.target.value})} className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none">
                    <option value="task">Завдання</option><option value="lab">Лабораторна</option><option value="exam">Екзамен</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm text-gray-400">Дедлайн</label>
                  <input type="date" value={taskForm.deadline} onChange={e => setTaskForm({...taskForm, deadline: e.target.value})} className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none" />
                </div>
              </div>
              <div>
                <label className="text-sm text-gray-400">Пріоритет (Тег)</label>
                <select value={taskForm.priority} onChange={e => setTaskForm({...taskForm, priority: e.target.value})} className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none">
                  <option value="low">Низький</option>
                  <option value="medium">Середній</option>
                  <option value="high">Високий (Important)</option>
                </select>
              </div>
              
              <div className="flex gap-4 pt-6 mt-4 border-t border-gray-800">
                {editingTaskId && (
                  <button type="button" onClick={() => handleDeleteTask(editingTaskId)} className="px-4 text-red-400 bg-red-500/10 hover:bg-red-500/20 rounded-xl font-bold transition">Видалити</button>
                )}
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