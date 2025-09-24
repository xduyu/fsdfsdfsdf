import React from 'react';
import Menucomponentr from './components/Menu.component.r';
import { useAuth } from '../context/AuthContext'; // ИМПОРТИРУЕМ ХУК
import './styles/buy.css';
import './styles/Account.css';

// ИЗМЕНЕНО: Словарь для красивого отображения рангов
const rankMap = {
  user: 'Стандартный доступ',
  support: 'Доступ сотрудника поддержки',
  admin: 'Доступ Администратора',
  ga_admin: 'Доступ Главного Администратора'
};

function Account() {
  // ИЗМЕНЕНО: Получаем все, что нужно, из контекста
  const { user, logout, isAuthLoading } = useAuth();

  // Экран загрузки, пока контекст проверяет пользователя
  if (isAuthLoading) {
    return <p>Загрузка данных аккаунта...</p>;
  }

  // Эта проверка на случай, если что-то пошло не так. ProtectedRoute уже защищает.
  if (!user) {
    return <p>Не удалось загрузить информацию. Пожалуйста, войдите снова.</p>;
  }

  // ИЗМЕНЕНО: Получаем описание ранга из словаря
  const rankDescription = rankMap[user.rank] || 'Неизвестный доступ';

  return (
    <div className="main__page">
      <Menucomponentr />
      <div className="rigthBlock">
        <div className="upsection">
          <div className="bannermpa">
            <h2 className='h2_IBB_BB'>
              {/* Данные берутся напрямую из user */}
              Добро пожаловать, <span className='username'>{user.name}</span>!
              <div className="balance-blockap">
                <p>Это страница управления вашим профилем.</p>
              </div>
            </h2>
          </div>
        </div>

        <div className="account__page">
          <h2>Аккаунт и настройки</h2>
          <div className="account-info">
            <p><b>Имя:</b> {user.name}</p>
            <p><b>Фамилия:</b> {user.surname}</p>
            <p><b>Уровень доступа:</b> {rankDescription}</p>
            {user.banned && (
              <div className="account-banned-status">
                <b>Статус блокировки:</b>
                <p className="banned-reason">Активен (за нарушение правил платформы)</p>
              </div>
            )}
          </div>

          <div className="account-actions">
            <button onClick={() => alert('Функционал смены пароля будет добавлен в будущем.')}>
              Изменить пароль
            </button>
            {/* ИЗМЕНЕНО: Используем функцию logout из контекста */}
            <button className="logout-button" onClick={logout}>
              Выйти из аккаунта
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Account;