import React, { useEffect, useState, useCallback } from 'react';
import Menucomponentr from './components/Menu.component.r';
import { useAuth } from '../context/AuthContext'; // ИМПОРТИРУЕМ ХУК
import './styles/News.css';

function News() {
  // ИЗМЕНЕНО: Получаем данные из контекста
  const { user, token } = useAuth();
  
  // Состояния для данных и UI
  const [news, setNews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Состояния для редактирования
  const [editingId, setEditingId] = useState(null);
  const [editedTitle, setEditedTitle] = useState('');
  const [editedContent, setEditedContent] = useState('');

  // Определяем, является ли пользователь админом, на основе данных из контекста
  const isAdmin = user?.rank === 'admin' || user?.rank === 'ga_admin';

  // Функция загрузки новостей (остается общедоступной)
  const loadNews = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await fetch('/news');
      if (!res.ok) throw new Error('Не удалось загрузить новости');
      const data = await res.json();
      setNews(data);
    } catch (err) {
      console.error('Ошибка загрузки новостей:', err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNews();
  }, [loadNews]);

  // ИЗМЕНЕНО: Защищенная функция удаления
  async function handleDelete(id) {
    if (!isAdmin || !token) return; // Доп. проверка
    if (!window.confirm('Вы уверены, что хотите удалить эту новость?')) return;
    
    try {
      const res = await fetch(`/deleteNews/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setNews(prev => prev.filter(item => item.id !== id));
      } else {
        const data = await res.json();
        alert(data.message || 'Ошибка удаления');
      }
    } catch (err) {
      console.error('Ошибка удаления:', err);
      alert('Ошибка сети при удалении');
    }
  }

  // Функции для управления редактированием
  function startEdit(newsItem) {
    setEditingId(newsItem.id);
    setEditedTitle(newsItem.title);
    setEditedContent(newsItem.content);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditedTitle('');
    setEditedContent('');
  }

  // ИЗМЕНЕНО: Защищенная функция отправки правок
  async function submitEdit(id) {
    if (!isAdmin || !token) return;
    
    try {
      const res = await fetch(`/editNews/${id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: editedTitle,
          content: editedContent
          // `editor` теперь определяется на бэкенде по токену
        }),
      });
      
      if (res.ok) {
        await loadNews(); // Перезагружаем новости, чтобы увидеть правки
        cancelEdit();
      } else {
        const data = await res.json();
        alert(data.message || 'Ошибка редактирования');
      }
    } catch (err) {
      console.error('Ошибка редактирования:', err);
      alert('Ошибка сети при редактировании');
    }
  }

  return (
    <div className="newsPage">
      <Menucomponentr />
      <div className="newsMainContent">
        <div className="newsBanner"></div>
        <h2 className="newsH2">Новости и обновления платформы</h2>
        <p className="newsP">Здесь вы можете найти последние новости и важные объявления.</p>

        <div className="newsInfo">
          {isLoading ? (
            <p>Загрузка новостей...</p>
          ) : error ? (
            <p className="error-message">{error}</p>
          ) : news.length > 0 ? (
            news.map((item) => (
              <div key={item.id} className="newsItem">
                {editingId === item.id ? (
                  <div className="editNewsForm">
                    <input
                      type="text"
                      value={editedTitle}
                      onChange={(e) => setEditedTitle(e.target.value)}
                      placeholder="Заголовок"
                    />
                    <textarea
                      value={editedContent}
                      onChange={(e) => setEditedContent(e.target.value)}
                      placeholder="Текст новости"
                      rows="10"
                    />
                    <button onClick={() => submitEdit(item.id)}>Сохранить</button>
                    <button onClick={cancelEdit} className="cancel-button">Отмена</button>
                  </div>
                ) : (
                  <>
                    <h3 className='newsTitle'>{item.title}</h3>
                    <p className='newsContent' dangerouslySetInnerHTML={{ __html: item.content.replace(/\n/g, '<br />') }} />
                    <small className='newsAuthor'>
                      Автор: {item.author}{' '}
                      {item.authorRank && (
                        <span className={`rankNewsAuthor ${item.authorRank}`}>
                          {item.authorRank === 'ga_admin' ? 'Главный администратор' : 'Администратор'}
                          {/* {item.authorRank !== ('ga_admin' || 'admin') ? 'undefind' } */}
                        </span>
                      )}
                      <br/>
                      <span className="news-date">Опубликовано: {new Date(item.createdAt).toLocaleString()}</span>
                      {item.editedAt && (
                        <span className="news-date edited"> | Отредактировано: {new Date(item.editedAt).toLocaleString()} ({item.editor})</span>
                      )}
                    </small>
                    {isAdmin && (
                      <div className="newsAdminButtons">
                        <button className='newsAdminButtonEdit' onClick={() => startEdit(item)}>Редактировать</button>
                        <button className='newsAdminButtonDelete' onClick={() => handleDelete(item.id)}>Удалить</button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))
          ) : (
            <p>Новостей пока нет.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default News;