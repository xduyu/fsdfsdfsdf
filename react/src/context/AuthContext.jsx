/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useState, useEffect, useCallback, useContext, useMemo } from 'react';

// 1. Создаем сам контекст
const AuthContext = createContext(null);

// 2. Создаем "Провайдер" - компонент, который будет хранить и "раздавать" состояние
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('accessToken'));
  const [isLoading, setIsLoading] = useState(true);

  // Функция для загрузки данных пользователя по токену
  const fetchUserData = useCallback(async (authToken) => {
    if (!authToken) {
      setIsLoading(false);
      setUser(null);
      return;
    }
    
    try {
      const res = await fetch('/get/me', {
        headers: { 'Authorization': `Bearer ${authToken}` },
      });
      if (res.ok) {
        const userData = await res.json();
        setUser(userData);
      } else {
        // Если токен невалидный, "разлогиниваем" пользователя
        logout();
      }
    } catch (error) {
      console.error("Не удалось загрузить данные пользователя:", error);
      logout();
    } finally {
      setIsLoading(false);
    }
  }, []);
  
  // Этот useEffect сработает один раз при загрузке приложения, чтобы проверить, есть ли валидный токен
  useEffect(() => {
    fetchUserData(token);
  }, [token, fetchUserData]);

  const login = (userData, accessToken) => {
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('name', userData.name);
    localStorage.setItem('rank', userData.rank);
    setToken(accessToken);
    setUser(userData);
  };

  const logout = () => {
    localStorage.clear();
    setToken(null);
    setUser(null);
  };
  
  // Функция для принудительного обновления данных пользователя (например, после транзакции)
  const refreshUserData = () => {
    if (token) {
      fetchUserData(token);
    }
  }

  // Создаем объект-значение, который будет доступен всем дочерним компонентам
  const value = useMemo(() => ({
    user,
    token,
    isLoading,
    login,
    logout,
    refreshUserData
  }), [user, token, isLoading]);

  return (
    <AuthContext.Provider value={value}>
      {!isLoading && children}
    </AuthContext.Provider>
  );
};

// 3. Создаем кастомный хук для удобного доступа к контексту из любого компонента
export const useAuth = () => {
  return useContext(AuthContext);
};