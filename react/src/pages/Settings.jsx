import React from 'react'
import { Link, Navigate } from 'react-router-dom'
import Menucomponentr from './components/Menu.component.r'

function Settings() {
  if(!localStorage.getItem('name')){
    return <Navigate to="/" replace />
  }

  return (
    <>
        <Menucomponentr></Menucomponentr>
    </>
  )
}

export default Settings