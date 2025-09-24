// Register.jsx
import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './styles/register.css'

function Register() {
  const [name, setName] = useState('')
  const [surname, setSurname] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    if (!name || !surname || !password) {
      setError('Заполните все поля')
      return
    }

    try {
      const res = await fetch('/createUser', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, surname, password })
      })
      const data = await res.json()
      if (res.ok) {
        alert('Регистрация успешна')
        navigate('/')
      } else {
        setError(data.message || 'Ошибка регистрации')
      }
    } catch (e) {
      setError('Ошибка сети', e)
    }
  }

  return (
    <div className="register">
      <h2>Registration</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Name"
          minLength={3}
          value={name}
          onChange={e => setName(e.target.value)}
        />
        <input
          type="text"
          placeholder="Surname"
          value={surname}
          minLength={3}
          onChange={e => setSurname(e.target.value)}
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={e => setPassword(e.target.value)}
        />
        <button type="submit">Reg</button>
      </form>
      {error && <p style={{color: 'red'}}>{error}</p>}
    </div>
  )
}

export default Register
