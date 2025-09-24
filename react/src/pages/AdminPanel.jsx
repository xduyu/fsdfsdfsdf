import React, { useEffect, useState, useCallback } from 'react';
import Menucomponentr from './components/Menu.component.r';
import { useAuth } from '../context/AuthContext'; // ИМПОРТИРУЕМ ХУК
import './styles/adminpanel.css';

// --- ПОДКОМПОНЕНТ: Форма выдачи/снятия денег ---
const PayForm = ({ user, onAction, onCancel }) => {
  const { token } = useAuth();
  const [cards, setCards] = useState([]);
  const [isLoadingCards, setIsLoadingCards] = useState(true);
  const [payAmount, setPayAmount] = useState('');
  const [payCardId, setPayCardId] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    async function fetchCards() {
      try {
        // Загружаем карты только для этого конкретного пользователя
        const res = await fetch(`/getUserCards/${user.name}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        setCards(data.cards || []);
      } catch (e) {
        setMessage('Ошибка загрузки карт', e);
      } finally {
        setIsLoadingCards(false);
      }
    }
    fetchCards();
  }, [user.name, token]);
  
  const handleSubmit = (e, action) => {
    e.preventDefault();
    setMessage('');
    if (!payCardId || !payAmount || Number(payAmount) <= 0) {
      return setMessage('Выберите карту и введите сумму > 0');
    }
    // Вызываем функцию из родительского компонента
    onAction({ 
        action, 
        userId: user.id, 
        username: user.name, 
        cardId: payCardId, 
        amount: Number(payAmount)
    }).then(result => setMessage(result.message));
  };
  
  if (isLoadingCards) return <p>Загрузка карт...</p>;

  return (
    <div style={{ marginTop: 10, padding: 10, border: '1px solid #ccc' }}>
      <h6>Операции со счетом для {user.name}</h6>
      {cards.length === 0 ? <p>У пользователя нет карт.</p> : (
        <form>
          <select value={payCardId} onChange={e => setPayCardId(e.target.value)} required>
            <option value="" disabled>Выберите карту</option>
            {cards.map(card => (
              <option key={card.id} value={card.id}>
                {card.number} (Баланс: ${Number(card.balance).toFixed(2)})
              </option>
            ))}
          </select>
          <input
            type="number"
            placeholder="Сумма"
            value={payAmount}
            onChange={e => setPayAmount(e.target.value)}
            min="0.01" step="0.01" required
            style={{ marginLeft: 5 }}
          />
          <button type="button" onClick={(e) => handleSubmit(e, 'pay')} style={{ marginLeft: 5 }}>Выдать</button>
          {/* Добавим функцию снятия денег, если она понадобится */}
          {/* <button type="button" onClick={() => handleSubmit('remove')} style={{ marginLeft: 5 }}>Снять</button> */}
          <button type="button" onClick={onCancel} style={{ marginLeft: 5 }}>Отмена</button>
        </form>
      )}
      {message && <p style={{ fontSize: '12px', color: message.includes('успешно') ? 'green' : 'red' }}>{message}</p>}
    </div>
  );
};


// --- ПОДКОМПОНЕНТ: Строка в таблице пользователей ---
const UserRow = ({ user, currentUser, isSelected, onSelect, onAction }) => {
  const [showPayForm, setShowPayForm] = useState(false);

  const handleRankChange = (newRank) => {
    if (currentUser.id === user.id) return alert('Нельзя менять ранг самому себе');
    onAction({ action: 'changeRank', userId: user.id, rank: newRank });
  };
  
  const renderRankOptions = () => {
    if (user.id === currentUser.id) return <span>{user.rank}</span>;
    
    if (currentUser.rank === 'ga_admin') {
      return (
        <select value={user.rank} onChange={e => handleRankChange(e.target.value)}>
          <option value="user">User</option>
          <option value="support">Support</option>
          <option value="admin">Admin</option>
          <option value="ga_admin">GA_Admin</option>
        </select>
      );
    }
    
    if (currentUser.rank === 'admin' && user.rank !== 'admin' && user.rank !== 'ga_admin') {
      return (
        <select value={user.rank} onChange={e => handleRankChange(e.target.value)}>
          <option value="user">User</option>
          <option value="support">Support</option>
        </select>
      );
    }
    return <span>{user.rank}</span>;
  };

  return (
    <>
      <tr>
        <td><input type="checkbox" checked={isSelected} onChange={() => onSelect(user.id)} /></td>
        <td>{user.name}</td>
        <td>{user.email || '-'}</td>
        <td>{renderRankOptions()}</td>
        <td>{user.banned ? 'Да' : 'Нет'}</td>
        <td>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '-'}</td>
        <td>
          <button onClick={() => onAction({ action: user.banned ? 'unban' : 'ban', userId: user.id })}>
            {user.banned ? 'Разбанить' : 'Забанить'}
          </button>
          <button onClick={() => setShowPayForm(!showPayForm)}>
            {showPayForm ? 'Скрыть' : 'Счет'}
          </button>
        </td>
      </tr>
      {showPayForm && (
        <tr>
          <td colSpan="7">
            <PayForm user={user} onAction={onAction} onCancel={() => setShowPayForm(false)} />
          </td>
        </tr>
      )}
    </>
  );
};


// --- ОСНОВНОЙ КОМПОНЕНТ АДМИН-ПАНЕЛИ ---
function AdminPanel() {
  const { user: currentUser, token, isAuthLoading } = useAuth();
  
  const [userList, setUserList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUsers, setSelectedUsers] = useState([]);
  
  const [newsTitle, setNewsTitle] = useState('');
  const [newsContent, setNewsContent] = useState('');
  const [newsMessage, setNewsMessage] = useState('');

  const fetchUsers = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      const res = await fetch('/user-list', { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      setUserList(Array.isArray(data.message) ? data.message : []);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }, [token]);
  
  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // --- УНИВЕРСАЛЬНЫЙ ОБРАБОТЧИК ДЕЙСТВИЙ ---
  const handleAction = async (payload) => {
    const { action, userIds, userId, rank, username, cardId, amount } = payload;
    
    let idsToProcess = userIds || [userId];
    if (idsToProcess.length === 0) return;

    try {
      let endpoint = '';
      let body = {};
      let optimisticUpdate = (u) => u;

      switch(action) {
        case 'ban':
          endpoint = '/banUser'; body = { id: userId }; optimisticUpdate = (u) => ({ ...u, banned: true });
          break;
        case 'unban':
          endpoint = '/unbanUser'; body = { id: userId }; optimisticUpdate = (u) => ({ ...u, banned: false });
          break;
        case 'banSelected':
          await Promise.all(idsToProcess.map(id => handleAction({ action: 'ban', userId: id })));
          setSelectedUsers([]); return;
        case 'unbanSelected':
          await Promise.all(idsToProcess.map(id => handleAction({ action: 'unban', userId: id })));
          setSelectedUsers([]); return;
        case 'changeRank':
          endpoint = '/changeRank'; body = { id: userId, rank }; optimisticUpdate = (u) => ({ ...u, rank });
          break;
        case 'pay':
          { endpoint = '/adminPayToCard'; body = { username, cardId, amount };
          // Обновление баланса не делаем оптимистично, ждем ответа сервера
          const payRes = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify(body) });
          return await payRes.json(); }
        default:
          return;
      }
      
      const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify(body) });
      if(res.ok) {
        setUserList(prev => prev.map(u => u.id === userId ? optimisticUpdate(u) : u));
      } else {
        const errorData = await res.json();
        alert(`Ошибка: ${errorData.message}`);
      }
    } catch (e) {
      alert('Сетевая ошибка', e);
    }
  };

  const handleCreateNews = async (e) => {
    e.preventDefault();
    setNewsMessage('');
    if (!newsTitle.trim() || !newsContent.trim()) return setNewsMessage('Заголовок и содержание обязательны');

    try {
      const res = await fetch('/createNews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ title: newsTitle, content: newsContent })
      });
      const data = await res.json();
      if (res.ok) {
        setNewsMessage('Новость успешно опубликована!');
        setNewsTitle(''); setNewsContent('');
      } else {
        setNewsMessage(data.message || 'Ошибка публикации');
      }
    } catch (err) {
      setNewsMessage('Ошибка соединения', err);
    }
  };

  if (isAuthLoading) return <p>Проверка авторизации...</p>;
  if (!currentUser || (currentUser.rank !== 'admin' && currentUser.rank !== 'ga_admin')) return <p>Доступ запрещён</p>;

  const filteredUsers = userList.filter(u => 
    u.name && 
    u.name.toLowerCase().includes(searchTerm.toLowerCase())
  );


  return (
    <div className="contentS">
      <Menucomponentr />
      <div className="tableADMP">
        <h2>Админ-панель</h2>
        <input type="text" placeholder="Поиск по имени..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} style={{ marginBottom: 10, padding: 5, width: '100%' }} />

        {selectedUsers.length > 0 && (
          <div style={{ marginBottom: 10 }}>
            <button onClick={() => handleAction({ action: 'banSelected', userIds: selectedUsers })}>Забанить выбранных</button>
            <button onClick={() => handleAction({ action: 'unbanSelected', userIds: selectedUsers })}>Разбанить выбранных</button>
          </div>
        )}

        <table>
          <thead>
            <tr>
              <th><input type="checkbox" onChange={e => setSelectedUsers(e.target.checked ? filteredUsers.map(u => u.id) : [])} /></th>
              <th>Имя</th><th>Email</th><th>Ранг</th><th>Забанен</th><th>Дата рег.</th><th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? <tr><td colSpan="7">Загрузка пользователей...</td></tr> : 
            filteredUsers.map(user => (
              <UserRow key={user.id} user={user} currentUser={currentUser} isSelected={selectedUsers.includes(user.id)} onSelect={(id) => setSelectedUsers(p => p.includes(id) ? p.filter(i => i !== id) : [...p, id])} onAction={handleAction} />
            ))}
            {!isLoading && filteredUsers.length === 0 && (
              <tr><td colSpan="7">Пользователи не найдены</td></tr>
            )}
          </tbody>
        </table>

        <div style={{ margin: '30px 0' }}>
          <h3>Создать новость</h3>
          <form onSubmit={handleCreateNews} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input type="text" placeholder="Заголовок" value={newsTitle} onChange={e => setNewsTitle(e.target.value)} required />
            <textarea placeholder="Содержание новости" value={newsContent} onChange={e => setNewsContent(e.target.value)} rows={5} required />
            <button type="submit">Опубликовать</button>
            {newsMessage && <p>{newsMessage}</p>}
          </form>
        </div>
      </div>
    </div>
  );
}

export default AdminPanel;