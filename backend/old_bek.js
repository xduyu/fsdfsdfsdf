const express = require('express')
const cors = require('cors')
const fs = require('fs')
const { v4: uuidv4 } = require('uuid');
const app = express()
const port = 1337       

app.use(cors())
app.use(express.json())
app.use(express.static('../client/react/dist'))
// app.use(express.static('../client/electron'))

// app.get('/login', () => {
//     res.send
// })
let users = JSON.parse(fs.readFileSync('users.json'))
let transactions = JSON.parse(fs.readFileSync('transactions.json'))

// Загружаем крипту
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


// Сохранение пользователей
function saveUsers(users) {
  fs.writeFileSync('users.json', JSON.stringify(users, null, 2))
}

app.get('/data', (req,res) => {
    res.json({message: "errorServer"})
})
app.get('/user-list', (req, res) => {
    const userList = JSON.parse(fs.readFileSync('users.json'))
    res.json({message: userList})
})

app.post('/createUser', (req, res) => {
  const { name, surname, password } = req.body;
  const userList = JSON.parse(fs.readFileSync('users.json'));

  const rank = 'user';
  const id = uuidv4();

  // Создаем дефолтную карту с балансом 1000
  const defaultCard = {
    id: uuidv4(),
    number: `CARD-${Math.floor(Math.random() * 1000000)}`, // номер карты
    balance: 1000
  };

  const newUser = { 
    id, 
    name, 
    surname, 
    password, 
    cards: [defaultCard], // карта сразу в массиве карт
    rank, 
    banned: false
  };

  userList.push(newUser);
  fs.writeFileSync('users.json', JSON.stringify(userList, null, 2));
  res.json({ message: "Пользователь создан", user: newUser });
});

app.post('/login', (req, res) => {
    const {name, surname, password} = req.body
    const readUser = JSON.parse(fs.readFileSync('users.json'))

    const findUser = readUser.find(u => u.name === name && u.surname === surname)
    if (!findUser) {
        return res.json({ message: 'Пользователь не найден' })
    }

    if(findUser.password !== password){
        return res.json({ message: 'Неверный пароль' })
    }
    res.json({ 
        message: "Успешный вход",
        user: {
          name: findUser.name,
          surname: findUser.surname,
          rank: findUser.rank
        }
    });
})

// Маршрут выдачи денег админом на карту пользователя
app.post('/adminPayToCard', (req, res) => {
  const { username, cardId, amount, adminName } = req.body;

  if (!username || !cardId || !amount || !adminName) {
    return res.status(400).json({ message: 'Недостаточно данных для операции' });
  }

  // Загрузить пользователей
  const users = loadUsers();

  // Найти админа по имени
  const adminUser = users.find(u => u.name === adminName);
  if (!adminUser || (adminUser.rank !== 'admin' && adminUser.rank !== 'ga_admin')) {
    return res.status(403).json({ message: 'Нет прав для выполнения операции' });
  }

  // Найти пользователя, которому выдаём деньги
  const targetUser = users.find(u => u.name === username);
  if (!targetUser) {
    return res.status(404).json({ message: 'Пользователь не найден' });
  }

  // Найти карту пользователя по cardId
  const targetCard = targetUser.cards.find(c => c.id === cardId);
  if (!targetCard) {
    return res.status(404).json({ message: 'Карта пользователя не найдена' });
  }

  // Проверяем, что amount - число и > 0
  const sum = Number(amount);
  if (isNaN(sum) || sum <= 0) {
    return res.status(400).json({ message: 'Некорректная сумма' });
  }

  // Добавляем сумму на карту
  targetCard.balance += sum;

  // Сохраняем пользователей
  saveUsers(users);

  // Записываем логи админских операций
  let adminLogs = loadAdminLogs();
  adminLogs.unshift({
    id: uuidv4(),
    admin: adminName,
    user: username,
    cardId,
    amount: sum,
    action: 'adminPayToCard',
    timestamp: new Date().toISOString(),
  });
  saveAdminLogs(adminLogs);

  res.json({ message: 'Деньги успешно зачислены', newBalance: targetCard.balance });
});


app.get('/getUserCards/:name', (req, res) => {
  const { name } = req.params;
  const users = JSON.parse(fs.readFileSync('users.json', 'utf-8'));
  const user = users.find(u => u.name === name);
  if (!user) {
    return res.status(404).json({ message: 'Пользователь не найден' });
  }
  res.json({ cards: user.cards });
});

app.post('/orderNewCard', (req, res) => {
  const { username, payFromCardId, amount } = req.body

  if (!username || !payFromCardId || !amount) {
    return res.status(400).json({ message: 'Недостаточно данных' })
  }

  const users = JSON.parse(fs.readFileSync('users.json', 'utf-8'))
  const user = users.find(u => u.name === username)

  if (!user) {
    return res.status(404).json({ message: 'Пользователь не найден' })
  }

  // Найдём карту, с которой списываем деньги
  const payCard = user.cards.find(c => c.id === payFromCardId || c.number === payFromCardId)
  if (!payCard) {
    return res.status(404).json({ message: 'Карта для оплаты не найдена' })
  }

  if (payCard.balance < amount) {
    return res.status(400).json({ message: 'Недостаточно средств на выбранной карте' })
  }

  // Списываем сумму
  payCard.balance -= amount

  // Создаём новую карту
  const newCard = {
    id: uuidv4(),
    number: `CARD-${Math.floor(100000 + Math.random() * 900000)}`, // случайный 6-значный номер
    balance: 0
  }

  // Добавляем новую карту пользователю
  user.cards.push(newCard)

  // Сохраняем изменения
  fs.writeFileSync('users.json', JSON.stringify(users, null, 2))

  res.json({ message: 'Новая карта заказана успешно', newCard })
})

app.post('/transfer', (req, res) => {
  console.log('Получено тело запроса /transfer:', req.body);

  const { fromUsername, fromCardId, toCardNumber, amount } = req.body;
  if (!fromUsername || !fromCardId || !toCardNumber || !amount) {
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

  const receiverUser = users.find(u => u.cards.some(c => c.number === toCardNumber));
  if (!receiverUser) return res.status(400).json({ message: 'Карта получателя не найдена' });

  const toCard = receiverUser.cards.find(c => c.number === toCardNumber);

  if (fromCard.balance < amountNum) return res.status(400).json({ message: 'Недостаточно средств' });

  fromCard.balance -= amountNum;
  toCard.balance += amountNum;

  fs.writeFileSync('users.json', JSON.stringify(users, null, 2));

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


// Получение истории переводов
app.get('/transactions/:username', (req, res) => {
  const username = req.params.username
  const userTransactions = transactions.filter(t => t.fromUsername === username || t.toUsername === username)
  res.json(userTransactions)
})

app.post('/addCard', (req, res) => {
  const { name, device } = req.body;
  try {
    const users = JSON.parse(fs.readFileSync('users.json', 'utf-8'));
    const user = users.find(u => u.name === name);
    if (!user) {
      return res.status(404).json({ message: 'Пользователь не найден' });
    }
    user.devices.push(device);
    fs.writeFileSync('users.json', JSON.stringify(users, null, 2));
    res.json({ message: 'Устройство добавлено', devices: user.devices });
  } catch (err) {
    console.error('Ошибка при добавлении устройства:', err);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

app.get('/rank/:username', (req, res) => {
  const users = JSON.parse(fs.readFileSync('users.json', 'utf-8'))
  const username = req.params.username
  const user = users.find(u => u.name === username)
  if (user) {
    res.json({ rank: user.rank, banned: user.banned })
  } else {
    res.status(404).json({ error: "User not found" })
  }
})

app.post('/createTicket', (req, res) => {
  const { author, title, deviceId, text } = req.body;

  const users = JSON.parse(fs.readFileSync('users.json', 'utf-8'));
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


app.get('/getTickets/:username', (req, res) => {
  const { username } = req.params;
  const users = JSON.parse(fs.readFileSync('users.json', 'utf-8'));
  const tickets = JSON.parse(fs.readFileSync('tickets.json', 'utf-8'));

  const currentUser = users.find(u => u.name === username);
  if (!currentUser) return res.status(404).json({ message: "Пользователь не найден" });

  if (currentUser.rank === 'admin' || currentUser.rank === 'support' || currentUser.rank === 'ga_admin') {
    return res.json({ tickets }); // видит все
  } else {
    const userTickets = tickets.filter(t => t.author === username);
    return res.json({ tickets: userTickets });
  }
});

app.post('/updateTicket', (req, res) => {
  const { id, title, status, username } = req.body;
  const users = JSON.parse(fs.readFileSync('users.json', 'utf-8'));
  const tickets = JSON.parse(fs.readFileSync('tickets.json', 'utf-8'));

  const currentUser = users.find(u => u.name === username);
  if (!currentUser || (currentUser.rank !== 'admin' && currentUser.rank !== 'support' && currentUser.rank !== 'ga_admin')) {
    return res.status(403).json({ message: "Нет прав" });
  }

  const ticket = tickets.find(t => t.id === id);
  if (!ticket) return res.status(404).json({ message: "Тикет не найден" });

  const oldStatus = ticket.status;

  ticket.title = title || ticket.title;
  ticket.status = status || ticket.status;

  // Добавляем системное сообщение, если статус изменился
  if (status && status !== oldStatus) {
    ticket.messages = ticket.messages || [];
    ticket.messages.push({
      sender: 'system',
      text: `Статус изменён на: "${status}"`,
      time: new Date().toISOString(),
      type: 'system',
      admin: username
    });
  }

  fs.writeFileSync('tickets.json', JSON.stringify(tickets, null, 2));
  res.json({ message: "Тикет обновлен", ticket });
});


app.post('/addTicketMessage', (req, res) => {
  const { ticketId, sender, text } = req.body;

  if (!ticketId || !sender || !text || !text.trim()) {
    return res.status(400).json({ message: 'Недостаточно данных' });
  }

  const users = JSON.parse(fs.readFileSync('users.json', 'utf8'));
  const tickets = JSON.parse(fs.readFileSync('tickets.json', 'utf8'));

  const user = users.find(u => u.name === sender);
  if (!user) return res.status(404).json({ message: 'Пользователь не найден' });

  const ticket = tickets.find(t => t.id === ticketId);
  if (!ticket) return res.status(404).json({ message: 'Тикет не найден' });

  // Проверка бана: если пользователь забанен — писать можно только в свои тикеты (апелляция)
  if (user.banned && ticket.author !== sender) {
    return res.status(403).json({ message: 'Вы заблокированы и не можете писать в этот тикет' });
  }

  // Проверка закрытия тикета: если тикет закрыт — писать нельзя (кроме системных сообщений или админов)
  if ((ticket.status === 'Closed' || ticket.status === 'Закрыт') && ticket.author !== sender) {
    return res.status(403).json({ message: 'Тикет закрыт' });
  }

  const senderRank = user.rank || 'user';

  const message = {
    sender,
    text: text.trim(),
    time: new Date().toISOString(),
    rank: senderRank.toLowerCase()
  };

  ticket.messages = ticket.messages || [];
  ticket.messages.push(message);

  fs.writeFileSync('tickets.json', JSON.stringify(tickets, null, 2));

  res.json({ message });
});


app.get('/getTicketById/:id', (req, res) => {
  const id = Number(req.params.id)
  const tickets = JSON.parse(fs.readFileSync('tickets.json', 'utf8'))
  const ticket = tickets.find(t => t.id === id)
  if (!ticket) return res.status(404).json({ message: 'Не найден' })
  res.json({ ticket })
})

app.get('/get/:username', (req, res) => {
  const username = req.params.username;
  const users = loadUsers();
  const user = users.find(u => u.name === username);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(user);
});


app.post('/deleteTicket', (req, res) => {
  const { id, username } = req.body;

  if (!id || !username) {
    return res.status(400).json({ message: 'Недостаточно данных для удаления' });
  }

  const tickets = JSON.parse(fs.readFileSync('tickets.json', 'utf8'));
  const users = JSON.parse(fs.readFileSync('users.json', 'utf8'));

  const user = users.find(u => u.name === username);

  if (!user || (user.rank !== 'admin' && user.rank !== 'ga_admin')) {
    return res.status(403).json({ message: 'Недостаточно прав' });
  }

  const ticketIndex = tickets.findIndex(t => t.id === id);
  if (ticketIndex === -1) {
    return res.status(404).json({ message: 'Тикет не найден' });
  }

  tickets.splice(ticketIndex, 1);

  fs.writeFileSync('tickets.json', JSON.stringify(tickets, null, 2));
  res.json({ message: 'Тикет успешно удалён' });
});


app.post('/banUser', (req, res) => {
  const { id, adminName } = req.body
  const users = loadUsers()
  const user = users.find(u => u.id === id)
  if (!user) return res.status(404).json({ error: 'User not found' })
  user.banned = true
  saveUsers(users)

  // Добавим системное сообщение в тикеты пользователя
  const tickets = JSON.parse(fs.readFileSync('tickets.json', 'utf8'))
  tickets.forEach(ticket => {
    if (ticket.author === user.name) {
      ticket.messages = ticket.messages || []
      ticket.messages.push({
        sender: 'system',
        text: `Администратор ${adminName} заблокировал пользователя: ${user.name}`,
        time: new Date().toISOString(),
        type: 'system',
        admin: adminName
      })
    }
  })
  fs.writeFileSync('tickets.json', JSON.stringify(tickets, null, 2))

  res.json({ message: 'User banned' })
})

app.post('/unbanUser', (req, res) => {
  const { id, adminName } = req.body;
  if (!id || !adminName) {
    return res.status(400).json({ error: 'Недостаточно данных' });
  }
  const users = loadUsers();
  const user = users.find(u => u.id === id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  user.banned = false;
  const tickets = JSON.parse(fs.readFileSync('tickets.json', 'utf8'));
  tickets.forEach(ticket => {
    if (ticket.author === user.name) {
      ticket.messages = ticket.messages || [];
      ticket.messages.push({
        sender: 'system',
        text: `Администратор ${adminName} разблокировал пользователя: ${user.name}`,
        time: new Date().toISOString(),
        type: 'system',
        admin: adminName
      });
    }
  });
  fs.writeFileSync('tickets.json', JSON.stringify(tickets, null, 2));
  saveUsers(users);
  res.json({ message: 'User unbanned' });
});
app.post('/changeRank', (req, res) => {
  const { id, rank } = req.body
  const users = loadUsers()
  const user = users.find(u => u.id === id)
  if (!user) return res.status(404).json({ error: 'User not found' })
  user.rank = rank
  saveUsers(users)
  res.json({ message: 'Rank updated' })
})

// Получить все доступные криптовалюты
app.get('/cryptos', (req, res) => {
  const cryptos = loadCryptos()
  res.json(cryptos)
})

app.post('/buyCrypto', (req, res) => {
  const { username, cardId, cryptoId, amountCrypto } = req.body

  if (!username || !cardId || !cryptoId || !amountCrypto || amountCrypto <= 0) {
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

  // Рассчитываем стоимость покупки в долларах
  const totalUsd = amountCrypto * crypto.price

  if (card.balance < totalUsd) return res.status(400).json({ message: 'Недостаточно средств' })

  // Списываем деньги
  card.balance -= totalUsd

  // Добавляем крипту
  user.cryptos = user.cryptos || []
  const existingCrypto = user.cryptos.find(c => c.cryptoId === cryptoId)
  if (existingCrypto) {
    existingCrypto.amountCrypto += amountCrypto
  } else {
    user.cryptos.push({
      cryptoId,
      cryptoName: crypto.name,
      amountCrypto
    })
  }

  saveUsers(users)

  res.json({ message: 'Криптовалюта куплена успешно' })
})

app.post('/sellCrypto', (req, res) => {
  const { username, cardId, cryptoId, amountCrypto } = req.body;

  if (!username || !cardId || !cryptoId || !amountCrypto || amountCrypto <= 0) {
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

app.get('/getCards', (req, res) => {
  const cards = loadCards()
  return res.json(cards)
})

app.listen(port, () => {
    console.log(`Сервер работает на ${port} порту || http://localhost:${port}`)
})
