import React from 'react';
import { Link } from 'react-router-dom';
import { FiFacebook, FiTwitter, FiInstagram, FiLinkedin } from 'react-icons/fi';
import './styles/Footer.css'; // Создадим этот файл со стилями

const Footer = () => {
  return (
    <footer className="site-footer">
      <div className="footer-container">
        <div className="footer-about">
          <h3>eBank</h3>
          <p>
            Ваш надежный партнер в мире цифровых финансов. Управляйте своими счетами,
            инвестируйте в криптовалюты и получайте поддержку 24/7.
          </p>
        </div>

        <div className="footer-links">
          <h4>Быстрые ссылки</h4>
          <ul>
            <li><Link to="/account">Профиль</Link></li>
            <li><Link to="/cards">Операции</Link></li>
            <li><Link to="/cryptocurrency">Криптовалюта</Link></li>
            <li><Link to="/support">Поддержка</Link></li>
          </ul>
        </div>

        <div className="footer-legal">
          <h4>Информация</h4>
          <ul>
            <li><a href="#!">Условия использования</a></li>
            <li><a href="#!">Политика конфиденциальности</a></li>
            <li><a href="#!">О нас</a></li>
          </ul>
        </div>

        <div className="footer-social">
          <h4>Присоединяйтесь</h4>
          <div className="social-icons">
            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer"><FiFacebook /></a>
            <a href="https://twitter.com" target="_blank" rel="noopener noreferrer"><FiTwitter /></a>
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer"><FiInstagram /></a>
            <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer"><FiLinkedin /></a>
          </div>
        </div>
      </div>
      
      <div className="footer-bottom">
        <p>© {new Date().getFullYear()} eBank. Все права защищены.</p>
      </div>
    </footer>
  );
};

export default Footer;