import React, { useState, useEffect, useCallback } from 'react';
import { Navigate } from 'react-router-dom';
import Menucomponentr from './components/Menu.component.r';
import './styles/Cards.css';

function Cards() {
  // ИЗМЕНЕНО: Проверяем токен
  const token = localStorage.getItem('accessToken');

  // Состояния для данных
  const [userCards, setUserCards] = useState([]);
  const [userLoans, setUserLoans] = useState([]);
  const [isBanned, setBanned] = useState(false);
  const [selectedCardId, setSelectedCardId] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  // Состояния для формы кредита
  const [loanAmount, setLoanAmount] = useState('');
  const [loanTerm, setLoanTerm] = useState('');
  
  // НОВАЯ ФУНКЦИЯ: Единая загрузка всех данных
  const fetchData = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    
    setLoading(true);
    try {
      const res = await fetch('/get/me', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!res.ok) {
        // Если токен невалидный, очищаем localStorage
        localStorage.clear();
        throw new Error('Ошибка аутентификации');
      }

      const data = await res.json();
      setUserCards(data.cards || []);
      setUserLoans(data.loans || []);
      setBanned(data.banned || false);

      // Устанавливаем выбранную карту по умолчанию, если она еще не выбрана
      if (data.cards && data.cards.length > 0 && !selectedCardId) {
        setSelectedCardId(data.cards[0].id);
      }
      
    } catch (error) {
      console.error('Ошибка при загрузке данных пользователя:', error);
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }, [token, selectedCardId]); // selectedCardId в зависимостях, чтобы не сбрасывать выбор

  // ИЗМЕНЕНО: Один useEffect для вызова fetchData
  useEffect(() => {
    fetchData();
  }, [fetchData]); // Зависимость от fetchData, которая обернута в useCallback

  // ИЗМЕНЕНО: Заказ новой карты
  async function orderNewCard() {
    if (!selectedCardId) {
      setMessage('Выберите карту для списания средств');
      return;
    }
    setMessage('');
    try {
      const res = await fetch('/orderNewCard', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ payFromCardId: selectedCardId, amount: 300 }) // username убран
      });
      const data = await res.json();
      setMessage(data.message || 'Произошла ошибка');
      if (res.ok) {
        await fetchData(); // Обновляем все данные
      }
    } catch (e) {
      setMessage('Ошибка сети или сервера', e);
    }
  }

  // ИЗМЕНЕНО: Взятие кредита
  async function takeLoan() {
    if (!selectedCardId || !loanAmount || !loanTerm) {
      setMessage('Заполните все поля для получения кредита');
      return;
    }
    setMessage('');
    try {
      const res = await fetch('/takeLoan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          // username убран
          cardId: selectedCardId,
          amount: loanAmount,
          termDays: loanTerm
        })
      });
      const data = await res.json();
      setMessage(data.message || 'Произошла ошибка');
      if (res.ok) {
        await fetchData(); // Обновляем все данные
        setLoanAmount(''); // Сбрасываем форму
        setLoanTerm('');
      }
    } catch (e) {
      setMessage('Ошибка соединения с сервером', e);
    }
  }

  // ИЗМЕНЕНО: Погашение кредита
  async function repayLoan(loanId) {
    if (!selectedCardId) {
      setMessage('Выберите карту для оплаты кредита');
      return;
    }
    setMessage('');
    try {
      const res = await fetch('/repayLoan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ loanId, cardId: selectedCardId }) // username убран
      });
      const data = await res.json();
      setMessage(data.message || 'Произошла ошибка');
      if (res.ok) {
        await fetchData(); // Обновляем все данные
      }
    } catch (e) {
      setMessage('Ошибка сети', e);
    }
  }

  // ИЗМЕНЕНО: Проверка токена для редиректа
  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (loading) {
    return <p>Загрузка карт и кредитов...</p>;
  }

  return (
    <div className="contentB">
      <Menucomponentr />
      {isBanned ? (
        <p className="banned">Ваш аккаунт заблокирован. Операции с картами и кредитами недоступны.</p>
      ) : (
        <div className="rigthBlock">
          <h2 className="rbnch2">Ваши карты и кредиты</h2>
          <p className="rbnc">Оформите новую карту или возьмите кредит прямо здесь — быстро и удобно.</p>

          {userCards.length === 0 ? (
            <p>У вас пока нет карт. Вы можете заказать первую бесплатно.</p>
          ) : (
            <ul>
              {userCards.map(card => (
                <li key={card.id}>
                  <label>
                    <input
                      type="radio"
                      name="cardSelection"
                      value={card.id}
                      checked={selectedCardId === card.id}
                      onChange={() => setSelectedCardId(card.id)}
                    />
                    {card.number} — Баланс: ${Number(card.balance).toFixed(2)}
                  </label>
                </li>
              ))}
            </ul>
          )}

          <button className="orderNewCard" onClick={orderNewCard}>Заказать новую карту за 300$</button>

          <div className="loan-section">
            <h3 className="takeLoan">Взять кредит</h3>
            <p className="takeLoanP">Если не вернуть вовремя — будет удержано 30% от суммы каждый день в течение 5 дней.</p>
            <input
              className="loanInput"
              type="number"
              placeholder="Сумма ($)"
              min="10"
              max="300000"
              step="10"
              value={loanAmount}
              onChange={e => setLoanAmount(Math.min(Number(e.target.value), 300000))}
              style={{ marginRight: 5 }}
            />
            <select className="loanSelect" value={loanTerm} onChange={e => setLoanTerm(e.target.value)}>
              <option value="">Выберите срок</option>
              <option value="3">3 дня</option>
              <option value="5">5 дней</option>
              <option value="7">7 дней</option>
              <option value="10">10 дней</option>
            </select>
            <button className="loanButton" onClick={takeLoan}>Взять кредит</button>
          </div>

          <div className="loan-list">
            <h3 className="takeLoan">Ваши кредиты</h3>
            {userLoans.length === 0 ? (
              <p>Активных кредитов нет.</p>
            ) : (
              <ul>
                {userLoans.map(loan => (
                  <li key={loan.loanId} className={loan.repaid ? 'repaid-loan' : 'active-loan'}>
                    Сумма: ${loan.amount} | Взят: {new Date(loan.takenAt).toLocaleDateString()} | Погасить до: {new Date(loan.dueDate).toLocaleDateString()} | 
                    Статус: {loan.repaid ? 'Оплачен' : 'Не оплачен'}
                    {!loan.repaid && (
                      <button
                        onClick={() => repayLoan(loan.loanId)}
                        style={{ marginLeft: 10 }}
                      >
                        Оплатить ({(loan.amount * 1.25).toFixed(2)}$)
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {message && <p className="message-box" style={{ marginTop: 20 }}>{message}</p>}
        </div>
      )}
    </div>
  )
}

export default Cards;