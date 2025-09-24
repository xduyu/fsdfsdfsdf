import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Menucomponentr from './components/Menu.component.r';
import { useAuth } from '../context/AuthContext'; // ИМПОРТИРУЕМ НАШ ХУК
import './styles/buy.css';
import './styles/main.css';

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


function Main() {
  // ИЗМЕНЕНО: Получаем все данные и функции из контекста
  const { user, token, isLoading: isAuthLoading, refreshUserData } = useAuth();

  // Состояния, специфичные только для этой страницы
  const [transactions, setTransactions] = useState([]);
  const [isTransactionsLoading, setTransactionsLoading] = useState(true);

  // Состояния для формы перевода
  const [transferCardId, setTransferCardId] = useState(null);
  const [transferTo, setTransferTo] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferMessage, setTransferMessage] = useState('');

  // ИЗМЕНЕНО: Все данные пользователя теперь просто извлекаются из объекта user
  const username = user?.name || '';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const userCards = user?.cards || [];
  const isBanned = user?.banned || false;
  const userCryptos = user?.cryptos || [];

  // ИЗМЕНЕНО: Баланс вычисляется через useMemo для производительности
  const totalBalance = useMemo(() => {
    if (!userCards.length) return 0;
    return userCards.reduce((acc, card) => acc + (Number(card.balance) || 0), 0);
  }, [userCards]);

  // ИЗМЕНЕНО: Оставили только загрузку транзакций, которая уникальна для этой страницы
  const fetchTransactions = useCallback(async () => {
    if (!token) return;

    setTransactionsLoading(true);
    try {
      const res = await fetch('/my-transactions', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setTransactions(data);
      } else {
        console.error("Не удалось загрузить транзакции");
      }
    } catch (error) {
      console.error("Ошибка при загрузке транзакций:", error);
    } finally {
      setTransactionsLoading(false);
    }
  }, [token]);
  
  useEffect(() => {
    // Загружаем транзакции только если пользователь авторизован
    if (user) {
        fetchTransactions();
    }
  }, [user, fetchTransactions]);


  // ИЗМЕНЕНО: Функция перевода теперь использует refreshUserData из контекста
  async function handleTransfer(e) {
    e.preventDefault();
    setTransferMessage('');

    if (!transferCardId || !transferTo.trim() || !transferAmount || Number(transferAmount) <= 0) {
      setTransferMessage('Пожалуйста, заполните все поля корректно.');
      return;
    }

    const body = {
      fromCardId: transferCardId,
      toCardNumber: transferTo.trim(),
      amount: Number(transferAmount),
    };

    try {
      const res = await fetch('/transfer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (res.ok) {
        setTransferMessage('Перевод успешно выполнен');
        setTransferCardId(null);
        setTransferTo('');
        setTransferAmount('');
        // ОБНОВЛЯЕМ ДАННЫЕ:
        refreshUserData();      // 1. Обновляем глобальные данные (баланс)
        fetchTransactions();    // 2. Обновляем локальные данные (транзакции)
      } else {
        setTransferMessage(data.message || 'Ошибка при переводе');
      }
    } catch (err) {
      setTransferMessage('Ошибка при соединении с сервером', err);
    }
  }

  // ИЗМЕНЕНО: Теперь мы ждем, пока AuthContext закончит свою проверку
  if (isAuthLoading) {
    return <p>Проверка сессии...</p>;
  }
  
  return (
    <div className="main__page">
      <Menucomponentr />
      <div className="rigthBlock">
        <div className="upsection">
          <div className="banner">
            <h2 className='h2_IBB_BB'>
              <div className="infoBannerBlock">
                {/* Эта строка теперь всегда будет работать, так как мы ждем загрузки user */}
                Здравствуйте, <span className='username'>{username}</span>!
                <div className="balance-block">
                  <p>Общий баланс: {isBanned ? <span className='frozen'>FROZEN</span> : `$${totalBalance.toFixed(2)}`}</p>
                  <p className='info-user-main'>В данном разделе вы можете посмотреть список ваших карт.</p>
                </div>
              </div>
              <div className="bannedblock">
                {isBanned && <span className='banned'>BANNED</span>}
              </div>
            </h2>
          </div>
        </div>
        {isBanned ? (
          <div className='banned_mfw'>Доступ к операциям заблокирован.</div>
        ) : (
          <>
            {userCards.length === 0 ? (
              <p>У вас пока нет карт.</p>
            ) : (
              <ul className='mfw'>
                {userCards.map((card) => (
                  <li key={card.id} className='card-item'>
                    <p>Номер карты: {card.number}</p>
                    <p>Баланс: ${Number(card.balance).toFixed(2)}</p>
                    <button onClick={() => setTransferCardId(card.id)}>Перевести с этой карты</button>
                  </li>
                ))}
              </ul>
            )}

            {transferCardId && (
              <form onSubmit={handleTransfer} className="transfer-form">
                {/* ИСПРАВЛЕНО: Теперь мы находим карту по ID и отображаем последние 4 цифры ее номера, а не ID. Добавлен optional chaining (?) для безопасности. */}
                <h4>
                  Перевод с карты: ...{
                    userCards.find(card => card.id === transferCardId)?.number.slice(-4)
                  }
                </h4>
                <input type="text" placeholder="Номер карты получателя" value={transferTo} onChange={(e) => setTransferTo(e.target.value)} required />
                <input type="number" placeholder="Сумма перевода" value={transferAmount} onChange={(e) => setTransferAmount(e.target.value)} required min="0.01" step="0.01" />
                <button type="submit">Отправить перевод</button>
                <button type="button" onClick={() => setTransferCardId(null)}>Отмена</button>
                {transferMessage && <p className="transfer-message">{transferMessage}</p>}
              </form>
            )}

            <div className="transactions-block">
              <div className="transaction-history">
                <h3>История переводов:</h3>
                {isTransactionsLoading ? (
                  <p>Загрузка истории...</p>
                ) : transactions.length === 0 ? (
                  <p>История переводов пуста</p>
                ) : (
                  <div>
                    {transactions.slice(0, 5).map(t => ( // Показываем последние 5 транзакций для краткости
                      <div key={t.id} className="transaction-item">
                        <div><b>От:</b> {t.fromUsername} ({t.fromCardNumber})</div>
                        <div><b>Кому:</b> {t.toUsername} ({t.toCardNumber})</div>
                        <div><b>Сумма:</b> ${Number(t.amount).toFixed(2)}</div>
                        <div><b>Дата:</b> {new Date(t.timestamp).toLocaleString()}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="crypto">
                <div className="crypto-block">
                  <h3>Ваши криптоактивы:</h3>
                  {userCryptos.length === 0 ? (
                    <p>Нет криптовалют</p>
                  ) : (
                    <div className="blockCryptoItems">
                      {userCryptos.map(c => (
                        <Link to={`/trade/${c.cryptoId}`} key={c.cryptoId}>
                          <div className="crypto-item">
                            <div className="crypto-background" style={{ backgroundImage: `url(${cryptoLogos[c.cryptoId] || ''})` }} />
                            <div className="crypto-label">{c.cryptoId.toUpperCase()}</div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default Main;