import { Outlet } from 'react-router-dom'
import TopBar from './TopBar'
import { useTheme } from '../context/ThemeContext'
import { useNavigate, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'

import Backdrop from '@mui/material/Backdrop'
import CircularProgress from '@mui/material/CircularProgress'

export default function Layout() {
  const { toggleTheme, theme } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()

  const [loading, setLoading] = useState(true)

  // Fake small delay so the transition feels natural
  useEffect(() => {
    const timeout = setTimeout(() => setLoading(false), 250)
    return () => clearTimeout(timeout)
  }, [])

  useEffect(() => {
    const handleOpenFile = (filePath) => {
      if (!filePath) return

      setLoading(true)

      const encodedPath = encodeURIComponent(filePath)
      const targetPath = `/file/${encodedPath}`

      // slight delay so backdrop appears before navigation
      setTimeout(() => {
        navigate(targetPath)
        setLoading(false)
      }, 150)
    }

    window.api.onOpenFile(handleOpenFile)

    return () => {
      window.api.removeListener('open-file', handleOpenFile)
    }
  }, [navigate, location.pathname])

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        overflow: 'hidden'
      }}
    >
      {/* Backdrop Loader */}
      <Backdrop
        open={loading}
        sx={{
          color: 'var(--primary-color)',
          zIndex: 999999,
          backdropFilter: 'blur(4px)',
          backgroundColor: 'var(--background-color)'
        }}
      >
        <CircularProgress color="inherit" />
      </Backdrop>

      {/* TOP BAR ALWAYS AT TOP */}
      <div
        style={{
          height: '38px',
          flexShrink: 0
        }}
      >
        <TopBar toggleTheme={toggleTheme} theme={theme} />
      </div>

      {/* APP BODY */}
      <div
        style={{
          flexGrow: 1,
          overflow: 'auto',
          position: 'relative'
        }}
      >
        <Outlet />
      </div>
    </div>
  )
}
