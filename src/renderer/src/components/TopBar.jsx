import { useState } from 'react'
import appIcon from '../assets/icon.png'
import { useLocation, useNavigate } from 'react-router-dom'
import PropTypes from 'prop-types'

const cleanFileName = (fullPath) => {
  const cleanPath = fullPath.replace(/^\/file\/image-res:\/\//, '')

  const fileName = cleanPath.split(/[/\\]/).pop()

  return <span className="d-flex">{fileName}</span>
}

export default function TopBar({ toggleTheme, theme }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [search, setSearch] = useState('')

  return (
    <div
      style={{
        height: '38px',
        maxHeight: '38px',
        background: 'var(--primary-color)',
        color: 'white',
        display: 'flex',
        alignItems: 'center',
        // Optional: justifyContent: 'space-between' is now handled by flex-grow
        padding: '0 10px',
        WebkitAppRegion: 'drag' // makes header draggable
      }}
    >
      {/* 1. TITLE / APP ICON (Fixed Size) */}
      <div
        className="d-flex gap-2 align-items-center"
        style={{
          fontWeight: 600,
          flexShrink: 0,
          flexGrow: 1 // Prevents it from shrinking
        }} // flexShrink prevents it from shrinking if space is limited
      >
        {(location.pathname == '/' || location.pathname.includes('/main')) && (
          <>
            <img src={appIcon} width={20} alt="" />
            File Viewer
          </>
        )}

        {location.pathname.startsWith('/file/') && (
          <>
            <i
              role="button"
              title="Back"
              className="bi bi-arrow-left fs-5 me-2 ms-1"
              style={{ WebkitAppRegion: 'no-drag' }}
              onClick={() => navigate(-1)}
            ></i>

            <button
              className="p-0 bg-primary d-flex gap-2 rounded-2 border-0 outline-0 px-4 align-items-center text-light"
              style={{ WebkitAppRegion: 'no-drag', height: 30 }}
              disabled={location.pathname.endsWith('.mp4')}
              onClick={() => navigate('/edit' + location.pathname)}
            >
              <i className="bi bi-pencil-square"></i>
              Edit
            </button>
            <i
              role="button"
              style={{ WebkitAppRegion: 'no-drag' }}
              title="Share"
              className="bi bi-box-arrow-up-right fs-6 me-2 ms-2"
            ></i>
            <i
              role="button"
              style={{ WebkitAppRegion: 'no-drag' }}
              title="Delete"
              className="bi bi-trash fs-6 me-2 ms-2"
            ></i>
          </>
        )}

        {location.pathname.startsWith('/edit/file/') && (
          <>
            <i
              role="button"
              title="Back"
              className="bi bi-arrow-left fs-5 me-2 ms-1"
              style={{ WebkitAppRegion: 'no-drag' }}
              onClick={() => navigate(-1)}
            ></i>
            <span className="singleLineClamp">
              {cleanFileName(decodeURIComponent(location.pathname))}
            </span>
          </>
        )}
      </div>

      {/* 2. SEARCH BAR (Grow to fill remaining space) CENTER*/}
      <div
        className="d-flex justify-content-center"
        style={{ flexGrow: 1, padding: '0 10px', minWidth: 0, WebkitAppRegion: 'no-drag' }} // Use flexGrow: 1 here
      >
        {(location.pathname == '/' || location.pathname.includes('/main')) && (
          <>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-pill border-0 outline-0 shadow-0"
              id="topbarSearch"
              placeholder="Search files by name ..."
              style={{
                width: '100%',
                maxWidth: 700,
                zIndex: 3,
                cursor: 'text',
                padding: '5px 12px'
              }}
            />
          </>
        )}
        {location.pathname.startsWith('/file/') && (
          <span className="singleLineClamp">
            {cleanFileName(decodeURIComponent(location.pathname))}
          </span>
        )}
      </div>

      {/* 3. WINDOW CONTROLS (Fixed Size) RIGHT*/}
      <div
        className="d-flex gap-2 justify-content-between align-items-center"
        style={{
          flexShrink: 0, // Prevents it from shrinking
          flexGrow: 1 // Prevents it from shrinking
        }}
      >
        {!location.pathname.includes('/file/') && (
          <div className="d-flex gap-2 justify-content-between align-items-center">
            <i
              onClick={() => navigate('main/Settings')}
              className="bi bi-gear me-1 ms-2 fs-6"
              role="button"
              title="Settings"
              style={{ WebkitAppRegion: 'no-drag' }}
            ></i>
            <i
              onClick={toggleTheme}
              className={`bi ${theme === 'dark' ? 'bi-sun' : 'bi-moon'} me-1 ms-2 fs-6`}
              role="button"
              title="Switch Theme"
              style={{ WebkitAppRegion: 'no-drag' }}
            ></i>
          </div>
        )}
        <div
          className="d-flex gap-2 justify-content-between align-items-center"
          style={{ marginLeft: 'auto' }}
        >
          <i
            onClick={() => window.api.minimize()}
            className="bi bi-dash-lg win-btn"
            role="button"
            title="Minimize"
            style={{ WebkitAppRegion: 'no-drag' }}
          ></i>
          <i
            onClick={() => window.api.maximize()}
            className="bi bi-square win-btn"
            role="button"
            title="Maximize"
            style={{ WebkitAppRegion: 'no-drag' }}
          ></i>
          <i
            onClick={() => window.api.close()}
            className="bi bi-x-lg win-btn close"
            role="button"
            title="Close"
            style={{ WebkitAppRegion: 'no-drag' }}
          ></i>
        </div>
      </div>
    </div>
  )
}

TopBar.propTypes = {
  toggleTheme: PropTypes.func.isRequired,
  theme: PropTypes.string.isRequired
}
