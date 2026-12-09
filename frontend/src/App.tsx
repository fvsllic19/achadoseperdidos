import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AdminRoute from './components/AdminRoute';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import AcessoNegadoPage from './pages/AcessoNegadoPage';
import LoginPage from './pages/LoginPage';
import ObjetoFormPage from './pages/ObjetoFormPage';
import ObjetosListPage from './pages/ObjetosListPage';
import RegisterPage from './pages/RegisterPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/cadastro" element={<RegisterPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/objetos" element={<ObjetosListPage />} />
            <Route path="/acesso-negado" element={<AcessoNegadoPage />} />
          </Route>

          <Route element={<AdminRoute />}>
            <Route path="/objetos/novo" element={<ObjetoFormPage />} />
            <Route path="/objetos/:id/editar" element={<ObjetoFormPage />} />
          </Route>

          <Route path="/" element={<Navigate to="/objetos" replace />} />
          <Route path="*" element={<Navigate to="/objetos" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
