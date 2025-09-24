import React, {useEffect, useState} from 'react'
import { Link, Navigate } from 'react-router-dom'
import Menucomponentr from './components/Menu.component.r'
import './styles/buy.css'

function Buy() {
  const username = localStorage.getItem('name')
  const [user, setUser] = useState('')
  const [cardList, setCardList] = useState([])

  useEffect(() => {
    async function fetchUser() {
      const res = await fetch('/user-list')
      const data = await res.json()
      const found = data.message.find(u => u.name === username)
      setUser(found)
    }
    fetchUser()
  }, [username])

  if(!localStorage.getItem('name')){
    return <Navigate to="/" replace />
  }

  // if(user.banned) {return(<p>Вы заблокированы</p>)}
  function addNewDevice(event, device) {
    const name = localStorage.getItem('name');

    fetch('/addDevice', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ name, device })
    })
    .then(res => res.json())
    .then(data => {
      console.log('Ответ от сервера:', data);
      alert('Устройство добавлено!');
    })
    .catch(err => {
      console.error('Ошибка при добавлении устройства:', err);
    });
  }

  async function getCards() {
    try {
      const res = await fetch(`/getCards`)
      const data = await res.json()
      setCardList(data.cards || [])
    } catch (error) {
      console.error('Ошибка при получении карт:', error)
    }
  }
  getCards()

  return (
    <>
      <div className="contentB">
        <Menucomponentr></Menucomponentr>
        {user.banned ? <p>Вы заблокированы</p> :
        <div className="lblock">
            <ul className="blockList">
              {cardList.map((el) => {
                return (
                    <li className="listItem">
                      <div className="">
                        <img src={el.img} className='mx-300' alt="" />
                        <h3>{el.number}</h3>
                        <p>{el.cvv}</p>
                        <button onClick={(e) => addNewDevice(e, el)}>Add Device</button>
                      </div>
                    </li>
                  )
              })}
            </ul>
        </div>
        }
      </div>
    </>
  )
}

export default Buy