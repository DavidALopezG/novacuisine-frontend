const esLocal =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const APP_CONFIG = {
  // En tu PC usa directamente http://localhost:3000/api
  // Si abres desde celular / Cloudflare, usa el proxy (/api -> http://localhost:3000/api)
  apiUrl: esLocal ? 'http://localhost:3000/api' : '/api'
};

