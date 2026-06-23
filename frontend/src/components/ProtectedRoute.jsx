import { Navigate } from 'react-router-dom';

export default function ProtectedRoute({ children }) {
  // Checking if there is authorization token saved
  const token = localStorage.getItem('token');
  
  // If there is no token, redirecting to the login page
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  
  // If the IS token, allowing to show the page
  return children;
}