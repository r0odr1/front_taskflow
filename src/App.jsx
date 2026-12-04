import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { useEffect } from 'react';

import AuthProvider from './context/AuthProvider.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import MainLayout from './components/layout/MainLayout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ProjectsPage from './pages/ProjectsPage.jsx';
import ProjectDetailPage from './pages/ProjectDetailPage.jsx';
import TasksPage from './pages/TasksPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import TaskDetailPage from './pages/TaskDetailPage.jsx';
import AdminRoute from './routes/AdminRoute.jsx';
import AdminUsersPage from './pages/AdminUsersPage.jsx';

const pages = [
  ['/calendario', 'Calendario', 'Consulta las fechas de tus actividades.'],
  ['/equipo', 'Equipo', 'Consulta los miembros de tus proyectos.'],
  ['/mensajes', 'Mensajes', 'Comunicación de TaskFlow.'],
  ['/ajustes', 'Ajustes', 'Preferencias de la aplicación.'],
];

const routeTitles = {
  '/login': 'Iniciar sesión',
  '/dashboard': 'Dashboard',
  '/proyectos': 'Proyectos',
  '/tareas': 'Mis tareas',
  '/calendario': 'Calendario',
  '/equipo': 'Equipo',
  '/mensajes': 'Mensajes',
  '/perfil': 'Mi perfil',
  '/ajustes': 'Ajustes',
  '/admin/usuarios': 'Administración de usuarios',
};

function DocumentTitle() {
  const { pathname } = useLocation();

  useEffect(() => {
    const pageTitle = /^\/proyectos\/\d+$/.test(pathname)
      ? 'Detalle de proyecto'
      : /^\/tareas\/\d+$/.test(pathname)
        ? 'Detalle de tarea'
        : routeTitles[pathname];
    document.title = pageTitle
      ? `TaskFlow | ${pageTitle}`
      : 'TaskFlow';
  }, [pathname]);

  return null;
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <DocumentTitle />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          
          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              <Route element={<AdminRoute />}>
                <Route path="/admin/usuarios" element={<AdminUsersPage />} />
              </Route>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/proyectos" element={<ProjectsPage />} />
              <Route path="/proyectos/:id" element={<ProjectDetailPage />} />
              <Route path="/tareas" element={<TasksPage />} />
              <Route path="/tareas/:id" element={<TaskDetailPage />} />
              <Route path="/perfil" element={<ProfilePage />} />

              {pages.map(([path, title, description]) => (
                <Route
                  key={path}
                  path={path}
                  element={
                    <PlaceholderPage
                      title={title}
                      description={description}
                    />
                  }
                />
              ))}
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;