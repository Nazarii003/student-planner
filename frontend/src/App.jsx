import { BrowserRouter, Routes, Route } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import Home from './pages/Home';
import Calendar from './pages/Calendar';
import SubjectDetail from './pages/SubjectDetail';
import Login from './pages/Login';
import ProtectedRoute from './components/ProtectedRoute';

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#0f0f0f] font-sans selection:bg-[#DEFF9A] selection:text-black">
        <div className="max-w-6xl mx-auto p-6">
          <Routes>
            {/* Open Route */}
            <Route path="/login" element={<Login />} />

            {/* Protected Route */}
            <Route path="/" element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            } />
            
            <Route path="/subject/:id" element={
              <ProtectedRoute>
                <SubjectDetail />
              </ProtectedRoute>
            } />
            
            <Route path="/calendar" element={
              <ProtectedRoute>
                <Calendar />
              </ProtectedRoute>
            } />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}