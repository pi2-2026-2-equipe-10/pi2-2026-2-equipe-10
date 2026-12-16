import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Login } from './pages/Login';
import { MaterialsRegistration } from './pages/MaterialsRegistration';
import { MaterialsList } from './pages/MaterialsList';
import { ServicesList } from './pages/ServicesList';
import { BudgetsList } from './pages/BudgetsList';
import { BudgetCalculator } from './pages/BudgetCalculator';
import { PlanningWeekly } from './pages/PlanningWeekly';
import { ClientsList } from './pages/ClientsList';
import { Overview } from './pages/Overview';
import { ForbiddenPage } from './pages/ForbiddenPage';
import { EmployeesList } from './pages/EmployeesList';
import { OperationalCosts } from './pages/OperationalCosts';
import { ProtectedRoute } from './components/ProtectedRoute';
import { isAuthenticated } from './services/storage';

import './styles/dashboard.css';

function FallbackRedirect() {
  return <Navigate to={isAuthenticated() ? '/overview' : '/login'} replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rota Pública de Autenticação (Sistema Interno Dsilk) */}
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />

        {/* Rota Protegida de Acesso Restrito (403 Forbidden) */}
        <Route
          path="/forbidden"
          element={
            <ProtectedRoute>
              <ForbiddenPage />
            </ProtectedRoute>
          }
        />

        {/* Rotas Administrativas Protegidas (Redireciona Funcionário para /forbidden) */}
        <Route
          path="/employees"
          element={
            <ProtectedRoute allowedRoles={['ADMINISTRADOR']}>
              <EmployeesList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/costs"
          element={
            <ProtectedRoute allowedRoles={['ADMINISTRADOR']}>
              <OperationalCosts />
            </ProtectedRoute>
          }
        />

        {/* Rotas Protegidas */}
        <Route
          path="/overview"
          element={
            <ProtectedRoute>
              <Overview />
            </ProtectedRoute>
          }
        />
        <Route path="/dashboard" element={<Navigate to="/overview" replace />} />

        {/* Materiais & Estoque */}
        <Route
          path="/materials"
          element={
            <ProtectedRoute>
              <MaterialsList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/materials/new"
          element={
            <ProtectedRoute>
              <MaterialsRegistration />
            </ProtectedRoute>
          }
        />
        <Route
          path="/materials/edit/:id"
          element={
            <ProtectedRoute>
              <MaterialsRegistration />
            </ProtectedRoute>
          }
        />

        {/* Serviços & Composição */}
        <Route
          path="/services"
          element={
            <ProtectedRoute>
              <ServicesList />
            </ProtectedRoute>
          }
        />
        <Route path="/services/new" element={<Navigate to="/services" replace />} />

        {/* Orçamentos */}
        <Route
          path="/budgets"
          element={
            <ProtectedRoute>
              <BudgetsList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/budgets/new"
          element={
            <ProtectedRoute>
              <BudgetCalculator />
            </ProtectedRoute>
          }
        />

        {/* Planejamento Semanal */}
        <Route
          path="/planning"
          element={
            <ProtectedRoute>
              <PlanningWeekly />
            </ProtectedRoute>
          }
        />

        {/* Clientes */}
        <Route
          path="/clients"
          element={
            <ProtectedRoute>
              <ClientsList />
            </ProtectedRoute>
          }
        />

        {/* Fallback para rotas inexistentes */}
        <Route path="*" element={<FallbackRedirect />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
