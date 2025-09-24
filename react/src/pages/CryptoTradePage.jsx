import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import Menucomponentr from './components/Menu.component.r';
import './styles/buy.css';
import './styles/CryptoTradePage.css';

// Локальный маппинг баннеров по id монеты
const bannersMap = {
  eBa: 'https://images.vexels.com/media/users/3/142749/isolated/preview/1a69d982c9d6d078dcf687fdd6f47273-e-letter-origami-isotype.png',
  btc: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR8EE_wlHpP9PDYPRS3MRtfuywFItt8ND5zrg&s',
  eth: 'https://cryptologos.cc/logos/ethereum-eth-logo.png?v=024',
  bnb: 'https://cryptologos.cc/logos/binance-coin-bnb-logo.png?v=024',
  usdt: 'https://cryptologos.cc/logos/tether-usdt-logo.png?v=024',
  sol: 'https://cryptologos.cc/logos/solana-sol-logo.png?v=024',
  ada: 'https://cryptologos.cc/logos/cardano-ada-logo.png?v=024',
  xrp: 'https://cryptologos.cc/logos/xrp-xrp-logo.png?v=024',
  doge: 'https://cryptologos.cc/logos/dogecoin-doge-logo.png?v=024',
  dot: 'https://cryptologos.cc/logos/polkadot-new-dot-logo.png?v=024',
  avax: 'https://cryptologos.cc/logos/avalanche-avax-logo.png?v=024',
  shib: 'https://cryptologos.cc/logos/shiba-inu-shib-logo.png?v=024',
  ltc: 'https://cryptologos.cc/logos/litecoin-ltc-logo.png?v=024',
  trx: 'https://cryptologos.cc/logos/tron-trx-logo.png?v=024',
  uni: 'https://cryptologos.cc/logos/uniswap-uni-logo.png?v=024',
  link: 'https://cryptologos.cc/logos/chainlink-link-logo.png?v=024',
  matic: 'https://cryptologos.cc/logos/polygon-matic-logo.png?v=024',
  xlm: 'https://cryptologos.cc/logos/stellar-xlm-logo.png?v=024',
  near: 'https://cryptologos.cc/logos/near-protocol-near-logo.png?v=024',
  algo: 'https://cryptologos.cc/logos/algorand-algo-logo.png?v=024',
  icp: 'https://cryptologos.cc/logos/internet-computer-icp-logo.png?v=024',
  ftm: 'https://cryptologos.cc/logos/fantom-ftm-logo.png?v=024',
  sand: 'https://cryptologos.cc/logos/the-sandbox-sand-logo.png?v=024',
  mana: 'https://cryptologos.cc/logos/decentraland-mana-logo.png?v=024',
};

function CryptoTradePage() {
  const { cryptoId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  
  // ИЗМЕНЕНО: Проверяем токен
  const token = localStorage.getItem('accessToken');

  // Состояния для данных
  const [cryptoInfo, setCryptoInfo] = useState(location.state?.crypto || null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Состояния для формы
  const [isSellMode, setIsSellMode] = useState(false); // Теперь это состояние
  const [selectedCard, setSelectedCard] = useState('');
  const [cryptoAmount, setCryptoAmount] = useState('');
  const [totalPrice, setTotalPrice] = useState(0);

  // Константы
  const MIN_AMOUNT = 0.0001;

  // НОВАЯ ФУНКЦИЯ: Единая загрузка всех данных
  const fetchData = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    
    setLoading(true);
    try {
      // Загружаем данные о пользователе и список всех криптовалют параллельно
      const [userRes, cryptosRes] = await Promise.all([
        fetch('/get/me', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/cryptos')
      ]);

      if (!userRes.ok) throw new Error('Ошибка аутентификации. Попробуйте войти снова.');
      if (!cryptosRes.ok) throw new Error('Не удалось загрузить данные криптовалют.');

      const fetchedUserData = await userRes.json();
      const allCryptos = await cryptosRes.json();

      setUserData(fetchedUserData);
      
      // Находим информацию о текущей криптовалюте
      if (!cryptoInfo) {
        const foundCrypto = allCryptos.find(c => c.id === cryptoId);
        setCryptoInfo(foundCrypto);
      }
      
      // Устанавливаем карту по умолчанию, если есть
      if (fetchedUserData.cards && fetchedUserData.cards.length > 0) {
        setSelectedCard(fetchedUserData.cards[0].id);
      }

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, cryptoId, cryptoInfo]);
  
  // ИЗМЕНЕНО: Один главный useEffect
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Пересчет итоговой цены при изменении количества
  useEffect(() => {
    if (cryptoInfo && cryptoAmount && !isNaN(cryptoAmount) && cryptoInfo.price > 0) {
      setTotalPrice(parseFloat(cryptoAmount) * parseFloat(cryptoInfo.price));
    } else {
      setTotalPrice(0);
    }
  }, [cryptoAmount, cryptoInfo]);
  
  // ИЗМЕНЕНО: Обработка транзакции
  const handleTransaction = async () => {
    setMessage('');
    const amount = parseFloat(cryptoAmount);
    
    // Валидация
    if (!selectedCard) return setMessage('Ошибка: выберите карту');
    if (isNaN(amount) || amount < MIN_AMOUNT) return setMessage(`Ошибка: минимальное количество ${MIN_AMOUNT}`);

    const userCryptoAmount = userData?.cryptos?.find(c => c.cryptoId === cryptoId)?.amountCrypto || 0;
    if (isSellMode && amount > userCryptoAmount) return setMessage(`Ошибка: у вас недостаточно монет для продажи.`);

    const selectedCardBalance = userData?.cards?.find(c => c.id === selectedCard)?.balance || 0;
    if (!isSellMode && totalPrice > selectedCardBalance) return setMessage('Ошибка: недостаточно средств на выбранной карте.');


    const url = isSellMode ? '/sellCrypto' : '/buyCrypto';
    const body = {
      cardId: selectedCard,
      cryptoId: cryptoInfo.id,
      amountCrypto: amount,
    };

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` // Авторизация
        },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      setMessage(data.message); // Показываем сообщение от сервера

      if (res.ok) {
        setCryptoAmount(''); // Сбрасываем поле ввода
        await fetchData(); // Обновляем данные пользователя
      }
    } catch (error) {
      setMessage('Критическая ошибка: ' + error.message);
    }
  };

  // ИЗМЕНЕНО: Проверка токена
  if (!token) return <Navigate to="/" replace />;
  if (loading) return <div className="loading-screen"><Menucomponentr /><p>Загрузка...</p></div>;
  if (error) return <div className="error-screen"><Menucomponentr /><p>{error}</p></div>;
  if (!cryptoInfo) return <div className="error-screen"><Menucomponentr /><p>Криптовалюта не найдена.</p></div>;

  const isBanned = userData?.banned || false;
  const userCryptoAmount = userData?.cryptos?.find(c => c.cryptoId === cryptoId)?.amountCrypto || 0;

  return (
    <div className="contentCTP">
      <Menucomponentr />
      <div className="contentCTPC">
        <img
          src={bannersMap[cryptoInfo.id] || 'https://via.placeholder.com/800x200?text=No+Banner'}
          alt={`${cryptoInfo.name} banner`}
          className="crypto-banner-tcp"
        />
        
        {/* НОВЫЙ БЛОК: Переключатель режима */}
        <div className="trade-mode-switcher">
            <button 
                onClick={() => setIsSellMode(false)}
                className={!isSellMode ? 'active' : ''}
            >
                Купить
            </button>
            <button 
                onClick={() => setIsSellMode(true)}
                className={isSellMode ? 'active' : ''}
            >
                Продать
            </button>
        </div>

        <h2 className='ctcp-h2'>{isSellMode ? 'Продажа' : 'Покупка'} {cryptoInfo.name}</h2>
        <p className='ctcp-p'>Текущая цена: ${cryptoInfo.price.toFixed(6)}</p>

        {isBanned && <p className="banned-message">Ваш аккаунт заблокирован. Торговые операции недоступны.</p>}

        <div>
          <label className='ctcp-lcount'>Количество ({cryptoInfo.id.toUpperCase()}):</label><br />
          <input
            className='ctcp-input'
            type="number"
            value={cryptoAmount}
            onChange={(e) => setCryptoAmount(e.target.value)}
            min={MIN_AMOUNT}
            step="0.0001"
            placeholder="0.0000"
            disabled={isBanned}
          />
          <p className='ctcp-p'>У вас в наличии: {userCryptoAmount.toFixed(4)} {cryptoInfo.id.toUpperCase()}</p>
        </div>

        <p className='ctcp-p-total'>
          {isSellMode ? `Вы получите ≈ $${totalPrice.toFixed(2)}` : `К оплате ≈ $${totalPrice.toFixed(2)}`}
        </p>

        <div className='ctcp-card-selection'>
          <label className='ctcp-lcount'>Использовать карту:</label><br />
          {userData?.cards.length === 0 ? (
            <p>У вас нет карт для совершения операций.</p>
          ) : (
            <select 
              value={selectedCard}
              onChange={(e) => setSelectedCard(e.target.value)}
              disabled={isBanned}
              className="ctcp-card-select"
            >
              {userData.cards.map(card => (
                <option key={card.id} value={card.id}>
                  {card.number} (Баланс: ${Number(card.balance).toFixed(2)})
                </option>
              ))}
            </select>
          )}
        </div>
        
        {message && <p className="trade-message">{message}</p>}

        <button 
          className='ctcp-button' 
          onClick={handleTransaction}
          disabled={isBanned || !selectedCard || !cryptoAmount || cryptoAmount < MIN_AMOUNT}
        >
          {isSellMode ? 'Продать' : 'Купить'}
        </button>
        <button className='ctcp-button-cancel' onClick={() => navigate('/cryptocurrency')}>Назад</button>
      </div>
    </div>
  );
}

export default CryptoTradePage;