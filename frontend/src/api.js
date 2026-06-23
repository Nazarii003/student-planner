export async function apiFetch(endpoint, options = {}) {
  // Retrieving a token from the browser's memory
  const token = localStorage.getItem('token');
  
  // Basic headings
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  // If the token exists, adding it to the headers
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Backend request
  const response = await fetch(`http://localhost:8000${endpoint}`, {
    ...options,
    headers,
  });

  // If the token is expired (401), clear memory
  if (response.status === 401) {
    localStorage.removeItem('token');
    window.location.href = '/login';
  }

  return response;
}