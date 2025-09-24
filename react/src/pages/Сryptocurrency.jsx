import React, { useEffect, useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import Menucomponentr from './components/Menu.component.r';
import './styles/Cryptocurrency.css';

// Словарь картинок криптовалют (остается без изменений)
const cryptoLogos = {
  btc: 'https://assets.coingecko.com/coins/images/1/large/bitcoin.png',
  eth: 'https://assets.coingecko.com/coins/images/279/large/ethereum.png',
  bnb: 'https://assets.coingecko.com/coins/images/825/large/binance-coin-logo.png',
  usdt: 'https://assets.coingecko.com/coins/images/325/large/Tether-logo.png',
  sol: 'https://assets.coingecko.com/coins/images/4128/large/solana.png',
  ada: 'https://assets.coingecko.com/coins/images/975/large/cardano.png',
  xrp: 'https://assets.coingecko.com/coins/images/44/large/xrp-symbol-white-128.png',
  doge: 'https://assets.coingecko.com/coins/images/5/large/dogecoin.png',
  dot: 'https://assets.coingecko.com/coins/images/12171/large/polkadot.png',
  avax: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS4h7zSafilvGpowXKLHQnfO-XmaE7hoEFKug&s',
  shib: 'https://assets.coingecko.com/coins/images/11939/large/shiba.png',
  ltc: 'https://assets.coingecko.com/coins/images/2/large/litecoin.png',
  trx: 'https://assets.coingecko.com/coins/images/1094/large/tron-logo.png',
  uni: 'https://assets.coingecko.com/coins/images/12504/large/uniswap-uni.png',
  link: 'https://assets.coingecko.com/coins/images/877/large/chainlink-new-logo.png',
  matic: 'https://assets.coingecko.com/coins/images/4713/large/matic-token-icon.png',
  xlm: 'https://assets.coingecko.com/coins/images/100/large/Stellar_symbol_black_RGB.png',
  near: 'https://assets.coingecko.com/coins/images/10365/large/near_icon.png',
  algo: 'https://algorandtechnologies.com/assets/media-kit/logos/logo-marks/png/algorand_logo_mark_black.png',
  icp: 'https://assets.coingecko.com/coins/images/14495/large/Internet_Computer_logo.png',
  ftm: 'https://assets.coingecko.com/coins/images/4001/large/Fantom.png',
  sand: 'https://assets.coingecko.com/coins/images/12129/large/sandbox_logo.jpg',
  mana: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS_g_PIv9zKSCJN5-PtYM3jxcwIrqFP0RPzlQ&s',
  eBa: 'https://images.vexels.com/media/users/3/142749/isolated/preview/1a69d982c9d6d078dcf687fdd6f47273-e-letter-origami-isotype.png'
};

function CryptocurrencyP() {
  const navigate = useNavigate();
  // ИЗМЕНЕНО: Проверяем наличие токена
  const token = localStorage.getItem('accessToken');

  const [cryptos, setCryptos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Функция для перехода на страницу торговли
  const startTrade = (crypto) => {
    // Просто переходим на страницу, передавая информацию о криптовалюте
    // Проверку на бан и возможность покупки/продажи будет делать сама страница торговли
    navigate(`/trade/${crypto.id}`, { state: { crypto } });
  };

  // ИЗМЕНЕНО: Один useEffect для загрузки списка криптовалют
  useEffect(() => {
    async function fetchCryptos() {
      // Маршрут /cryptos общедоступен, токен для него не нужен
      try {
        const cryptoRes = await fetch('/cryptos');
        if (!cryptoRes.ok) {
          throw new Error('Не удалось загрузить список криптовалют');
        }
        const cryptoData = await cryptoRes.json();
        
        // Преобразуем цены в числа для корректных расчетов
        const cryptosWithPrice = cryptoData.map(c => ({
          ...c,
          price: c.price ? parseFloat(c.price) : 0
        }));
        setCryptos(cryptosWithPrice);
        
      } catch (error) {
        console.error('Ошибка загрузки данных:', error);
        setError(error.message);
      } finally {
        setLoading(false);
      }
    }

    fetchCryptos();
  }, []); // Пустой массив зависимостей, так как загрузка нужна только один раз

  // ИЗМЕНЕНО: Проверка токена для редиректа
  if (!token) {
    return <Navigate to="/" replace />;
  }
  
  if (loading) {
    return (
      <div className="cryptoPage">
        <Menucomponentr />
        <p>Загрузка данных...</p>
      </div>
    );
  }

  if (error) {
     return (
      <div className="cryptoPage">
        <Menucomponentr />
        <p>Ошибка: {error}</p>
      </div>
    );
  }
  
  return (
    <div className="cryptoPage">
      <Menucomponentr />
      <div className="crypto-banner">
        <div className="crypto-content">
          <h1>Торговля криптовалютами</h1>
          <p className='ccP'>Выберите криптовалюту для перехода к торговле.</p>
          <div className="crypto-grid">
            {cryptos.map(c => (
            <div key={c.id} className="crypto-card">
              <div className="crypto-header">
                <h3>{c.name}</h3>
                <div className="crypto-logo">
                  <img src={cryptoLogos[c.id] || 'https://via.placeholder.com/80x80?text=?'} alt={c.name} />
                </div>
              </div>
              <p className="crypto-price">{c.price > 0 ? `$${c.price.toFixed(5)}` : 'Цена не указана'}</p>
              <div className="buttonscc">
                {/* Одна кнопка, ведущая на страницу торговли */}
                <button onClick={() => startTrade(c)} disabled={c.price === 0}>
                  Торговать
                </button>
              </div>
            </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default CryptocurrencyP;