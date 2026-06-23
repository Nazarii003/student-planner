import { Link, Outlet } from 'react-router-dom';

export default function MainLayout() {
  return (
    // Головний контейнер на весь екран (flexbox)
    <div className="flex h-screen bg-[#121212] text-white font-sans">
      
      <aside className="w-64 bg-[#1a1a1a] border-r border-gray-800 flex flex-col">
        <div className="p-6">
          <h2 className="text-2xl font-bold text-white">
            Student <span className="text-[#DEFF9A]">Planner</span>
          </h2>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          {/* Компонент Link працює як <a>, але не перезавантажує сторінку */}
          <Link to="/" className="block px-4 py-3 rounded-lg hover:bg-gray-800 transition">
             Головна
          </Link>
          
          <Link to="/calendar" className="block px-4 py-3 rounded-lg hover:bg-gray-800 transition">
             Календар
          </Link>
        </nav>
      </aside>

      {/* ----- Головна Область контенту ----- */}
      <main className="flex-1 overflow-y-auto p-10">
        {/* <Outlet /> – динамічне вікно, куди React підставляє сторінки в залежності від URL */}
        <Outlet />
      </main>
      
    </div>
  );
}