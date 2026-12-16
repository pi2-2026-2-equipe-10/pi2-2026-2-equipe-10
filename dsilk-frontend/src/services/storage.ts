/**
 * Utilitários para persistência de sessão e tokens de autenticação (JWT)
 */

export const TOKEN_STORAGE_KEY = '@dsilk:token';
export const USER_STORAGE_KEY = '@dsilk:user';

export interface StoredUser {
  id?: number;
  nome: string;
  email?: string;
  perfil?: 'ADMINISTRADOR' | 'FUNCIONARIO' | string;
}

export const getToken = (): string | null => {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
};

export const setToken = (token: string): void => {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch (e) {
    console.error('Erro ao salvar token de autenticação:', e);
  }
};

export const removeToken = (): void => {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch (e) {
    console.error('Erro ao remover token:', e);
  }
};

export const getUser = (): StoredUser | null => {
  try {
    const data = localStorage.getItem(USER_STORAGE_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};

export const setUser = (user: StoredUser): void => {
  try {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } catch (e) {
    console.error('Erro ao salvar dados do usuário:', e);
  }
};

export const removeUser = (): void => {
  try {
    localStorage.removeItem(USER_STORAGE_KEY);
  } catch (e) {
    console.error('Erro ao remover dados do usuário:', e);
  }
};

export interface TokenPayload {
  id?: number;
  nome?: string;
  perfil?: string;
  exp?: number;
}

export const getTokenPayload = (): TokenPayload | null => {
  const token = getToken();
  if (!token) return null;
  try {
    const partes = token.split('.');
    if (partes.length !== 3) return null;
    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
    const json = decodeURIComponent(
      Array.from(atob(base64 + pad))
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join('')
    );
    return JSON.parse(json) as TokenPayload;
  } catch {
    return null;
  }
};

export const isTokenExpired = (): boolean => {
  const payload = getTokenPayload();
  if (!payload) return true;
  if (typeof payload.exp !== 'number') return false;
  return Date.now() >= payload.exp * 1000;
};

export const getAuthenticatedRole = (): string => {
  const payload = getTokenPayload();
  if (payload?.perfil) return payload.perfil.toUpperCase();
  const user = getUser();
  return (user?.perfil || 'FUNCIONARIO').toUpperCase();
};

export const clearSession = (): void => {
  removeToken();
  removeUser();
};

export const isAuthenticated = (): boolean => {
  const token = getToken();
  if (!token) return false;
  if (isTokenExpired()) {
    clearSession();
    return false;
  }
  return true;
};
