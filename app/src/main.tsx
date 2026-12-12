import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { apiSupabase } from './api-supabase';
import './styles.css';
import './mg.css';

// Sin Supabase configurado, la app corre en modo demo (datos de prueba en este navegador).
// La demo (PGlite, ~400 KB) se baja solo en ese modo: con Supabase nunca se carga.
const cargarApi = import.meta.env.VITE_SUPABASE_URL ? Promise.resolve(apiSupabase) : import('./api-demo').then((m) => m.apiDemo);

void cargarApi.then((api) =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App api={api} />
    </StrictMode>,
  ),
);
