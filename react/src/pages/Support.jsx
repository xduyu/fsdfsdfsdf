import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Menucomponentr from './components/Menu.component.r';
import { useAuth } from '../context/AuthContext'; // ИМПОРТИРУЕМ ХУК
import './styles/buy.css';
import './styles/support.css';

function Support() {
  // ИЗМЕНЕНО: Получаем все необходимое из контекста
  const { user, token, isLoading: isAuthLoading } = useAuth();
  
  // Состояния, специфичные для этой страницы
  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Состояния для редактирования
  const [editTicketId, setEditTicketId] = useState(null);
  const [editStatus, setEditStatus] = useState('');
  const [customStatus, setCustomStatus] = useState('');

  // ИЗМЕНЕНО: Загрузка тикетов по токену
  const fetchTickets = useCallback(async () => {
    if (!token) return;
    
    setIsLoading(true);
    setError('');
    try {
      const res = await fetch('/getTickets', { // Бэкенд сам определит, какие тикеты отдать
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) {
        throw new Error('Не удалось загрузить тикеты');
      }
      const data = await res.json();
      setTickets(data.tickets || []);
    } catch (err) {
      console.error('Ошибка загрузки тикетов:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  // ИЗМЕНЕНО: Сохранение статуса
  async function handleSaveStatus(id) {
    const finalStatus = editStatus === 'Custom' ? customStatus.trim() : editStatus;
    if (!finalStatus) {
      alert("Выберите или введите статус");
      return;
    }

    try {
      const res = await fetch('/updateTicket', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` // Добавляем токен
        },
        body: JSON.stringify({ id, status: finalStatus }) // username больше не нужен
      });

      const data = await res.json();
      if (res.ok) {
        // Обновляем список тикетов после успешного изменения
        fetchTickets();
        setEditTicketId(null);
        setEditStatus('');
        setCustomStatus('');
      } else {
        alert(data.message || 'Ошибка при обновлении статуса');
      }
    } catch (error) {
      alert('Ошибка соединения с сервером', error);
    }
  }

  // ИЗМЕНЕНО: Удаление тикета
  async function handleDeleteTicket(id) {
    if (!window.confirm('Вы уверены, что хотите удалить этот тикет навсегда?')) return;

    try {
      const res = await fetch('/deleteTicket', {
        method: 'POST', // Примечание: для удаления лучше использовать метод DELETE
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` // Добавляем токен
        },
        body: JSON.stringify({ id }) // username больше не нужен
      });
      const data = await res.json();
      if (res.ok) {
        setTickets(prev => prev.filter(t => t.id !== id));
      } else {
        alert(data.message || 'Ошибка при удалении тикета');
      }
    } catch (error) {
      alert('Ошибка соединения с сервером', error);
    }
  }

  // ИЗМЕНЕНО: Проверка загрузки из контекста
  if (isAuthLoading) {
    return <p>Проверка сессии...</p>;
  }

  const userRank = user?.rank || 'user'; // Ранг берется напрямую из контекста

  return (
    <div className="contentS">
      <Menucomponentr />
      <div className="support__page">
        <h2>Ваши обращения в поддержку</h2>
        <p>Здесь отображаются все ваши обращения. Чтобы создать новое, воспользуйтесь пунктом меню "Создать тикет".</p>
        
        {isLoading ? (
          <p>Загрузка тикетов...</p>
        ) : error ? (
          <p className="error-message">{error}</p>
        ) : (
          <div className="ticket__list">
            {tickets.length === 0 && <p>У вас пока нет обращений.</p>}
            {tickets.map(ticket => (
              <div key={ticket.id} className="ticket__item">
                <h3>{ticket.title}</h3>
                <p><b>Автор:</b> {ticket.author}</p>
                <p><b>ID-карты:</b> {ticket.deviceId || 'Не указан'}</p>
                <p>
                  {(ticket.status === 'Closed' || ticket.status === 'Закрыт' || ticket.status === 'Rejected' || ticket.status === 'Отклонен') ? <b>🔴 Статус:</b> :
                    ticket.status === 'Fast' ? <b>🟠 Статус:</b> :
                      <b>🟢 Статус:</b>} {ticket.status}
                </p>

                {editTicketId === ticket.id && (
                  <div className="edit-status-block">
                    <select
                      value={editStatus}
                      onChange={e => {
                        setEditStatus(e.target.value);
                        if (e.target.value !== 'Custom') setCustomStatus('');
                      }}
                    >
                      <option value="">-- Выберите статус --</option>
                      <option value="Open">Open</option>
                      <option value="Fast">Fast</option>
                      <option value="Closed">Closed</option>
                      <option value="Rejected">Rejected</option>
                      <option value="Custom">Другой...</option>
                    </select>

                    {editStatus === 'Custom' && (
                      <input
                        type="text"
                        placeholder="Введите свой статус"
                        value={customStatus}
                        onChange={e => setCustomStatus(e.target.value)}
                      />
                    )}
                    <button onClick={() => handleSaveStatus(ticket.id)}>Сохранить</button>
                    <button onClick={() => setEditTicketId(null)}>Отмена</button>
                  </div>
                )}

                <div className="ltct">
                  <Link to={`/ticket/${ticket.id}`}>Открыть переписку</Link>
                </div>

                <div className="adminBtns" style={{ display: 'flex', gap: '5px' }}>
                {(userRank === 'admin' || userRank === 'ga_admin' || userRank === 'support') && editTicketId !== ticket.id && (
                  <button className='editStatusAdminBtn' onClick={() => {
                    setEditTicketId(ticket.id);
                    setEditStatus(ticket.status);
                  }}>
                    Change status
                  </button>
                )}

                {(userRank === 'admin' || userRank === 'ga_admin') && (
                  <button className='delete-button' onClick={() => handleDeleteTicket(ticket.id)}>Удалить</button>
                )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Support;