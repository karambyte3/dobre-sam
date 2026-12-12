import { createContext, useContext, useState } from 'react';
import { api, setToken } from './api.js';

const AuthContext = createContext(null);
const USER_KEY = 'dobre-sam-user';

function loadUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadUser);

  async function login(code) {
    const data = await api('/login', { method: 'POST', body: { code } });
    setToken(data.token);
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    } catch {
      // без хранилище входът важи до затваряне на страницата
    }
    setUser(data.user);
    return data.user;
  }

  function logout() {
    setToken(null);
    try {
      localStorage.removeItem(USER_KEY);
    } catch {
      // нищо за чистене
    }
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
