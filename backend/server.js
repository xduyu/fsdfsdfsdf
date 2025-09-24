const express = require('express')
const cors = require('cors')
const fs = require('fs')
const cron = require('node-cron')
const fetch = require('node-fetch')
const { v4: uuidv4 } = require('uuid');
const jwt = require('jsonwebtoken'); // <-- ДОБАВЛЕНО

const app = express()
const port = 1337

// !!! ВАЖНО: В реальном приложении этот ключ должен храниться в переменных окружения (.env)
// и быть гораздо сложнее. Не храните его в коде в продакшене!
const JWT_SECRET = 'russia_tmn_school40From8V__fb8yh0eqrgby138vqb7918v1yb791219byc13c3171y37c33rc3y9180ryb1937y913f1by149fy8b91y23b4f9b81234f091ybf24ybfgby13bgf21b8y4fb8y912&8yb9fby89314b8fy81bffb012bfy8128byf';

app.use(cors())
app.use(express.json())
app.use(express.static('../client/react/dist'))
// app.use(express.static('../client/electron'))

// --- Загрузка и сохранение данных (без изменений) ---
let users = JSON.parse(fs.readFileSync('users.json'))
let transactions = JSON.parse(fs.readFileSync('transactions.json'))

function loadNews() {
  try {
    return JSON.parse(fs.readFileSync('news.json', 'utf-8'))
  } catch (e) {
    return []
  }
}
function saveNews(news) {
  fs.writeFileSync('news.json', JSON.stringify(news, null, 2))
}

// Функция для загрузки тикетов из файла
function loadTickets() {
  try {
    return JSON.parse(fs.readFileSync('tickets.json', 'utf-8'));
  } catch (e) {
    // Если файл не существует или пуст, возвращаем пустой массив
    return [];
  }
}

// Функция для сохранения тикетов в файл
function saveTickets(tickets) {
  fs.writeFileSync('tickets.json', JSON.stringify(tickets, null, 2));
}

function loadCryptos() {
  try {
    return JSON.parse(fs.readFileSync('cryptos.json', 'utf-8'))
  } catch (e) {
    return []
  }
}
function saveCryptos(data) {
  fs.writeFileSync('cryptos.json', JSON.stringify(data, null, 2))
}
function saveTransactions() {
  fs.writeFileSync('transactions.json', JSON.stringify(transactions, null, 2))
}
function loadUsers() {
  return JSON.parse(fs.readFileSync('users.json', 'utf-8'))
}
function loadCards() {
  return JSON.parse(fs.readFileSync('cards_list.json', 'utf-8'))
}
function loadAdminLogs() {
  try {
    return JSON.parse(fs.readFileSync('admin_logs.json', 'utf-8'));
  } catch (e) {
    return [];
  }
}
function saveAdminLogs(logs) {
  fs.writeFileSync('admin_logs.json', JSON.stringify(logs, null, 2));
}
function saveUsers(users) {
  fs.writeFileSync('users.json', JSON.stringify(users, null, 2))
}

// --- НОВЫЙ МИДЛВАР ДЛЯ АУТЕНТИФИКАЦИИ ---
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (token == null) {
    return res.sendStatus(401); // Unauthorized, если токена нет
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.sendStatus(403); // Forbidden, если токен невалидный
    }
    req.user = user; // Сохраняем данные пользователя из токена в req
    next();
  });
};

// --- НОВЫЙ МИДЛВАР ДЛЯ ПРОВЕРКИ РОЛЕЙ ---
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.rank)) {
      return res.status(403).json({ message: 'Недостаточно прав для выполнения операции' });
    }
    next();
  };
};


cron.schedule('0 0 * * *', async () => {
  try {
    const res = await fetch('http://localhost:5500/checkLoans', {
      method: 'POST'
    })
    const data = await res.json()
    console.log('[AUTO-CHECK] Кредиты проверены:', data.message)
  } catch (err) {
    console.error('[AUTO-CHECK] Ошибка при проверке кредитов:', err)
  }
})

// --- ОБЩЕДОСТУПНЫЕ МАРШРУТЫ ---
app.post('/createUser', (req, res) => {
  const { name, surname, password } = req.body;
  
  if (!name || !surname || !password) {
    return res.status(400).json({ message: "Все поля (имя, фамилия, пароль) обязательны для заполнения." });
  }

  const users = loadUsers();

  // ИСПРАВЛЕННАЯ И ЗАЩИЩЕННАЯ ПРОВЕРКА
  const existingUser = users.find(u => 
    u && u.name && u.name.toLowerCase() === name.toLowerCase() &&
    u.surname && u.surname.toLowerCase() === surname.toLowerCase()
  );

  if (existingUser) {
    return res.status(409).json({ message: "Пользователь с таким именем и фамилией уже существует." });
  }

  // ... остальная логика создания пользователя ...
  const rank = 'user';
  const id = uuidv4();
  const defaultCard = {
    id: uuidv4(),
    number: `CARD-${Math.floor(100000 + Math.random() * 900000)}`,
    balance: 1000
  };
  const newUser = { 
    id, 
    name, 
    surname, 
    password,
    cards: [defaultCard],
    rank, 
    banned: false,
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  saveUsers(users);
  
  res.status(201).json({ message: "Пользователь успешно создан", user: newUser });
});
app.post('/login', (req, res) => {
    const {name, surname, password} = req.body
    const readUser = JSON.parse(fs.readFileSync('users.json'))

    const findUser = readUser.find(u => u.name === name && u.surname === surname)
    if (!findUser) {
        return res.status(401).json({ message: 'Пользователь не найден' })
    }

    if(findUser.password !== password){
        return res.status(401).json({ message: 'Неверный пароль' })
    }
    
    // --- ИЗМЕНЕНО: Создаем JWT токен ---
    const userPayload = {
      id: findUser.id,
      name: findUser.name,
      surname: findUser.surname,
      rank: findUser.rank
    };

    const accessToken = jwt.sign(userPayload, JWT_SECRET, { expiresIn: '1d' });

    res.json({ 
        message: "Успешный вход",
        accessToken, // Отправляем токен на клиент
        user: {
          name: findUser.name,
          surname: findUser.surname,
          rank: findUser.rank
        }
    });
})

app.get('/news', (req, res) => {
  const news = loadNews()
  res.json(news)
})
app.get('/news/:id', (req, res) => {
  const news = loadNews()
  const item = news.find(n => n.id === req.params.id)
  if (!item) return res.status(404).json({ message: 'Новость не найдена' })
  res.json(item)
})

app.get('/cryptos', (req, res) => {
  const cryptos = loadCryptos()
  res.json(cryptos)
})

// --- ЗАЩИЩЕННЫЕ МАРШРУТЫ (ТРЕБУЮТ ТОКЕН) ---

// Получение данных текущего пользователя
app.get('/get/me', authenticateToken, (req, res) => {
  const users = loadUsers();
  // req.user.id взят из токена, это безопасно
  const user = users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  // Не отправляем пароль
  const { password, ...userWithoutPassword } = user;
  res.json(userWithoutPassword);
});

// Получение карт текущего пользователя
app.get('/my-cards', authenticateToken, (req, res) => {
  const users = loadUsers();
  const user = users.find(u => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ message: 'Пользователь не найден' });
  }
  res.json({ cards: user.cards });
});

// Заказ новой карты
app.post('/orderNewCard', authenticateToken, (req, res) => {
  const { payFromCardId, amount } = req.body
  const username = req.user.name; // <-- ИЗМЕНЕНО: Имя из токена

  if (!payFromCardId || !amount) {
    return res.status(400).json({ message: 'Недостаточно данных' })
  }

  const users = loadUsers();
  const user = users.find(u => u.name === username)

  if (!user) return res.status(404).json({ message: 'Пользователь не найден' })
  
  const payCard = user.cards.find(c => c.id === payFromCardId)
  if (!payCard) return res.status(404).json({ message: 'Карта для оплаты не найдена' })

  if (payCard.balance < amount) return res.status(400).json({ message: 'Недостаточно средств на выбранной карте' })

  payCard.balance -= amount

  const newCard = {
    id: uuidv4(),
    number: `CARD-${Math.floor(100000 + Math.random() * 900000)}`,
    balance: 0
  }
  user.cards.push(newCard)
  saveUsers(users)
  res.json({ message: 'Новая карта заказана успешно', newCard })
})

// Перевод средств
app.post('/transfer', authenticateToken, (req, res) => {
  const { fromCardId, toCardNumber, amount } = req.body;
  const fromUsername = req.user.name; // <-- ИЗМЕНЕНО: Имя из токена

  if (!fromCardId || !toCardNumber || !amount) {
    return res.status(400).json({ message: 'Недостаточно данных' });
  }

  const amountNum = Number(amount);
  if (isNaN(amountNum) || amountNum <= 0) {
    return res.status(400).json({ message: 'Некорректная сумма' });
  }

  const users = loadUsers();
  const sender = users.find(u => u.name === fromUsername);
  if (!sender) return res.status(400).json({ message: 'Отправитель не найден' });
  
  const fromCard = sender.cards.find(c => c.id === fromCardId);
  if (!fromCard) return res.status(400).json({ message: 'Карта отправителя не найдена' });
  if (sender.banned) return res.status(403).json({ message: 'Отправитель заблокирован' });

  // ИСПРАВЛЕНО: Добавлена проверка `u.cards &&` для предотвращения сбоя сервера,
  // если у какого-либо пользователя отсутствует массив карт.
  const receiverUser = users.find(u => u.cards && u.cards.some(c => c.number === toCardNumber));
  if (!receiverUser) return res.status(400).json({ message: 'Карта получателя не найдена' });

  const toCard = receiverUser.cards.find(c => c.number === toCardNumber);

  if (fromCard.balance < amountNum) return res.status(400).json({ message: 'Недостаточно средств' });

  fromCard.balance -= amountNum;
  toCard.balance += amountNum;

  saveUsers(users);

  const newTransaction = {
    id: uuidv4(),
    fromUsername,
    fromCardNumber: fromCard.number,
    toUsername: receiverUser.name,
    toCardNumber: toCard.number,
    amount: amountNum,
    timestamp: new Date().toISOString()
  };
  transactions.unshift(newTransaction);
  saveTransactions();

  res.json({ message: 'Перевод выполнен успешно' });
});


// Получение истории транзакций
app.get('/my-transactions', authenticateToken, (req, res) => {
  const username = req.user.name; // <-- ИЗМЕНЕНО: Имя из токена
  const userTransactions = transactions.filter(t => t.fromUsername === username || t.toUsername === username)
  res.json(userTransactions)
})

// --- Тикеты ---
app.post('/createTicket', authenticateToken, (req, res) => {
  const { title, deviceId, text } = req.body;
  const author = req.user.name; // <-- ИЗМЕНЕНО: Имя из токена

  const users = loadUsers();
  const user = users.find(u => u.name === author);

  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.banned) {
    const tickets = JSON.parse(fs.readFileSync('tickets.json', 'utf-8'));
    const appealTickets = tickets.filter(t => t.author === author && t.title === 'Appeal Ban');
  
    if (appealTickets.length >= 1) {
    return res.status(403).json({ error: 'You are banned and already have an appeal ticket' });
    }
  }

  const tickets = JSON.parse(fs.readFileSync('tickets.json', 'utf-8'));
  const maxId = tickets.length > 0 ? Math.max(...tickets.map(t => t.id)) : 0;

  const newTicket = {
    id: maxId + 1,
    author,
    title,
    status: "Open",
    deviceId,
    createdAt: new Date().toISOString(),
    messages: []
  };

  if (text && text.trim()) {
    newTicket.messages.push({
      sender: author,
      text: text.trim(),
      time: new Date().toISOString()
    });
  }

  tickets.unshift(newTicket);
  fs.writeFileSync('tickets.json', JSON.stringify(tickets, null, 2));

  res.json({ message: "Тикет создан", ticket: newTicket });
});

app.get('/getTickets', authenticateToken, (req, res) => {
  const username = req.user.name;
  const rank = req.user.rank;
  const tickets = JSON.parse(fs.readFileSync('tickets.json', 'utf-8'));

  if (rank === 'admin' || rank === 'support' || rank === 'ga_admin') {
    return res.json({ tickets }); // Админы и саппорт видят всё
  } else {
    const userTickets = tickets.filter(t => t.author === username);
    return res.json({ tickets: userTickets }); // Пользователь видит только свои
  }
});

app.get('/getTicketById/:id', authenticateToken, (req, res) => {
    const id = Number(req.params.id)
    const tickets = JSON.parse(fs.readFileSync('tickets.json', 'utf8'))
    const ticket = tickets.find(t => t.id === id)
    if (!ticket) return res.status(404).json({ message: 'Не найден' })

    // Пользователь может смотреть только свои тикеты, админы/саппорты - любые
    if (req.user.rank === 'user' && ticket.author !== req.user.name) {
        return res.status(403).json({ message: "Нет прав для просмотра этого тикета" });
    }

    res.json({ ticket })
})

app.post('/addTicketMessage', authenticateToken, (req, res) => {
  const { ticketId, text } = req.body;
  const sender = req.user.name; // <-- ИЗМЕНЕНО

  if (!ticketId || !text || !text.trim()) {
    return res.status(400).json({ message: 'Недостаточно данных' });
  }

  const users = loadUsers();
  const tickets = JSON.parse(fs.readFileSync('tickets.json', 'utf8'));

  const user = users.find(u => u.name === sender);
  if (!user) return res.status(404).json({ message: 'Пользователь не найден' });

  const ticket = tickets.find(t => t.id === ticketId);
  if (!ticket) return res.status(404).json({ message: 'Тикет не найден' });

  // Проверка прав на доступ к тикету
  const isAdminOrSupport = ['admin', 'ga_admin', 'support'].includes(req.user.rank);
  if (ticket.author !== sender && !isAdminOrSupport) {
      return res.status(403).json({ message: 'Вы не можете писать в этот тикет' });
  }

  if (user.banned && ticket.author !== sender) {
    return res.status(403).json({ message: 'Вы заблокированы и не можете писать в этот тикет' });
  }

  if ((ticket.status === 'Closed' || ticket.status === 'Закрыт') && !isAdminOrSupport) {
    return res.status(403).json({ message: 'Тикет закрыт' });
  }

  const message = {
    sender,
    text: text.trim(),
    time: new Date().toISOString(),
    rank: req.user.rank
  };

  ticket.messages.push(message);
  fs.writeFileSync('tickets.json', JSON.stringify(tickets, null, 2));
  res.json({ message });
});


// --- Криптовалюты ---
app.post('/buyCrypto', authenticateToken, (req, res) => {
  const { cardId, cryptoId, amountCrypto } = req.body
  const username = req.user.name; // <-- ИЗМЕНЕНО

  if (!cardId || !cryptoId || !amountCrypto || amountCrypto <= 0) {
    return res.status(400).json({ message: 'Некорректные данные' })
  }

  const users = loadUsers()
  const cryptos = loadCryptos()
  const user = users.find(u => u.name === username)
  if (!user) return res.status(404).json({ message: 'Пользователь не найден' })

  const card = user.cards.find(c => c.id === cardId)
  if (!card) return res.status(404).json({ message: 'Карта не найдена' })

  const crypto = cryptos.find(c => c.id === cryptoId)
  if (!crypto) return res.status(404).json({ message: 'Криптовалюта не найдена' })
  if (!crypto.price) return res.status(400).json({ message: 'Цена криптовалюты не установлена' })
  
  const totalUsd = amountCrypto * crypto.price
  if (card.balance < totalUsd) return res.status(400).json({ message: 'Недостаточно средств' })

  card.balance -= totalUsd
  user.cryptos = user.cryptos || []
  const existingCrypto = user.cryptos.find(c => c.cryptoId === cryptoId)
  if (existingCrypto) {
    existingCrypto.amountCrypto += amountCrypto
  } else {
    user.cryptos.push({ cryptoId, cryptoName: crypto.name, amountCrypto })
  }
  saveUsers(users)
  res.json({ message: 'Криптовалюта куплена успешно' })
})

app.post('/sellCrypto', authenticateToken, (req, res) => {
  const { cardId, cryptoId, amountCrypto } = req.body;
  const username = req.user.name; // <-- ИЗМЕНЕНО

  if (!cardId || !cryptoId || !amountCrypto || amountCrypto <= 0) {
    return res.status(400).json({ message: 'Некорректные данные' });
  }

  const users = loadUsers();    
  const cryptos = loadCryptos();
  const user = users.find(u => u.name === username);
  if (!user) return res.status(404).json({ message: 'Пользователь не найден' });
  
  const card = user.cards.find(c => c.id === cardId);
  if (!card) return res.status(404).json({ message: 'Карта не найдена' });
  
  const crypto = cryptos.find(c => c.id === cryptoId);
  if (!crypto) return res.status(404).json({ message: 'Криптовалюта не найдена' });

  user.cryptos = user.cryptos || [];
  const userCrypto = user.cryptos.find(c => c.cryptoId === cryptoId);
  if (!userCrypto || userCrypto.amountCrypto < amountCrypto) {
    return res.status(400).json({ message: 'Недостаточно криптовалюты для продажи' });
  }
  const amountUsd = amountCrypto * crypto.price;
  card.balance += amountUsd;
  userCrypto.amountCrypto -= amountCrypto;
  if (userCrypto.amountCrypto <= 0) {
    user.cryptos = user.cryptos.filter(c => c.cryptoId !== cryptoId);
  }
  saveUsers(users);
  res.json({ message: 'Криптовалюта успешно продана' });
});


// --- Кредиты ---
app.post('/takeLoan', authenticateToken, (req, res) => {
  const { cardId, amount, termDays } = req.body;
  const username = req.user.name; // <-- ИЗМЕНЕНО

  if (!cardId || !amount || !termDays) {
    return res.status(400).json({ message: 'Недостаточно данных' });
  }

  const users = loadUsers();
  const user = users.find(u => u.name === username);
  if (!user) return res.status(404).json({ message: 'Пользователь не найден' });
  
  const card = user.cards.find(c => c.id === cardId);
  if (!card) return res.status(404).json({ message: 'Карта не найдена' });

  user.loans = user.loans || [];
  const activeLoansCount = user.loans.filter(loan => !loan.repaid).length;
  if (activeLoansCount >= 3) {
    return res.status(403).json({ message: 'Можно взять не более 3 активных кредитов' });
  }
  const amountNum = Number(amount);
  if (isNaN(amountNum) || amountNum <= 0 || amountNum > 300000) {
    return res.status(400).json({ message: 'Сумма некорректна' });
  }

  card.balance += amountNum;
  const now = new Date();
  const dueDate = new Date(now.getTime() + termDays * 24 * 60 * 60 * 1000);
  const newLoan = {
    loanId: uuidv4(),
    cardId,
    amount: amountNum,
    takenAt: now.toISOString(),
    dueDate: dueDate.toISOString(),
    repaid: false,
    penaltyApplied: false,
    penaltyCount: 0
  };
  user.loans.unshift(newLoan);
  saveUsers(users);
  res.json({ message: 'Кредит успешно выдан', newLoan });
});

app.post('/repayLoan', authenticateToken, (req, res) => {
  const { loanId, cardId } = req.body
  const username = req.user.name; // <-- ИЗМЕНЕНО

  if (!loanId || !cardId) {
    return res.status(400).json({ message: 'Недостаточно данных' })
  }

  const users = loadUsers()
  const user = users.find(u => u.name === username)
  if (!user) return res.status(404).json({ message: 'Пользователь не найден' })

  const loan = (user.loans || []).find(l => l.loanId === loanId && !l.repaid)
  if (!loan) return res.status(404).json({ message: 'Кредит не найден или уже погашен' })

  const card = user.cards.find(c => c.id === cardId)
  if (!card) return res.status(404).json({ message: 'Карта не найдена' })

  const repayAmount = loan.amount * 1.25
  if (card.balance < repayAmount) {
    return res.status(403).json({ message: `Недостаточно средств. Требуется ${repayAmount.toFixed(2)}$` })
  }
  card.balance -= repayAmount
  loan.repaid = true
  saveUsers(users)
  return res.json({ message: `Кредит погашен. Снято ${repayAmount.toFixed(2)}$ с карты.`, loan })
})



// --- ЗАЩИЩЕННЫЕ МАРШРУТЫ ДЛЯ АДМИНОВ / САППОРТА ---
const ROLES = {
  ADMIN: 'admin',
  GA_ADMIN: 'ga_admin',
  SUPPORT: 'support'
};

app.get('/user-list', authenticateToken, authorizeRoles(ROLES.ADMIN, ROLES.GA_ADMIN), (req, res) => {
    const userList = loadUsers();
    // Убираем пароли перед отправкой
    const safeUserList = userList.map(u => {
      const { password, ...rest } = u;
      return rest;
    });
    res.json({message: safeUserList})
})

app.get('/getUserCards/:name', (req, res) => {
  const { name } = req.params; // It expects a USERNAME, like "John"
  const users = JSON.parse(fs.readFileSync('users.json', 'utf-8'));
  const user = users.find(u => u.name === name); // It searches by NAME
  if (!user) {
    return res.status(404).json({ message: 'Пользователь не найден' });
  }
  const cards = user.cards || [];
  res.json({ cards });
});

app.post('/adminPayToCard', authenticateToken, authorizeRoles(ROLES.ADMIN, ROLES.GA_ADMIN), (req, res) => {
  const { username, cardId, amount } = req.body;
  const adminName = req.user.name; // <-- ИЗМЕНЕНО: Имя админа из токена

  if (!username || !cardId || !amount) {
    return res.status(400).json({ message: 'Недостаточно данных для операции' });
  }
  const users = loadUsers();
  const targetUser = users.find(u => u.name === username);
  if (!targetUser) return res.status(404).json({ message: 'Пользователь не найден' });

  const targetCard = targetUser.cards.find(c => c.id === cardId);
  if (!targetCard) return res.status(404).json({ message: 'Карта пользователя не найдена' });

  const sum = Number(amount);
  if (isNaN(sum) || sum <= 0) return res.status(400).json({ message: 'Некорректная сумма' });

  targetCard.balance += sum;
  saveUsers(users);

  let adminLogs = loadAdminLogs();
  adminLogs.unshift({
    id: uuidv4(), admin: adminName, user: username, cardId, amount: sum, action: 'adminPayToCard', timestamp: new Date().toISOString(),
  });
  saveAdminLogs(adminLogs);

  res.json({ message: 'Деньги успешно зачислены', newBalance: targetCard.balance });
});

app.post('/updateTicket', authenticateToken, authorizeRoles(ROLES.ADMIN, ROLES.GA_ADMIN, ROLES.SUPPORT), (req, res) => {
  const { id, title, status } = req.body;
  const adminName = req.user.name; // <-- ИЗМЕНЕНО

  const tickets = loadTickets();
  const ticket = tickets.find(t => t.id === id);
  if (!ticket) return res.status(404).json({ message: "Тикет не найден" });

  const oldStatus = ticket.status;
  ticket.title = title || ticket.title;
  ticket.status = status || ticket.status;

  if (status && status !== oldStatus) {
    ticket.messages.push({
      sender: 'system', text: `Статус изменён на: "${status}"`, time: new Date().toISOString(), type: 'system', admin: adminName
    });
  }

  saveTickets(tickets);
  res.json({ message: "Тикет обновлен", ticket });
});

app.post('/deleteTicket', authenticateToken, authorizeRoles(ROLES.ADMIN, ROLES.GA_ADMIN), (req, res) => {
  const { id } = req.body;
  const tickets = JSON.parse(fs.readFileSync('tickets.json', 'utf8'));
  const ticketIndex = tickets.findIndex(t => t.id === id);
  if (ticketIndex === -1) {
    return res.status(404).json({ message: 'Тикет не найден' });
  }
  tickets.splice(ticketIndex, 1);
  fs.writeFileSync('tickets.json', JSON.stringify(tickets, null, 2));
  res.json({ message: 'Тикет успешно удалён' });
});

app.post('/banUser', authenticateToken, authorizeRoles(ROLES.ADMIN, ROLES.GA_ADMIN), (req, res) => {
  const { id } = req.body
  const adminName = req.user.name;
  const users = loadUsers()
  const user = users.find(u => u.id === id)
  if (!user) return res.status(404).json({ error: 'User not found' })
  user.banned = true
  saveUsers(users)

  const tickets = JSON.parse(fs.readFileSync('tickets.json', 'utf8'))
  tickets.forEach(ticket => {
    if (ticket.author === user.name) {
      ticket.messages = ticket.messages || []
      ticket.messages.push({
        sender: 'system', text: `Администратор ${adminName} заблокировал пользователя: ${user.name}`, time: new Date().toISOString(), type: 'system', admin: adminName
      })
    }
  })
  fs.writeFileSync('tickets.json', JSON.stringify(tickets, null, 2))

  res.json({ message: 'User banned' })
})

app.post('/unbanUser', authenticateToken, authorizeRoles(ROLES.ADMIN, ROLES.GA_ADMIN), (req, res) => {
  const { id } = req.body;
  const adminName = req.user.name;

  const users = loadUsers();
  const user = users.find(u => u.id === id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  user.banned = false;
  
  const tickets = JSON.parse(fs.readFileSync('tickets.json', 'utf8'));
  tickets.forEach(ticket => {
    if (ticket.author === user.name) {
      ticket.messages = ticket.messages || [];
      ticket.messages.push({
        sender: 'system', text: `Администратор ${adminName} разблокировал пользователя: ${user.name}`, time: new Date().toISOString(), type: 'system', admin: adminName
      });
    }
  });
  fs.writeFileSync('tickets.json', JSON.stringify(tickets, null, 2));
  saveUsers(users);
  res.json({ message: 'User unbanned' });
});

app.post('/changeRank', authenticateToken, authorizeRoles(ROLES.GA_ADMIN), (req, res) => {
  const { id, rank } = req.body
  const users = loadUsers()
  const user = users.find(u => u.id === id)
  if (!user) return res.status(404).json({ error: 'User not found' })
  // Запретим ga_admin'у менять ранг другого ga_admin'а
  if (user.rank === ROLES.GA_ADMIN && req.user.id !== user.id) {
    return res.status(403).json({ message: 'Нельзя изменять ранг главного администратора' });
  }
  user.rank = rank
  saveUsers(users)
  res.json({ message: 'Rank updated' })
})

app.post('/createNews', authenticateToken, authorizeRoles(ROLES.ADMIN, ROLES.GA_ADMIN), (req, res) => {
  const { title, content } = req.body
  const adminName = req.user.name; // <-- ИЗМЕНЕНО
  const adminRank = req.user.rank; // <-- ИЗМЕНЕНО

  if (!title || !content) {
    return res.status(400).json({ message: 'Не хватает данных' })
  }

  const news = loadNews()
  const newPost = {
    id: uuidv4(), title: title.trim(), content: content.trim(), author: adminName, authorRank: adminRank, createdAt: new Date().toISOString()
  }

  news.unshift(newPost)
  saveNews(news)
  res.json({ message: 'Новость создана', news: newPost })
})

app.delete('/deleteNews/:id', authenticateToken, authorizeRoles(ROLES.ADMIN, ROLES.GA_ADMIN), (req, res) => {
  let news = loadNews()
  const newsItem = news.find(n => n.id === req.params.id);
  if (!newsItem) {
    return res.status(404).json({ message: 'Новость не найдена' });
  }
  // Доп. проверка: только ga_admin или автор новости может удалить
  if (req.user.rank !== ROLES.GA_ADMIN && newsItem.author !== req.user.name) {
      return res.status(403).json({ message: 'Недостаточно прав для удаления' });
  }
  news = news.filter(n => n.id !== req.params.id)
  saveNews(news)
  res.json({ message: 'Новость удалена' })
})

app.post('/editNews/:id', authenticateToken, authorizeRoles(ROLES.ADMIN, ROLES.GA_ADMIN), (req, res) => {
  const { title, content } = req.body;
  const editor = req.user.name; // <-- ИЗМЕНЕНО
  const news = loadNews()
  const index = news.findIndex(n => n.id === req.params.id)
  if (index === -1) return res.status(404).json({ message: 'Новость не найдена' })

  news[index].title = title
  news[index].content = content
  news[index].editedAt = new Date().toISOString()
  news[index].editor = editor
  saveNews(news)
  res.json({ message: 'Новость обновлена' })
})

// Системная проверка кредитов (оставлена без изменений, т.к. это внутренний вызов)
app.post('/checkLoans', (req, res) => {
  const users = loadUsers()
  const now = new Date()

  users.forEach(user => {
    user.loans = user.loans || []

    user.loans.forEach(loan => {
      if (loan.repaid) return

      const dueDate = new Date(loan.dueDate)
      const daysOverdue = Math.floor((now - dueDate) / (24 * 60 * 60 * 1000))

      if (daysOverdue > 0 && daysOverdue <= 5) {
        if (!loan.penaltyCount) loan.penaltyCount = 0
        if (!loan.penaltyApplied) loan.penaltyApplied = false

        if (loan.penaltyCount < daysOverdue) {
          const penalty = loan.amount * 0.3
          const card = user.cards.find(c => c.id === loan.cardId)

          if (card && card.balance >= penalty) {
            card.balance -= penalty
            loan.penaltyCount += 1
            loan.penaltyApplied = true
          } else {
            user.banned = true
          }
        }
      }
    })
  })

  saveUsers(users)
  res.json({ message: 'Проверка кредитов завершена' })
})


app.listen(port, () => {
    console.log(`Сервер работает на ${port} порту || http://localhost:${port}`)
})