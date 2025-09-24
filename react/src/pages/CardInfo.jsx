import React, { useEffect, useState } from 'react'
import { useParams, Link, Navigate } from 'react-router-dom'
import Menucomponentr from './components/Menu.component.r'

function CardInfo() {
  const { id } = useParams()
  const name = localStorage.getItem('name')
  const [device, setDevice] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchDevice() {
      try {
        const res = await fetch(`/getUserDevices/${name}`)
        const data = await res.json()
        const found = data.devices.find(d => d.id.toString() === id)
        setDevice(found || null)
        setLoading(false)
      } catch (err) {
        console.error(err)
        setLoading(false)
      }
    }
    fetchDevice()
  }, [id, name])

  async function toggleDevice() {
    try {
      const res = await fetch('/toggleDevice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: name, deviceId: device.id })
      })
      const data = await res.json()
      if (data.success) {
        setDevice(prev => ({ ...prev, active: data.active }))
      } else {
        alert('Не удалось изменить статус устройства')
      }
    } catch (err) {
      console.error(err)
      alert('Ошибка при переключении устройства')
    }
  }

  if (!name) return <Navigate to="/" replace />
  if (loading) return <p>Загрузка...</p>
  if (!device) return <p>Устройство не найдено</p>

  return (
    <div className="contentDI">
      <Menucomponentr />
      <div style={{ padding: '20px' }}>
        <h2>Информация об устройстве #{device.id}</h2>
        <p><strong>Название:</strong> {device.name}</p>
        <p><strong>Описание:</strong> {device.about}</p>
        <p><strong>Статус:</strong> {device.active ? 'Активно' : 'Не активно'}</p>
        <button onClick={toggleDevice}>
          {device.active ? 'Выключить' : 'Включить'}
        </button>
        {/* <p>{device.active ? 'Сигнал: 10метров' : 'Устройство выключено'}</p> */}
        <br />
        <Link to="/main">← Назад</Link>
      </div>
    </div>
  )
}

export default CardInfo
