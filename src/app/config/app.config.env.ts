export type ModoEntorno = 'auto' | 'local' | 'cloud';

/**
 * ============================================================================
 * SELECTOR DE ENTORNO DEL FRONTEND (LOCAL vs NUBE / RAILWAY)
 * ============================================================================
 * - 'auto'  : Si abres en localhost/127.0.0.1 usa LOCAL_BACKEND_URL;
 *             si abres desde Railway (*.up.railway.app) usa CLOUD_BACKEND_URL.
 * - 'local' : Fuerza siempre el backend local (http://localhost:3000).
 * - 'cloud' : Fuerza siempre el backend en Railway (incluso abriendo desde tu PC).
 */
export const APP_MODE: ModoEntorno = 'auto';

/** URL base del backend cuando trabajas en tu PC */
export const LOCAL_BACKEND_URL = 'http://localhost:3000';

/**
 * URL pública de tu backend (wsNova) desplegado en Railway.
 * Puedes cambiarla aquí o definir la variable BACKEND_URL en el servicio
 * de frontend en Railway (server.js la inyecta automáticamente).
 */
export const CLOUD_BACKEND_URL = 'https://novacuisine-production.up.railway.app';

function resolverBackendBaseUrl(): string {
  const win = typeof window !== 'undefined' ? (window as any) : undefined;

  // 1. Si se forzó un modo o URL desde Railway (variable BACKEND_URL en Railway) o localStorage
  const runtimeMode = (win?.__NOVA_ENV__?.APP_MODE || win?.localStorage?.getItem('NOVA_APP_MODE') || APP_MODE) as ModoEntorno;
  const runtimeCloudUrl = (
    win?.__NOVA_ENV__?.BACKEND_URL ||
    win?.localStorage?.getItem('NOVA_BACKEND_URL') ||
    CLOUD_BACKEND_URL
  ).replace(/\/+$/, '').replace(/\/api$/, '');

  const esHostLocal =
    Boolean(win) &&
    (win.location.hostname === 'localhost' || win.location.hostname === '127.0.0.1');

  if (runtimeMode === 'local') {
    return LOCAL_BACKEND_URL.replace(/\/+$/, '');
  }

  if (runtimeMode === 'cloud') {
    return runtimeCloudUrl;
  }

  // Modo 'auto'
  if (esHostLocal) {
    return LOCAL_BACKEND_URL.replace(/\/+$/, '');
  }

  // Si en Railway el frontend tiene configurado BACKEND_URL en server.js o CLOUD_BACKEND_URL:
  return runtimeCloudUrl;
}

const backendBaseUrl = resolverBackendBaseUrl();

export const APP_CONFIG = {
  mode: APP_MODE,
  backendUrl: backendBaseUrl,
  apiUrl: `${backendBaseUrl}/api`
};
