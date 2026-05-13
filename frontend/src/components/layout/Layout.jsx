import React, { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'

export default function Layout() {
  const [darkMode, setDarkMode] = useState(true)

  const toggleDark = () => {
    setDarkMode(!darkMode)
    document.documentElement.classList.toggle('light')
  }

  return (
    <div className={`min-h-screen ${darkMode ? '' : 'light'} bg-surface text-white`}>
      <Sidebar darkMode={darkMode} toggleDark={toggleDark} />
      <main className="lg:ml-64 min-h-screen transition-all duration-300">
        <div className="lg:p-0 pt-14 lg:pt-0">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
