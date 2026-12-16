import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { isAuthenticated, getAuthenticatedRole } from '../services/storage';

interface ProtectedRouteProps {
  children: React.ReactElement;
  allowedRoles?: Array<'ADMINISTRADOR' | 'FUNCIONARIO' | string>;
}

/**
 * Componente Guardião de Rotas (Frontend 1 & Frontend 3 - RBAC):
 * - Verifica presença e expiração do token JWT; redireciona para /login se inválido/expirado.
 * - Lê o perfil diretamente do payload do JWT e redireciona para /forbidden (403) se não autorizado.
 */
export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const location = useLocation();

  if (!isAuthenticated()) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const userRole = getAuthenticatedRole();
    const hasPermission = allowedRoles.some((role) => role.toUpperCase() === userRole);

    if (!hasPermission) {
      return <Navigate to="/forbidden" state={{ from: location }} replace />;
    }
  }

  return children;
};
