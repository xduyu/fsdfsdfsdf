import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { FiHome, FiCreditCard, FiDollarSign, FiHelpCircle, FiPlusCircle, FiUser, FiShield, FiBookOpen } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext'; // ИМПОРТИРУЕМ НАШ ХУК
import '../styles/buy.css';
import './styles/menu.css';

function Menucomponentr() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();
  const totalBalance = useMemo(() => {
    if (!user?.cards?.length) {
      return 0;
    }
    return user.cards.reduce((acc, card) => acc + (Number(card.balance) || 0), 0);
  }, [user?.cards]);

  // Получаем данные прямо из объекта user. Если user еще не загружен, используем значения по-умолчанию.
  const username = user?.name || 'Guest';
  const rank = user?.rank || '';
  const isBanned = user?.banned || false;

  // Если пользователя нет (не авторизован), меню можно не показывать или показывать в урезанном виде.
  // В данном случае, ProtectedRoute в App.js не пустит на страницу, так что user всегда будет.
  if (!user) {
    return null; // или можно вернуть "заглушку"
  }

  return (
    <div className="leftBlock">
      <div className="lcontent">
        <div className="logo">
          <div className="logoimg">
            <h1>ebank</h1>
          </div>
          <div 
            className="burger" 
            onClick={() => setMenuOpen(!menuOpen)} 
            aria-label="Toggle menu" 
            role="button" 
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter') setMenuOpen(!menuOpen); }}
          >
            <div className={`line ${menuOpen ? 'open' : ''}`}></div>
            <div className={`line ${menuOpen ? 'open' : ''}`}></div>
            <div className={`line ${menuOpen ? 'open' : ''}`}></div>
          </div>
        </div>

        <div className={`select__block ${menuOpen ? 'open' : ''}`}>
          
          <div className="user-info-block">
            <div className="user-info" style={{paddingLeft: '15px'}}>
              <div className='user-username' style={{ fontFamily: 'Neue Machina Regular', fontWeight: 'bold', fontSize: '1.1rem', color: '#000000' }}>{username}</div>
              <div className='user-balance' style={{ fontFamily: 'Neue Machina Regular', fontSize: '1.2rem', color: '#949494', display: 'flex', opacity: 1 }}>{isBanned ? <span className='frozen'>FROZEN</span> : `$${totalBalance.toFixed(2)}`}</div>
            </div>
          </div>

          <div className="menu-section">
            <h3 className="menu-section-title">ОСНОВНОЕ</h3>
            <ul className="nav__list">
              <li><Link to="/main" className="nav__link" onClick={() => setMenuOpen(false)}><FiHome /> Главная</Link></li>
              <li><Link to="/cards" className="nav__link" onClick={() => setMenuOpen(false)}><FiCreditCard /> Операции</Link></li>
              <li><Link to="/cryptocurrency" className="nav__link" onClick={() => setMenuOpen(false)}><FiDollarSign /> Криптовалюта</Link></li>
            </ul>
          </div>

          <div className="menu-section">
            <h3 className="menu-section-title">ПОДДЕРЖКА</h3>
            <ul className="nav__list">
              <li><Link to="/support" className="nav__link" onClick={() => setMenuOpen(false)}><FiHelpCircle /> Поддержка</Link></li>
              <li><Link to="/create-ticket" className="nav__link" onClick={() => setMenuOpen(false)}><FiPlusCircle /> Создать тикет</Link></li>
            </ul>
          </div>

          <div className="menu-section">
            <h3 className="menu-section-title">АККАУНТ</h3>
            <ul className="nav__list">
              <li><Link to="/account" className="nav__link" onClick={() => setMenuOpen(false)}><FiUser /> Профиль</Link></li>
              <li><Link to="/my/news" className="nav__link" onClick={() => setMenuOpen(false)}><FiBookOpen /> Новости</Link></li>
              {(rank === 'admin' || rank === 'ga_admin') && (
                <li><Link to="/admin-panel-by-me" className="nav__link" onClick={() => setMenuOpen(false)}><FiShield /> Админ панель</Link></li>
              )}
            </ul>
          </div>

        </div>
      </div>
    </div>
  );
}

export default Menucomponentr;