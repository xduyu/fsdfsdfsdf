import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Menucomponentr from './components/Menu.component.r';
import { useAuth } from '../context/AuthContext'; // ИМПОРТИРУЕМ ХУК
import './styles/CreateTicket.css';

function CreateTicket() {
  const navigate = useNavigate();
  
  // ИЗМЕНЕНО: Получаем токен и данные пользователя из контекста
  const { user, token, isAuthLoading } = useAuth();
  
  const [ticketData, setTicketData] = useState({ title: '', text: '', deviceId: '' });
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');

  async function handleCreateTicket(e) {
    e.preventDefault();
    if (!ticketData.title.trim() || !ticketData.text.trim()) {
      setMessage('Заголовок и описание обязательны для заполнения.');
      return;
    }

    setIsLoading(true);
    setMessage('');

    try {
      // ИЗМЕНЕНО: Запрос теперь авторизован
      const res = await fetch('/createTicket', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` // Добавляем токен
        },
        // ИЗМЕНЕНО: author больше не отправляется
        body: JSON.stringify({
          title: ticketData.title.trim(),
          text: ticketData.text.trim(),
          deviceId: ticketData.deviceId.trim()
        })
      });

      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || "Ошибка при создании тикета");
      }

      // В случае успеха показываем сообщение и перенаправляем
      setMessage('Тикет успешно создан! Вы будете перенаправлены...');
      setTimeout(() => {
        navigate('/support');
      }, 2000); // Задержка в 2 секунды

    } catch (err) {
      console.error('Ошибка:', err);
      setMessage(err.message);
      setIsLoading(false);
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setTicketData(prev => ({ ...prev, [name]: value }));
  };
  
  // Если пользователь забанен и это не тикет-апелляция (логика для апелляции может быть добавлена здесь)
  if (user?.banned) {
    // Можно создать специальную форму для апелляции, если нужно.
    // Пока просто покажем сообщение.
    return (
        <div className="contentS">
            <Menucomponentr />
            <div className="support__pageTicket">
                <h2>Создание тикета недоступно</h2>
                <p>Ваш аккаунт заблокирован. Вы можете создать тикет только для обжалования бана.</p>
                {/* Здесь могла бы быть форма для апелляции */}
            </div>
        </div>
    )
  }

  if (isAuthLoading) {
    return <p>Проверка сессии...</p>;
  }

  return (
    <div className="contentS">
      <Menucomponentr />
      <div className="support__pageTicket">
        <h2>Создать новое обращение</h2>
        <p className='pSp'>Если у вас возникли проблемы, сообщите нам! Наши агенты поддержки постараются помочь как можно быстрее.</p>
        <form onSubmit={handleCreateTicket} className="ticket__form">
          <input
            type="text"
            name="title" // Добавляем name для удобства
            placeholder="Заголовок (например, 'Проблема с переводом')"
            value={ticketData.title}
            maxLength={20}
            onChange={handleInputChange}
            required
          />
          <input
            type="text"
            name="deviceId" // Добавляем name
            placeholder="Номер карты (если применимо)"
            maxLength={20}
            value={ticketData.deviceId}
            onChange={handleInputChange}
          />
          <textarea
            name="text" // Добавляем name
            minLength={15}
            placeholder="Подробно опишите вашу проблему..."
            value={ticketData.text}
            onChange={handleInputChange}
            required
          />
          {message && <p className="form-message">{message}</p>}
          <button type="submit" disabled={isLoading}>
            {isLoading ? 'Отправка...' : 'Создать тикет'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default CreateTicket;