import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, isSameMonth, isSameDay, isToday } from 'date-fns';
import { uk } from 'date-fns/locale';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';
import { apiFetch } from '../api';
import { Pencil, Trash2, Flame, Check, X, Search, GraduationCap, LayoutGrid, TableProperties, Parasol } from 'lucide-react';

export default function Home() {
  const navigate = useNavigate();
  
  const [subjects, setSubjects] = useState([]);
  const [userStreak, setUserStreak] = useState(0);
  const [allTasks, setAllTasks] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('all'); 
  
  // Стан для перемикання вигляду секції курсів (Картки або Таблиця)
  const [courseViewMode, setCourseViewMode] = useState('grid'); 
  
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useState(false);
  const [subjectForm, setSubjectForm] = useState({ 
    name: '', category: 'lecture', academic_year: '', teacher_name: '', teacher_info: '', description: '' 
  });

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [taskForm, setTaskForm] = useState({ title: '', description: '', task_type: 'task', priority: 'medium', deadline: '' });

  const fetchData = async () => {
    try {
      const subRes = await apiFetch('/subjects/');
      if (subRes.ok) setSubjects(await subRes.json());

      const userRes = await apiFetch('/users/me');
      if (userRes.ok) {
        const userData = await userRes.json();
        setUserStreak(userData.current_streak);
      }

      const tasksRes = await apiFetch('/tasks/all');
      if (tasksRes.ok) setAllTasks(await tasksRes.json());
    } catch (error) { console.error(error); }
  };

  useEffect(() => { fetchData(); }, []);

  const checkIsUrgent = (deadline, isCompleted) => {
    if (!deadline || isCompleted) return false;
    const d = new Date(deadline);
    const today = new Date();
    d.setHours(0,0,0,0); today.setHours(0,0,0,0);
    return d <= today;
  };

  const handleSubjectSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await apiFetch('/subjects/', {
        method: 'POST', body: JSON.stringify(subjectForm)
      });
      if (response.ok) {
        setIsSubjectModalOpen(false);
        setSubjectForm({ name: '', category: 'lecture', academic_year: '', teacher_name: '', teacher_info: '', description: '' });
        fetchData(); 
      }
    } catch (error) { console.error(error); }
  };

  const openTaskModal = (task) => {
    setEditingTaskId(task.id);
    setTaskForm({
      title: task.title || '', description: task.description || '', 
      task_type: task.task_type || 'task', priority: task.priority || 'medium', 
      deadline: task.deadline ? task.deadline.split('T')[0] : ''
    });
    setIsTaskModalOpen(true);
  };

  const handleTaskSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...taskForm };
      if (!payload.deadline) payload.deadline = null;

      const response = await apiFetch(`/tasks/${editingTaskId}`, {
        method: 'PUT',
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
        setAllTasks(allTasks.map(task => 
          task.id === taskId ? { ...task, is_completed: !task.is_completed } : task
        ));
      }
    } catch (error) { console.error(error); }
  };

  const today = new Date();
  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });
  const weekDays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];


  const getDaysWord = (num) => {
  const lastDigit = num % 10;
  const lastTwoDigits = num % 100;

  if (lastTwoDigits >= 11 && lastTwoDigits <= 14) {
    return 'днів';
  }
  // Закінчується на 1
  if (lastDigit === 1) {
    return 'день';
  }
  // Закінчується на 2, 3, 4
  if (lastDigit >= 2 && lastDigit <= 4) {
    return 'дні';
  }
  // Всі інші випадки
  return 'днів';
};


  const todayTasks = allTasks.filter(task => task.deadline && isSameDay(new Date(task.deadline), today));
  
  const filteredAllTasks = allTasks
    .filter(task => {
      const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase());
      if (filter === 'important') return matchesSearch && task.priority === 'high' && !task.is_completed;
      if (filter === 'completed') return matchesSearch && task.is_completed;
      if (filter === 'active') return matchesSearch && !task.is_completed;
      return matchesSearch;
    })
    .sort((a, b) => {
      if (filter === 'due') return new Date(a.deadline || '2099') - new Date(b.deadline || '2099');
      return a.is_completed - b.is_completed;
    });

  const renderPriorityBadge = (priority) => {
    if (priority === 'high') {
      return <span className="text-[10px] px-2 py-0.5 bg-red-500/10 text-red-400 rounded font-bold uppercase tracking-wider border border-red-500/20">Important</span>;
    }
    if (priority === 'medium') {
      return <span className="text-[10px] px-2 py-0.5 bg-blue-500/10 text-blue-400 rounded font-medium uppercase tracking-wider border border-blue-500/20">Medium</span>;
    }
    return <span className="text-[10px] px-2 py-0.5 bg-gray-800 text-gray-400 rounded font-normal uppercase tracking-wider border border-gray-700">Low</span>;
  };

  return (
    <div className="space-y-12 relative">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div><h1 className="text-4xl font-bold text-white">Привіт, Студенте!</h1><p className="mt-2 text-gray-400 text-lg">Твій план на сьогодні!</p></div>
        <div className="flex items-center gap-4">
          <button onClick={async () => { await signOut(auth); localStorage.removeItem('token'); navigate('/login'); }} className="text-gray-400 hover:text-red-400 transition font-medium px-4 py-2 border border-gray-800 rounded-xl">Вийти</button>
          <div className="bg-[#DEFF9A] text-black rounded-full w-12 h-12 flex items-center justify-center font-bold text-2xl"><Flame size={24} className="text-grey-200" /></div>
          <div><p className="text-gray-400 text-sm font-medium">Daily Streak</p><p className="text-white font-bold text-xl">{userStreak} {getDaysWord(userStreak)} поспіль</p></div>
        </div>
      </div>

      <section className="bg-[#1a1a1a] border border-gray-800 rounded-3xl p-8 shadow-xl flex flex-col lg:flex-row gap-10">
        <div className="w-full lg:w-1/2 cursor-pointer group" onClick={() => navigate('/calendar')}>
          <div className="flex justify-between items-center mb-6"><h2 className="text-2xl font-bold text-white capitalize group-hover:text-[#DEFF9A] transition-colors">{format(today, 'LLLL yyyy', { locale: uk })}</h2><span className="text-gray-200 group-hover:text-[#DEFF9A] transition-colors">↗</span></div>
          <div className="grid grid-cols-7 gap-2 mb-2 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">{weekDays.map(day => <div key={day}>{day}</div>)}</div>
          <div className="grid grid-cols-7 gap-2 text-center text-sm">
            {calendarDays.map((day, idx) => {
              const isCurrentMonth = isSameMonth(day, monthStart);
              const isCurrentDay = isToday(day);
              const hasTasks = allTasks.some(t => t.deadline && isSameDay(new Date(t.deadline), day) && !t.is_completed);
              return (
                <div key={idx} className="relative py-2 flex justify-center items-center">
                  <span className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${!isCurrentMonth ? 'text-gray-700' : 'text-black-700'} ${isCurrentDay ? 'bg-[#DEFF9A] text-black font-bold' : 'hover:bg-gray-800'}`}>{format(day, 'd')}</span>
                  {hasTasks && !isCurrentDay && <span className="absolute bottom-0 w-1 h-1 bg-[#DEFF9A] rounded-full"></span>}
                </div>
              );
            })}
          </div>
        </div>

        <div className="hidden lg:block w-px bg-gray-800"></div>

        <div className="w-full lg:w-1/2 flex flex-col h-full max-h-[300px]">
          <h3 className="text-xl font-bold text-white mb-4">Завдання на сьогодні</h3>
          <div className="flex-1 overflow-y-auto pr-2 space-y-3 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-700 [&::-webkit-scrollbar-thumb]:rounded-full">
            {todayTasks.length === 0 ? (
              <div className="text-gray-500 italic flex items-center justify-center h-full border border-dashed border-gray-800 rounded-xl p-4 gap-3">На сьогодні завдань немає. Можна Відпочити! <Parasol /></div>
            ) : (
              todayTasks.map(task => (
                <Link to={`/subject/${task.subject_id}`} key={task.id} className={`group block p-4 rounded-xl border transition-all ${task.is_completed ? 'bg-gray-800/30 border-gray-800 opacity-50' : 'bg-[#121212] border-gray-700 hover:border-[#DEFF9A]/50'}`}>
                  <div className="flex justify-between items-start mb-1">
                    <h4 className={`font-bold ${task.is_completed ? 'text-gray-500 line-through' : 'text-white'}`}>{task.title}</h4>
                    <button onClick={(e) => { e.preventDefault(); openTaskModal(task); }} className="opacity-100 md:opacity-0 md:group-hover:opacity-100 text-gray-500 hover:bg-gray-700 hover:text-[#DEFF9A] p-2 rounded-lg text-sm transition ml-2 shrink-0"><Pencil size={16} /></button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    {renderPriorityBadge(task.priority)}
                    <span className="text-[10px] px-2 py-0.5 bg-gray-800 text-[#DEFF9A] rounded uppercase font-medium border border-gray-700">{task.subject_name}</span>
                    <span className="text-[10px] px-2 py-0.5 bg-gray-800 text-gray-400 rounded uppercase border border-gray-700">{task.task_type}</span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-2xl font-bold text-white mb-4">Усі завдання</h2>
          <div className="flex flex-col md:flex-row gap-4 mb-4">
            <div className="flex gap-2 flex-wrap">
                <button onClick={() => setFilter('all')} className={`px-4 py-2 text-sm font-medium border rounded-lg transition ${filter === 'all' ? 'bg-[#DEFF9A] text-black border-[#DEFF9A]' : 'border-gray-800 text-gray-400 hover:text-white'}`}>All</button>
                <button onClick={() => setFilter('important')} className={`px-4 py-2 text-sm font-medium border rounded-lg transition ${filter === 'important' ? 'bg-[#DEFF9A] text-black border-[#DEFF9A]' : 'border-gray-800 text-gray-400 hover:text-white'}`}>Important</button>
                <button onClick={() => setFilter('due')} className={`px-4 py-2 text-sm font-medium border rounded-lg transition ${filter === 'due' ? 'bg-[#DEFF9A] text-black border-[#DEFF9A]' : 'border-gray-800 text-gray-400 hover:text-white'}`}>Due</button>
            </div>
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-4 flex items-center text-gray-500"><Search size={18} className="text-gray-500" /></span>
              <input type="text" placeholder="Пошук..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-[#1a1a1a] border border-gray-800 text-white rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:border-[#DEFF9A]" />
            </div>
          </div>
        </div>

        <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl overflow-hidden max-h-[670px] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-700 [&::-webkit-scrollbar-thumb]:rounded-full">
          {filteredAllTasks.length === 0 ? (
            <p className="text-gray-500 p-6 text-center">Завдань не знайдено.</p>
          ) : (
            <div className="divide-y divide-gray-800">
              {filteredAllTasks.map(task => {
                const isUrgent = checkIsUrgent(task.deadline, task.is_completed);
                return (
                  <div key={task.id} className="flex items-center justify-between p-4 hover:bg-gray-800/50 transition gap-4 group border-b border-gray-800 last:border-0">
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <div className="relative flex items-center justify-center shrink-0 w-6 h-6">
                        <input 
                          type="checkbox" 
                          checked={task.is_completed} 
                          onChange={() => toggleTask(task.id)} 
                          className="peer appearance-none w-6 h-6 border-2 border-gray-600 rounded-full checked:bg-[#DEFF9A] checked:border-[#DEFF9A] hover:border-[#DEFF9A]/50 cursor-pointer transition-all focus:outline-none" 
                        />
                        <Check size={14} className="absolute text-black opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity" strokeWidth={4} />
                      </div>

                      <Link to={`/subject/${task.subject_id}`} className="flex-1 truncate">
                        <span className={`font-medium transition-colors ${task.is_completed ? 'text-gray-500 line-through' : 'text-white group-hover:text-[#DEFF9A]'}`}>{task.title}</span>
                      </Link>
                      <button onClick={() => openTaskModal(task)} className="opacity-100 md:opacity-0 md:group-hover:opacity-100 text-gray-500 hover:bg-gray-700 hover:text-[#DEFF9A] p-2 rounded-lg text-sm transition ml-2 shrink-0">
                        <Pencil size={16} />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 text-sm min-w-fit">
                      {renderPriorityBadge(task.priority)}
                      <span className="text-gray-400 border border-gray-700 px-2 py-1 rounded text-[10px] uppercase hidden sm:inline-block">{task.subject_name}</span>
                      {task.deadline && (
                        <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${isUrgent ? 'text-red-400 bg-red-500/10 border border-red-500/20' : 'text-gray-500 border border-gray-800'}`}>
                          Due: {new Date(task.deadline).toLocaleDateString('uk-UA', {day: '2-digit', month: '2-digit'})}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ----- Секція курсів з можливістю перемикання вигляду (Картки, Таблиця) ----- */}
      <section>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-white">Мої курси</h2>
          
          <div className="flex items-center gap-4">
            {/* ----- Перемикач Вигляду ----- */}
            <div className="bg-[#1a1a1a] border border-gray-800 rounded-lg p-1 flex">
              <button 
                onClick={() => setCourseViewMode('grid')} 
                className={`px-3 py-1.5 rounded-md text-sm transition ${courseViewMode === 'grid' ? 'bg-gray-800 text-white' : 'text-gray-500 hover:text-gray-300'}`}
              >
                <LayoutGrid size={16} className="mr-1 inline"/> Картки
              </button>
              <button 
                onClick={() => setCourseViewMode('table')} 
                className={`px-3 py-1.5 rounded-md text-sm transition ${courseViewMode === 'table' ? 'bg-gray-800 text-white' : 'text-gray-500 hover:text-gray-300'}`}
              >
                <TableProperties size={16} className="mr-1 inline"/> Таблиця
              </button>
            </div>

            <button onClick={() => setIsSubjectModalOpen(true)} className="bg-[#DEFF9A] text-black px-4 py-2 rounded-xl font-bold hover:bg-[#c5e683] transition">+ Курс</button>
          </div>
        </div>

        {subjects.length === 0 ? (
          <div className="text-center py-10 bg-[#1a1a1a] rounded-2xl border border-gray-800 border-dashed"><p className="text-gray-400">У вас ще немає жодного курсу.</p></div>
        ) : (
          <>
            {/* ----- Вигляд: Картки ----- */}
            {courseViewMode === 'grid' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {subjects.map((subject) => {
                  const isUrgent = checkIsUrgent(subject.nearest_deadline, false);
                  return (
                    <Link to={`/subject/${subject.id}`} key={subject.id} className="flex-col h-full bg-[#1a1a1a] border border-gray-800 rounded-2xl p-6 hover:border-[#DEFF9A] transition-colors group cursor-pointer flex justify-between relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-[#DEFF9A] opacity-0 group-hover:opacity-5 rounded-full blur-3xl transition-opacity -mr-10 -mt-10"></div>
                      <div className="flex-grow">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#DEFF9A] mb-3 block">{subject.category === 'lecture' ? 'Лекція' : subject.category === 'lab' ? 'Лабораторна' : 'Практика'}</span>
                        <h3 className="text-2xl font-bold text-white group-hover:text-[#DEFF9A] transition-colors">{subject.name}</h3>
                        {subject.teacher_name && <p className="text-sm text-gray-500 mt-1">{subject.teacher_name}</p>}
                      </div>
                      <div className="flex justify-between items-center text-sm border-t border-gray-800 pt-4 mt-4">
                        <span className="text-gray-400">Завдань: <strong className="text-white">{subject.tasks_count}</strong></span>
                        {subject.nearest_deadline && (
                          <span className={`text-[11px] px-2 py-1 rounded-md font-bold uppercase ${isUrgent ? 'bg-red-500/20 text-red-400 border border-red-500/20' : 'bg-gray-800 text-gray-400 border border-gray-700'}`}>
                            {new Date(subject.nearest_deadline).toLocaleDateString('uk-UA', {day: 'numeric', month: 'short'})}
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}

            {/* ----- Вигляд: Таблиця (Data Table) ----- */}
            {courseViewMode === 'table' && (
              <div className="bg-[#1a1a1a] border border-gray-800 rounded-xl overflow-hidden overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-400">
                  <thead className="bg-gray-900 border-b border-gray-800 text-gray-300 uppercase text-xs tracking-wider">
                    <tr>
                      <th className="px-6 py-4 font-medium">Назва курсу</th>
                      <th className="px-6 py-4 font-medium">Категорія</th>
                      <th className="px-6 py-4 font-medium">Рік / Семестр</th>
                      <th className="px-6 py-4 font-medium text-center">Активних завдань</th>
                      <th className="px-6 py-4 font-medium text-right">Найближчий дедлайн</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {subjects.map((subject) => {
                      const isUrgent = checkIsUrgent(subject.nearest_deadline, false);
                      return (
                        <tr key={subject.id} onClick={() => navigate(`/subject/${subject.id}`)} className="hover:bg-gray-800/50 transition cursor-pointer group">
                          <td className="px-6 py-4 font-medium text-white group-hover:text-[#DEFF9A]">
                            {subject.name}
                            {subject.teacher_name && <div className="text-xs text-gray-500 mt-1 font-normal"> {subject.teacher_name}</div>}
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-[10px] px-2 py-1 bg-gray-800 text-gray-300 rounded uppercase font-medium border border-gray-700">
                              {subject.category === 'lecture' ? 'Лекція' : subject.category === 'lab' ? 'Лабораторна' : 'Практика'}
                            </span>
                          </td>
                          <td className="px-6 py-4">{subject.academic_year || '—'}</td>
                          <td className="px-6 py-4 text-center">
                            <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${subject.tasks_count > 0 ? 'bg-[#DEFF9A]/20 text-[#DEFF9A]' : 'bg-gray-800 text-gray-500'}`}>
                              {subject.tasks_count}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            {subject.nearest_deadline ? (
                              <span className={`text-xs px-2 py-1 rounded-md font-bold uppercase ${isUrgent ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'text-gray-400'}`}>
                                {new Date(subject.nearest_deadline).toLocaleDateString('uk-UA', {day: '2-digit', month: '2-digit', year: 'numeric'})}
                              </span>
                            ) : (
                              <span className="text-gray-600 italic">Немає</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>

      {isSubjectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm transition-all">
          <div className="bg-[#1a1a1a] border border-gray-800 rounded-3xl w-full max-w-lg p-8 relative shadow-2xl max-h-[90vh] overflow-y-auto">
            <button onClick={() => setIsSubjectModalOpen(false)} className="absolute top-6 right-6 text-gray-400 hover:text-white transition">✕</button>
            <h3 className="text-2xl font-bold text-white mb-6">Створити новий курс</h3>
            <form className="space-y-4" onSubmit={handleSubjectSubmit}>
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
              <div className="flex gap-4 pt-6 border-t border-gray-800">
                <button type="button" onClick={() => setIsSubjectModalOpen(false)} className="flex-1 text-gray-400 bg-gray-800 py-3 rounded-xl font-bold">Скасувати</button>
                <button type="submit" className="flex-1 bg-[#DEFF9A] text-black py-3 rounded-xl font-bold">Зберегти</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isTaskModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a1a1a] p-8 rounded-3xl border border-gray-800 w-full max-w-md">
            <h3 className="text-2xl font-bold text-white mb-6">Редагувати завдання</h3>
            <form onSubmit={handleTaskSubmit} className="space-y-4">
              <div><label className="text-sm text-gray-400">Назва</label><input type="text" value={taskForm.title} onChange={e => setTaskForm({...taskForm, title: e.target.value})} className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none focus:border-[#DEFF9A]" required /></div>
              <div><label className="text-sm text-gray-400">Опис (опціонально)</label><textarea value={taskForm.description} onChange={e => setTaskForm({...taskForm, description: e.target.value})} className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none" rows="2" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-sm text-gray-400">Тип</label><select value={taskForm.task_type} onChange={e => setTaskForm({...taskForm, task_type: e.target.value})} className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none"><option value="task">Завдання</option><option value="lab">Лабораторна</option><option value="exam">Екзамен</option></select></div>
                <div><label className="text-sm text-gray-400">Дедлайн</label><input type="date" value={taskForm.deadline} onChange={e => setTaskForm({...taskForm, deadline: e.target.value})} className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none" /></div>
              </div>
              <div><label className="text-sm text-gray-400">Пріоритет (Тег)</label><select value={taskForm.priority} onChange={e => setTaskForm({...taskForm, priority: e.target.value})} className="w-full bg-[#121212] border border-gray-800 text-white p-3 rounded-xl outline-none"><option value="low">Низький</option><option value="medium">Середній</option><option value="high">Високий (Important)</option></select></div>
              <div className="flex gap-4 pt-6">
                <button type="button" onClick={() => { handleDeleteTask(editingTaskId); }} className="px-4 text-red-400 bg-red-500/10 hover:bg-red-500/20 rounded-xl font-bold transition">Видалити</button>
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