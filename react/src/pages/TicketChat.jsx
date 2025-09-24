import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Menucomponentr from './components/Menu.component.r';
import { useAuth } from '../context/AuthContext';
// ИЗМЕНЕНО: Разделяем импорты по правильным наборам
import { IoCloudDoneOutline, IoSend } from "react-icons/io5"; // IoIosSend заменена на более общую IoSend из io5
import { IoIosCloseCircleOutline } from "react-icons/io"; // А эта иконка импортируется из io
import './styles/buy.css';
import './styles/ticketChat.css';


function TicketChat() {
  const navigate = useNavigate();
  const { id } = useParams();
  
  const { user, token, isLoading: isAuthLoading } = useAuth();
  
  const [ticket, setTicket] = useState(null);
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchTicket = useCallback(async () => {
    if (!token || !id) return;
    
    setIsLoading(true);
    setError('');
    try {
      const res = await fetch(`/getTicketById/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) {
        if (res.status === 403) throw new Error('У вас нет доступа к этому тикету.');
        if (res.status === 404) throw new Error('Тикет не найден.');
        throw new Error('Ошибка при загрузке тикета.');
      }
      const data = await res.json();
      setTicket(data.ticket);
    } catch (e) {
      setError(e.message);
    } finally {
      setIsLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    fetchTicket();
  }, [fetchTicket]);

  async function handleSendMessage() {
    if (!message.trim() || !token) return;

    try {
      const res = await fetch('/addTicketMessage', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ticketId: Number(id),
          text: message.trim()
        })
      });

      if (res.ok) {
        const data = await res.json();
        setTicket(prev => ({
          ...prev,
          messages: [...(prev.messages || []), data.message]
        }));
        setMessage('');
      } else {
        const errorData = await res.json();
        alert(errorData.message || 'Не удалось отправить сообщение');
      }
    } catch (e) {
      console.error('Ошибка отправки сообщения:', e);
      alert('Ошибка соединения с сервером');
    }
  }

  function goBack() {
    navigate('/support');
  }

  if (isAuthLoading) {
    return <p>Проверка сессии...</p>;
  }

  if (isLoading) {
    return <p>Загрузка тикета...</p>;
  }

  if (error) {
    return (
      <div className="contentTC error-page">
        <Menucomponentr />
        <p>{error}</p>
        <button onClick={goBack}>Назад к списку</button>
      </div>
    );
  }

  if (!ticket) {
    return null;
  }
  
  const isBanned = user?.banned || false;
  const isTicketClosed = ticket.status === 'Closed' || ticket.status === 'Закрыт' || ticket.status === 'Rejected';
  const canWrite = !isTicketClosed && (!isBanned || (ticket.author === user.name));

  return (
    <div className="contentTC">
      <Menucomponentr />
      <div className="ticket-chat-wrapper">
        <div className="ticketIdSend">
          <h2>Обращение клиента #{ticket.id}</h2>
        </div>
        <div className="ticket-chat-header">
          <div className="ticket-info">
            <h2>{ticket.title}</h2>
            <p><b>Автор:</b> {ticket.author}</p>
            <p><b>ID-карты:</b> {ticket.deviceId ?? 'Не указан'}</p>
            <p>
              {isTicketClosed ? <b>🔴 Статус:</b> : ticket.status === 'Fast' ? <b>🟠 Статус:</b> : <b>🟢 Статус:</b>} {ticket.status}
            </p>
            <p><b>Дата:</b> {new Date(ticket.createdAt).toLocaleString()}</p>
            <button onClick={goBack}>Назад</button>
          </div>

          <div className="ticket-chat">
            <div className="chat-box">
              {(ticket.messages || []).map((msg, index) => {
                if (msg.type === 'system') {
                  return <div key={index} className="chat-msg system-message">{msg.text}</div>;
                }
                const isMyMessage = msg.sender === user.name;
                return (
                  <div key={index} className={`chat-msg ${isMyMessage ? 'user-right' : 'user-left'}`}>
                    <div className="msg-meta">
                      <span className="msg-sender">{isMyMessage ? 'Вы' : msg.sender}</span>
                      {msg.rank === 'ga_admin' && <span className="msg-rank admin">Главный Администратор</span>}
                      {msg.rank === 'admin' && <span className="msg-rank admin">Администратор</span>}
                      {msg.rank === 'support' && <span className="msg-rank support">Поддержка</span>}
                    </div>
                    <div className="msg-bubble">
                      <p className="msgText">{msg.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {!canWrite ? (
              <div className="ticket-closed">
                {isTicketClosed ? (
                  <>
                    <IoCloudDoneOutline className='icon-status' />
                    <p>Тикет закрыт. Дальнейшая переписка невозможна.</p>
                  </>
                ) : (
                  <>
                    <IoIosCloseCircleOutline className='icon-status' />
                    <p>Вы заблокированы и не можете писать в этот чат.</p>
                  </>
                )}
              </div>
            ) : (
              <div className="chat-input-wrapper">
                <div className="chat-input">
                  <input
                    className='inputMessage'
                    type="text"
                    placeholder="Введите сообщение..."
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
                  />
                </div>
                {/* Заменил IoIosSend на IoSend для консистентности с io5 */}
                <button onClick={handleSendMessage}><IoSend style={{height: '35px'}}/></button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default TicketChat;