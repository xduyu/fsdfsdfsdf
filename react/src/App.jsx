import React, { useState } from 'react';
import { Routes, Route, useNavigate, Link, useLocation, Navigate } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion } from 'framer-motion';

// Импортируем наш AuthProvider и кастомный хук
import { AuthProvider, useAuth } from './context/AuthContext'; 

// Импорты всех ваших страниц
import Main from './pages/Main';
import Support from './pages/Support';
import Settings from './pages/Settings';
import Account from './pages/Account';
import Buy from './pages/Buy';
import CardInfo from './pages/CardInfo';
import TicketChat from './pages/TicketChat';
import AdminPanel from './pages/AdminPanel';
import Registration from './pages/Registration';
import Cards from './pages/Cards';
import News from './pages/News';
import CryptocurrencyP from './pages/Сryptocurrency';
import CryptoTradePage from './pages/CryptoTradePage';
import CreateTicket from './pages/CreateTicket';

import './App.css';

// --- КОМПОНЕНТ ДЛЯ СТРАНИЦЫ АВТОРИЗАЦИИ (РЕГИСТРАЦИЯ + ВХОД) ---
function AuthPage() {
  const navigate = useNavigate();
  const { login } = useAuth(); // <-- ПОЛУЧАЕМ ФУНКЦИЮ LOGIN ИЗ КОНТЕКСТА

  // Состояния для форм
  const [regName, setRegName] = useState('');
  const [regSurname, setRegSurname] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regMessage, setRegMessage] = useState('');

  const [loginName, setLoginName] = useState('');
  const [loginSurname, setLoginSurname] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginMessage, setLoginMessage] = useState('');

  // Функция регистрации (остается почти без изменений)
  async function handleRegister(e) {
    e.preventDefault();
    if (!regName || !regSurname || !regPassword) return setRegMessage('Заполните все поля');
    try {
      const res = await fetch('/createUser', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: regName, surname: regSurname, password: regPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        setRegMessage('Пользователь создан, теперь войдите');
        setRegName(''); setRegSurname(''); setRegPassword('');
      } else {
        setRegMessage(data.message || 'Ошибка регистрации');
      }
    } catch (error) {
      setRegMessage('Ошибка соединения с сервером', error);
    }
  }

  // ИЗМЕНЕНО: Функция входа теперь использует контекст
  async function handleLogin(e) {
    e.preventDefault();
    if (!loginName || !loginSurname || !loginPassword) return setLoginMessage('Заполните все поля');
    try {
      const res = await fetch('/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: loginName, surname: loginSurname, password: loginPassword }),
      });
      const data = await res.json();

      if (res.ok && data.accessToken) {
        // ИСПОЛЬЗУЕМ ФУНКЦИЮ ИЗ КОНТЕКСТА для обновления глобального состояния
        login(data.user, data.accessToken);
        navigate('/main'); // Перенаправляем на главную
      } else {
        setLoginMessage(data.message || 'Ошибка входа');
      }
    } catch (error) {
      setLoginMessage('Ошибка соединения с сервером', error);
    }
  }

  return (
    <>
      <h1 className='logoNameLo'>eBank</h1>
      <form className="reg" onSubmit={handleRegister}>
        <h2>Registration</h2>
        <div className="block">
          <input type="text" placeholder="Name" value={regName} onChange={(e) => setRegName(e.target.value)} />
          <input type="text" placeholder="Surname" value={regSurname} onChange={(e) => setRegSurname(e.target.value)} />
          <input type="password" placeholder="Password" value={regPassword} onChange={(e) => setRegPassword(e.target.value)} />
        </div>
        {regMessage && <p className="form-message">{regMessage}</p>}
        <button type="submit">Registration</button>
      </form>

      <form className="login" onSubmit={handleLogin}>
        <h2>Login</h2>
        <div className="blockLogin">
          <input type="text" placeholder="Name" value={loginName} onChange={(e) => setLoginName(e.target.value)} />
          <input type="text" placeholder="Surname" value={loginSurname} onChange={(e) => setLoginSurname(e.target.value)} />
          <input type="password" placeholder="Password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} />
          <Link to='/registration'>registration</Link>
        </div>
        {loginMessage && <p className="form-message error">{loginMessage}</p>}
        <button type="submit" className='btnLogin'>Login</button>
      </form>
    </>
  );
}


// --- УЛУЧШЕННЫЙ ЗАЩИТНИК МАРШРУТОВ ---
const ProtectedRoute = ({ children }) => {
  const { user, isLoading } = useAuth(); // <-- Получаем пользователя и статус загрузки из контекста

  if (isLoading) {
    return <div>Загрузка...</div>; // Показываем заглушку, пока идет проверка токена
  }

  if (!user) {
    // Если загрузка завершена и пользователя нет, перенаправляем на страницу входа
    return <Navigate to="/" replace />;
  }
  
  // Если все хорошо, показываем запрошенную страницу
  return children;
};


// --- ГЛАВНЫЙ КОМПОНЕНТ ПРИЛОЖЕНИЯ ---
function AppContent() {
  const location = useLocation();
  const { user } = useAuth(); // Получаем пользователя, чтобы решить, какую страницу показывать на '/'

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -30 }}
        transition={{ duration: 0.4 }}
      >
        <Routes location={location}>
          {/* Если пользователь не авторизован, на / показываем AuthPage. Если авторизован - перенаправляем на /main */}
          <Route path="/" element={!user ? <AuthPage /> : <Navigate to="/main" replace />} />
          
          {/* Все внутренние страницы обернуты в ProtectedRoute */}
          <Route path="/main" element={<ProtectedRoute><Main /></ProtectedRoute>} />
          <Route path="/support" element={<ProtectedRoute><Support /></ProtectedRoute>} />
          <Route path="/create-ticket" element={<ProtectedRoute><CreateTicket /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
          <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
          <Route path="/add" element={<ProtectedRoute><Buy /></ProtectedRoute>} />
          <Route path="/cards" element={<ProtectedRoute><Cards /></ProtectedRoute>} />
          <Route path="/my/news" element={<ProtectedRoute><News /></ProtectedRoute>} />
          <Route path="/cryptocurrency" element={<ProtectedRoute><CryptocurrencyP /></ProtectedRoute>} />
          <Route path="/trade/:cryptoId" element={<ProtectedRoute><CryptoTradePage /></ProtectedRoute>} />
          <Route path="/card/:id" element={<ProtectedRoute><CardInfo /></ProtectedRoute>} />
          <Route path="/ticket/:id" element={<ProtectedRoute><TicketChat /></ProtectedRoute>} />
          
          {/* Админ панель должна быть дополнительно защищена */}
          <Route path="/admin-panel-by-me" element={<ProtectedRoute><AdminPanel /></ProtectedRoute>} />

          {/* Отдельная страница регистрации, если нужна */}
          <Route path="/registration" element={<Registration />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

// Корневой компонент, который предоставляет контекст
function AnimatedApp() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default AnimatedApp;