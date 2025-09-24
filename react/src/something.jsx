import React from 'react'

function Something() {
    if(!localStorage.getItem('name')){
        return alert('error')
    }
    return (
    <div>Something</div>
  )
}

export default Something