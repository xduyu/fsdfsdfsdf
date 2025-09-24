// src/pages/AuthPage.jsx
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../AuthContext'; // Путь к твоему AuthContext.jsx
import apiClient from '../apiClient'; // Путь к твоему apiClient.js
import './styles/AuthPage.css'; // Создай этот CSS файл для стилей

function AuthPage() {
  const [loginName, setLoginName] = useState('');
  const [loginSurname, setLoginSurname] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [regName, setRegName] = useState('');
  const [regSurname, setRegSurname] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');
  const [regLoading, setRegLoading] = useState(false);

  const navigate = useNavigate();
  const { login: authLogin, isAuthenticated } = useAuth(); // login из контекста

  // Если уже авторизован, перенаправляем
  if (isAuthenticated) {
    navigate('/main'); // Или на другую главную страницу после логина
    return null;
  }

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    const result = await authLogin(loginName, loginSurname, loginPassword);
    setLoginLoading(false);

    if (result.success) {
      navigate('/main'); // Перенаправляем на главную после успешного входа
    } else {
      setLoginError(result.message || 'Ошибка входа.');
    }
  };

  const handleRegistration = async (e) => {
    e.preventDefault();
    setRegError('');
    setRegSuccess('');
    setRegLoading(true);
    if (!regName || !regSurname || !regPassword) {
      setRegError('Заполните все поля для регистрации.');
      setRegLoading(false);
      return;
    }

    try {
      // Используем apiClient для регистрации
      const response = await apiClient.post('/createUser', {
        name: regName,
        surname: regSurname,
        password: regPassword,
      });
      setRegLoading(false);
      if (response.status === 201 || response.data.message === "Пользователь создан") {
        setRegSuccess('Пользователь успешно создан! Теперь вы можете войти.');
        // Очистить поля формы регистрации
        setRegName('');
        setRegSurname('');
        setRegPassword('');
      } else {
        setRegError(response.data.message || 'Ошибка при создании пользователя.');
      }
    } catch (err) {
      setRegLoading(false);
      setRegError(err.response?.data?.message || 'Серверная ошибка при регистрации.');
    }
  };


  return (
    <div className="auth-page-container">
      <h1>eBank</h1>
      <div className="auth-forms-wrapper">
        <div className="auth-form-section registration-section">
          <h2>Регистрация</h2>
          <form onSubmit={handleRegistration}>
            <input type="text" value={regName} onChange={(e) => setRegName(e.target.value)} placeholder="Имя" required />
            <input type="text" value={regSurname} onChange={(e) => setRegSurname(e.target.value)} placeholder="Фамилия" required />
            <input type="password" value={regPassword} onChange={(e) => setRegPassword(e.target.value)} placeholder="Пароль" required />
            <button type="submit" disabled={regLoading}>{regLoading ? 'Регистрация...' : 'Зарегистрироваться'}</button>
            {regError && <p className="error-message">{regError}</p>}
            {regSuccess && <p className="success-message">{regSuccess}</p>}
          </form>
        </div>

        <div className="auth-form-section login-section">
          <h2>Вход</h2>
          <form onSubmit={handleLogin}>
            <input type="text" value={loginName} onChange={(e) => setLoginName(e.target.value)} placeholder="Имя" required />
            <input type="text" value={loginSurname} onChange={(e) => setLoginSurname(e.target.value)} placeholder="Фамилия" required />
            <input type="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} placeholder="Пароль" required />
            <button type="submit" disabled={loginLoading}>{loginLoading ? 'Вход...' : 'Войти'}</button>
            {loginError && <p className="error-message">{loginError}</p>}
          </form>
        </div>
      </div>
       {/* <Link to="/legacy-registration" className='regLinkLog'>Старая регистрация (если нужна)</Link> */}
    </div>
  );
}

export default AuthPage;