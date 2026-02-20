import { useEffect, useState } from 'react'
import { useTheme as useAppTheme } from '../context/ThemeContext'
import Avatar from '@mui/material/Avatar'
import { styled, createTheme, ThemeProvider } from '@mui/material/styles'
import Box from '@mui/material/Box'
import MuiDrawer from '@mui/material/Drawer'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import { CircularProgress, FormControlLabel, ImageList, ImageListItem, Radio } from '@mui/material'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import PropTypes from 'prop-types'

const drawerWidth = 260
const columns = 4

// Drawer Animations
const openedMixin = (theme) => ({
  width: drawerWidth,
  transition: theme.transitions.create('width', {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.enteringScreen
  }),
  overflowX: 'hidden'
})

const closedMixin = (theme) => ({
  transition: theme.transitions.create('width', {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.leavingScreen
  }),
  overflowX: 'hidden',
  width: `calc(${theme.spacing(7)} + 1px)`,
  [theme.breakpoints.up('sm')]: {
    width: `calc(${theme.spacing(8)} + 1px)`
  }
})

// Drawer
const Drawer = styled(MuiDrawer, {
  shouldForwardProp: (prop) => prop !== 'open'
})(({ theme, open }) => ({
  width: drawerWidth,
  flexShrink: 0,
  whiteSpace: 'nowrap',
  backgroundColor: 'red',
  boxSizing: 'border-box',
  ...(open && {
    ...openedMixin(theme),
    '& .MuiDrawer-paper': openedMixin(theme)
  }),
  ...(!open && {
    ...closedMixin(theme),
    '& .MuiDrawer-paper': closedMixin(theme)
  })
}))

export default function HomePage() {
  const { theme, setTheme } = useAppTheme()

  const muiTheme = createTheme({
    palette: { mode: theme }
  })

  return (
    <ThemeProvider theme={muiTheme}>
      <PageContent setTheme={setTheme} />
    </ThemeProvider>
  )
}

const AllSideBarIcons = [
  <i role="button" key={'0'} className="bi bi-images fs-6"></i>,
  <i role="button" key={'1'} className="bi bi-camera-video fs-6"></i>,
  <i role="button" key={'2'} className="bi bi-star fs-6"></i>,
  <i role="button" key={'3'} className="bi bi-heart fs-6"></i>,
  <i role="button" key={'4'} className="bi bi-phone fs-6"></i>,
  <i role="button" key={'5'} className="bi bi-gear fs-6"></i>,
  <i role="button" key={'6'} className="bi bi-flash fs-6"></i>
]

const initialColors = [
  {
    title: 'Default',
    'primary-color': '#7303c0'
  },
  {
    title: 'Ocean',
    'primary-color': '#00796b'
  },
  {
    title: 'Sunset',
    'primary-color': '#f57c00'
  },
  {
    title: 'Rose',
    'primary-color': '#d81b60'
  },
  {
    title: 'Mint',
    'primary-color': '#1fbe02ff'
  },
  {
    title: 'Electric Blue',
    'primary-color': '#1e88e5'
  },
  {
    title: 'Vivid Teal',
    'primary-color': '#00bfa5'
  },
  {
    title: 'Amber',
    'primary-color': '#ffc107'
  },
  {
    title: 'Crimson',
    'primary-color': '#e53935'
  },
  {
    title: 'Purple Haze',
    'primary-color': '#8e24aa'
  }
]

function PageContent({ setTheme }) {
  const navigate = useNavigate()
  const { active } = useParams()
  const [open, setOpen] = useState(false)
  const [openFolders, setOpenFolders] = useState(false)
  const [currentTheme, setCurrentTheme] = useState(localStorage.getItem('theme') || 'auto')
  const allFavorites = JSON.parse(localStorage.getItem('favorites')) || []
  const [filteredImages, setFilteredImages] = useState([])

  const resetPreference = () => {
    localStorage.removeItem('theme')
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const autoTheme = systemPrefersDark ? 'dark' : 'light'

    setCurrentTheme('auto') // mark auto as selected
    setTheme(autoTheme) // apply system theme
  }

  const [selected, setSelected] = useState(() => {
    const saved = localStorage.getItem('userColors')
    return saved ? JSON.parse(saved).title : initialColors[0].title
  })

  const applyColors = (color) => {
    const root = document.documentElement
    Object.entries(color).forEach(([key, value]) => {
      if (key !== 'title') root.style.setProperty(`--${key}`, value)
    })
  }

  useEffect(() => {
    const saved = localStorage.getItem('userColors')
    if (saved) applyColors(JSON.parse(saved))
  }, [])

  const handleSelect = (color) => {
    setSelected(color.title)
    localStorage.setItem('userColors', JSON.stringify(color))
    applyColors(color)
  }

  const [AllImages, setAllImages] = useState([])
  const [loading, setLoading] = useState(false)
  // const { data: AllImages, isLoading: loading } = useQuery({
  //   queryKey: ['images'],
  //   queryFn: () => window.api.getImages(),
  //   staleTime: 1000 * 60 * 30 // optional: cache for 30 mins so navigating back doesn’t refetch
  // })

  useEffect(() => {
    const arr = []

    window.api.startImageScan()
    setLoading(true)

    const handler = (_, img) => {
      arr.push(img)
      setLoading(false)
      setAllImages([...arr]) // reactive updates
    }

    window.api.onImageChunk(handler)

    window.api.onScanComplete(() => {
      // done scanning
    })

    return () => {
      window.api.removeImageChunk(handler)
    }
  }, [])

  const { data: AllVideos, isLoading: loadingVideos } = useQuery({
    queryKey: ['videos'],
    queryFn: () => window.api.getVideos(),
    staleTime: 1000 * 60 * 30 // optional: cache for 30 mins so navigating back doesn’t refetch
  })

  const rows = []
  for (let i = 0; i < AllImages?.length; i += columns) {
    rows.push(AllImages?.slice(i, i + columns))
  }

  // active = "Desktop" | "Pictures" | "Downloads" | "Videos" | "OneDrive"

  useEffect(() => {
    const allFiles = [...AllImages, ...(AllVideos || [])]
    const filtered = allFiles.filter((img) => {
      if (!img?.path) return false
      return img.path.toLowerCase().includes((active || 'All Photos').toLowerCase())
    })
    setFilteredImages(filtered)
  }, [AllImages, AllVideos, active])

  return (
    <div>
      <Box sx={{ display: 'flex', color: 'var(--text-color)' }}>
        {/* Drawer */}
        <Drawer
          className="border"
          variant="permanent"
          open={open}
          PaperProps={{
            sx: {
              backgroundColor: 'var(--background-light)',
              color: 'var(--text-color)',
              height: 'calc(100vh - 38px)',
              marginTop: '38px',
              overflow: 'auto'
            }
          }}
        >
          {/* Main Section */}
          <List className="menuItems p-1">
            <div className="p-3 py-2 item" role="button" onClick={() => setOpen(!open)}>
              <i className="bi bi-list fs-5"></i>
            </div>
            {['All Photos', 'All Videos', 'Highlights', 'Favorites'].map((item, index) => (
              <ListItem
                className={`item ${active === item ? 'active' : !active && item === 'All Photos' ? 'active' : ''}`}
                disablePadding
                key={item}
                sx={{ display: 'block' }}
                onClick={() => {
                  navigate('/main/' + item)
                }}
                title={item}
              >
                <ListItemButton
                  sx={{
                    minHeight: 48,
                    px: 2.5,
                    justifyContent: open ? 'initial' : 'center'
                  }}
                >
                  <ListItemIcon role="button" sx={{ minWidth: 0, mr: open ? 3 : 'auto' }}>
                    {AllSideBarIcons[index] || ''}
                  </ListItemIcon>

                  {open && (
                    <ListItemText>
                      <span className="small">{item}</span>
                    </ListItemText>
                  )}
                </ListItemButton>
              </ListItem>
            ))}

            <ListItem
              className={`d-flex`}
              disablePadding
              onClick={() => setOpenFolders(!openFolders)}
            >
              <ListItemButton
                sx={{
                  minHeight: 48,
                  px: 2.5,
                  justifyContent: open ? 'initial' : 'center'
                }}
              >
                <ListItemIcon
                  role="button"
                  sx={{ minWidth: 0, mr: open ? 3 : 'auto' }}
                  onClick={() => {
                    !open && setOpen(true)
                    setOpenFolders(true)
                  }}
                >
                  <i className="bi bi-folder fs-6"></i>
                </ListItemIcon>

                {open && (
                  <ListItemText>
                    <span className="small">{'Folders'}</span>
                  </ListItemText>
                )}
                {open &&
                  (openFolders ? (
                    <i className="bi bi-chevron-up small"></i>
                  ) : (
                    <i className="bi bi-chevron-down small"></i>
                  ))}
              </ListItemButton>
            </ListItem>
            <div style={{ marginLeft: '17px' }}>
              {open &&
                openFolders &&
                ['Pictures', 'Desktop', 'Downloads', 'Videos', 'OneDrive'].map((item) => (
                  <ListItem
                    className={`item ${active === item ? 'active' : ''}`}
                    disablePadding
                    key={item}
                    sx={{ display: 'block' }}
                    onClick={() => {
                      navigate('/main/' + item)
                    }}
                  >
                    <ListItemButton
                      sx={{
                        minHeight: 48,
                        px: 2.5,
                        justifyContent: open ? 'initial' : 'center'
                      }}
                    >
                      <ListItemIcon role="button" sx={{ minWidth: 0, mr: open ? 3 : 'auto' }}>
                        <i
                          className="bi bi-folder2 fs-6"
                          style={{ color: 'var(--text-light)' }}
                        ></i>
                      </ListItemIcon>

                      {open && (
                        <ListItemText>
                          <span className="small" style={{ color: 'var(--text-light)' }}>
                            {item}
                          </span>
                        </ListItemText>
                      )}
                    </ListItemButton>
                  </ListItem>
                ))}
            </div>

            {['Mobile sync', 'Settings'].map((item, index) => (
              <ListItem
                className={`item ${active === item ? 'active' : ''}`}
                disablePadding
                key={item}
                onClick={() => {
                  navigate('/main/' + item)
                }}
                sx={{
                  display: 'block'
                }}
              >
                <ListItemButton
                  sx={{
                    minHeight: 48,
                    px: 2.5,
                    justifyContent: open ? 'initial' : 'center'
                  }}
                >
                  <ListItemIcon role="button" sx={{ minWidth: 0, mr: open ? 3 : 'auto' }}>
                    {AllSideBarIcons[index + 4] || ''}
                  </ListItemIcon>

                  {open && (
                    <ListItemText>
                      <span className="small">{item}</span>
                    </ListItemText>
                  )}
                </ListItemButton>
              </ListItem>
            ))}
          </List>

          <Box sx={{ flexGrow: 1 }} />

          {/* User Profile at Bottom */}
          <Box
            sx={{
              p: 2,
              display: 'flex',
              gap: 1,
              alignItems: 'center',
              justifyContent: open ? 'flex-start' : 'center'
            }}
          >
            <Avatar sx={{ width: 35, height: 35 }} />
            {open && (
              <Box>
                <div>Austine Oduk</div>
                <div className="small m-0" style={{ color: 'var(--text-light)' }}>
                  austine.oduk00@gmail.com
                </div>
              </Box>
            )}
          </Box>
        </Drawer>

        {/* Main Content */}
        <Box component="main" className="m-0 p-3" sx={{ flexGrow: 1 }}>
          {active === 'Favorites' && (
            <div className="mt-5">
              <div>
                <h5>
                  <i className="bi bi-heart-fill"></i> &nbsp;<strong>Favorites</strong>
                </h5>
                <p style={{ color: 'var(--text-light)' }}>{AllImages?.length || 0} favorites</p>
              </div>
              <div className="p-2 px-0">
                <div className="mb-2">November, 2025</div>
                <hr />
                {loading ? (
                  <div className="d-flex gap-2 flex-column align-items-center justify-content-center">
                    <CircularProgress size={25} />
                    Loading images...
                  </div>
                ) : (
                  <List
                    className="p-0"
                    style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}
                  >
                    {allFavorites?.map((item, index) => (
                      <ListItem
                        className="p-0 h-auto position-relative"
                        key={index}
                        onClick={() => {
                          const encodedPath = encodeURIComponent(`${item.path}`)
                          navigate(`/file/${encodedPath}`, {
                            state: {
                              imagesArray: allFavorites.map((i) => `${i.path}`),
                              index: index
                            }
                          })
                        }}
                        sx={{
                          width: '100%',
                          aspectRatio: '16/10', // or whatever you prefer
                          backgroundColor: 'var(--background-light)', // placeholder
                          overflow: 'hidden'
                        }}
                      >
                        {item.path.endsWith('.mp4') && (
                          <div
                            role="button"
                            className="w-100 h-100 position-absolute d-flex justify-content-center align-items-center"
                            style={{
                              position: 'absolute',
                              top: '50%',
                              left: '50%',
                              color: 'white',
                              transform: 'translate(-50%, -50%)',
                              backgroundColor: 'rgba(0, 0, 0, 0.3)'
                            }}
                          >
                            <i className="bi bi-play-btn fs-4" role="button"></i>
                          </div>
                        )}
                        <img
                          src={`${item.path.endsWith('.mp4') ? `image-res:///C:/Users/austi/.videoThumbs/${decodeURIComponent(item.title.replace('.mp4', ''))}.png` : item.path.replace(/%5C/g, '/')}`}
                          alt={item.title}
                          title={item.title}
                          className="rounded-3 shadow img-fluid object-center"
                          style={{
                            width: '100%',
                            height: '100%',
                            cursor: 'pointer',
                            objectFit: 'cover'
                          }}
                          loading="lazy"
                        />
                      </ListItem>
                    ))}
                  </List>
                )}
              </div>
            </div>
          )}

          {active === 'Highlights' && (
            <div className="mt-5">
              <div>
                <h5>
                  <i className="bi bi-star"></i> &nbsp;<strong>Higlights</strong>
                </h5>
                <p style={{ color: 'var(--text-light)' }}>{AllImages?.length || 0} highlights</p>
              </div>
              <div className="p-2 px-0">
                <div className="mb-2">November, 2025</div>
                <hr />
                <ImageList gap={15} variant="quilted" cols={4}>
                  {AllImages?.slice(0, 2).map((item, index) => (
                    <ImageListItem
                      className="shadow"
                      role="button"
                      key={index}
                      cols={item.cols || 1}
                      rows={item.rows || 1}
                    >
                      <div
                        className="position-absolute p-2 h-100 w-100 d-flex flex-column justify-content-end"
                        style={{ background: 'linear-gradient(to top, black 0%, transparent 50%)' }}
                      >
                        <div className="fw-bold">My November Recap</div>
                        <small>November, 2025</small>
                      </div>
                      <img
                        src={`image-res:///${encodeURIComponent(item.path).replace(/%5C/g, '/')}`}
                        alt={item.title}
                        loading="lazy"
                        className="rounded-3"
                      />
                    </ImageListItem>
                  ))}
                </ImageList>
              </div>
            </div>
          )}

          {(active === 'All Photos' || !active) && (
            <div className="mt-5">
              <div>
                <div className="d-flex justify-content-between align-items-center">
                  <h5>
                    <i className="bi bi-images"></i> &nbsp;<strong>All Photos</strong>
                  </h5>
                  <div className="d-flex gap-4 px-3">
                    <i role="button" className="bi bi-play-btn fs-5"></i>
                    <i role="button" className="bi bi-arrow-down-up fs-5"></i>
                    <i role="button" className="bi bi-cloud-arrow-up fs-5"></i>
                  </div>
                </div>
                <p style={{ color: 'var(--text-light)' }}>{AllImages?.length || 0} photos</p>
              </div>
              <div className="p-2 px-0">
                <div className="mb-2">November 19, 2025</div>
                <hr />
                {loading ? (
                  <div className="d-flex gap-2 flex-column align-items-center justify-content-center">
                    <CircularProgress size={25} />
                    Loading images...
                  </div>
                ) : (
                  <List
                    className="p-0"
                    style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}
                  >
                    {AllImages.length > 0 ? (
                      AllImages.map((item, index) => (
                        <ListItem
                          className="p-0 h-auto"
                          key={index}
                          onClick={() => {
                            const encodedPath = encodeURIComponent(`image-res:///${item.path}`)
                            navigate(`/file/${encodedPath}`, {
                              state: {
                                imagesArray: AllImages.map((i) => `image-res:///${i.path}`),
                                index: index
                              }
                            })
                          }}
                          sx={{
                            width: '100%',
                            aspectRatio: '16/10', // or whatever you prefer
                            backgroundColor: 'var(--background-light)', // placeholder
                            overflow: 'hidden'
                          }}
                        >
                          <img
                            src={`image-res:///${encodeURIComponent(item.path).replace(/%5C/g, '/')}`}
                            alt={item.title}
                            className="rounded-3 shadow img-fluid object-center"
                            style={{
                              width: '100%',
                              height: '100%',
                              cursor: 'pointer',
                              objectFit: 'cover'
                            }}
                            loading="lazy"
                          />
                        </ListItem>
                      ))
                    ) : (
                      <div className="w-100 mt-4 mb-4 text-center p-4">
                        <p className="text-muted">Nothing Here!</p>
                      </div>
                    )}
                  </List>
                )}
              </div>
            </div>
          )}
          {active === 'All Videos' && (
            <div className="mt-5">
              <div>
                <div className="d-flex justify-content-between align-items-center">
                  <h5>
                    <i className="bi bi-camera-video"></i> &nbsp;<strong>All Videos</strong>
                  </h5>
                  <div className="d-flex gap-4 px-3">
                    <i role="button" className="bi bi-play-btn fs-5"></i>
                    <i role="button" className="bi bi-arrow-down-up fs-5"></i>
                    <i role="button" className="bi bi-cloud-arrow-up fs-5"></i>
                  </div>
                </div>
                <p style={{ color: 'var(--text-light)' }}>{AllVideos?.length || 0} videos</p>
              </div>

              <div className="p-2 px-0">
                <div className="mb-2">November 19, 2025</div>
                <hr />
                {loadingVideos ? (
                  <div className="d-flex gap-2 flex-column align-items-center justify-content-center">
                    <CircularProgress size={25} />
                    Loading videos...
                  </div>
                ) : (
                  <List
                    className="p-0"
                    style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}
                  >
                    {AllVideos.length > 0 ? (
                      AllVideos.map((item, index) => (
                        <ListItem
                          className="p-0 h-auto position-relative"
                          key={index}
                          onClick={() => {
                            const encodedPath = encodeURIComponent(`${item.path}`)
                            navigate(`/file/${encodedPath}`, {
                              state: {
                                imagesArray: AllVideos.map((i) => `${i.path}`),
                                index: index
                              }
                            })
                          }}
                          sx={{
                            width: '100%',
                            backgroundColor: 'var(--background-light)' // placeholder
                          }}
                        >
                          <div
                            role="button"
                            className="w-100 h-100 position-absolute d-flex justify-content-center align-items-center"
                            style={{
                              position: 'absolute',
                              top: '50%',
                              left: '50%',
                              color: 'white',
                              transform: 'translate(-50%, -50%)',
                              backgroundColor: 'rgba(0, 0, 0, 0.3)'
                            }}
                          >
                            <i className="bi bi-play-btn fs-4" role="button"></i>
                          </div>
                          <img
                            src={item.thumbnail?.replace(/%5C/g, '/') || ''}
                            alt={item.title}
                            title={item.title}
                            className="rounded-3 shadow img-fluid object-center"
                            style={{
                              width: '100%',
                              cursor: 'pointer',
                              objectFit: 'cover',
                              aspectRatio: '16/10'
                            }}
                            loading="lazy"
                          />
                        </ListItem>
                      ))
                    ) : (
                      <div className="w-100 mt-4 mb-4 text-center p-4">
                        <p className="text-muted">Nothing Here!</p>
                      </div>
                    )}
                  </List>
                )}
              </div>
            </div>
          )}

          {active === 'Mobile sync' && (
            <div className="mt-5">
              <div>
                <h5>
                  <i className="bi bi-phone"></i> &nbsp;<strong>Mobile sync</strong>
                </h5>
                <p style={{ color: 'var(--text-light)' }}>Scan to sync mobile photos to this pc</p>
              </div>
              <div className="p-2 px-0">
                <div className="mb-2 ">
                  Today <i className="bi bi-phone"></i>
                </div>
                <hr />
                <div className="w-100 mt-4 mb-4 text-center p-4">
                  <p className="text-muted">Coming Soon!</p>
                </div>
              </div>
            </div>
          )}

          {active === 'Settings' && (
            <div className="mt-5">
              <div>
                <h5>
                  <i className="bi bi-gear"></i> &nbsp;<strong>Settings</strong>
                </h5>
                <p style={{ color: 'var(--text-light)' }}>
                  Configure applictaion preferences and settings.
                </p>
              </div>
              <div className="p-2 px-0">
                <div className="mb-2">
                  <i className="bi bi-droplet-fill fs-6"></i>&nbsp; Theme
                </div>
                <div className="d-flex gap-4">
                  <div
                    onClick={() => {
                      if (currentTheme !== 'dark') {
                        localStorage.setItem('theme', 'dark') // persist
                        setCurrentTheme('dark') // trigger re-render
                        setTheme('dark') // apply actual theme
                      }
                    }}
                    className="d-flex flex-column align-items-center gap-2"
                  >
                    <div
                      className={`${currentTheme === 'dark' ? 'active' : ''} rounded-2 shadow small p-3 mt-1 d-flex align-items-end text-light themeSelector`}
                      style={{ width: 200, height: 130 }}
                    >
                      Dark Theme
                    </div>
                    <FormControlLabel
                      value="dark"
                      control={<Radio checked={currentTheme == 'dark'} size="small" />}
                      label="Dark"
                      sx={{
                        '& .MuiFormControlLabel-label': { fontSize: '.8rem' }
                      }}
                    />
                  </div>

                  <div
                    onClick={() => {
                      if (currentTheme !== 'light') {
                        localStorage.setItem('theme', 'light') // persist
                        setCurrentTheme('light') // trigger re-render
                        setTheme('light') // apply actual theme
                      }
                    }}
                    className="d-flex flex-column align-items-center gap-2"
                  >
                    <div
                      className={`${currentTheme == 'light' && 'active'} rounded-2 shadow small p-3 mt-1 d-flex align-items-end text-light themeSelectorLight`}
                      style={{ width: 200, height: 130 }}
                    >
                      Light Theme
                    </div>
                    <FormControlLabel
                      value="dark"
                      control={<Radio checked={currentTheme == 'light'} size="small" />}
                      label="Light"
                      sx={{
                        '& .MuiFormControlLabel-label': {
                          fontSize: '.8rem'
                        }
                      }}
                    />
                  </div>

                  <div
                    onClick={resetPreference}
                    className="d-flex flex-column align-items-center gap-2"
                  >
                    <div
                      className={`${currentTheme === 'auto' && 'active'} rounded-2 shadow small p-3 mt-1 d-flex align-items-end text-light themeSelectorSystem`}
                      style={{ width: 200, height: 130 }}
                    >
                      System Default Theme
                    </div>
                    <FormControlLabel
                      value="auto"
                      control={<Radio checked={currentTheme === 'auto'} size="small" />}
                      label="Auto"
                      sx={{
                        '& .MuiFormControlLabel-label': {
                          fontSize: '.8rem'
                        }
                      }}
                    />
                  </div>
                </div>
                <div className="mb-2 mt-4">
                  <i className="bi bi-palette fs-6"></i>&nbsp; Color Scheme
                </div>

                <div className="d-flex gap-4 flex-wrap">
                  {initialColors.map((color) => (
                    <div key={color.title} className="d-flex flex-column align-items-center gap-2">
                      <div
                        onClick={() => handleSelect(color)}
                        className={`${selected === color.title ? 'active' : ''} rounded-2 shadow small d-flex align-items-end text-light colorSelector`}
                        style={{
                          width: 200,
                          height: 130,
                          cursor: 'pointer',
                          background: `linear-gradient(45deg, var(--background-color) 0%, var(--background-color) 50%, ${color['primary-color']} 50%, ${color['primary-color']} 100% )`,
                          color: 'var(--text-color)',
                          padding: '0.5rem',
                          fontWeight: 'bold'
                        }}
                      >
                        {color.title} Color
                      </div>
                      <FormControlLabel
                        value={color.title}
                        control={<Radio checked={selected === color.title} size="small" />}
                        label={color.title}
                        sx={{ '& .MuiFormControlLabel-label': { fontSize: '.8rem' } }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* {active === 'Folders' && ( */}
          {(active === 'Desktop' ||
            active === 'Pictures' ||
            active === 'Downloads' ||
            active === 'Videos' ||
            active === 'OneDrive') && (
            <div className="mt-5">
              <div>
                <h5>
                  <i className="bi bi-folder"></i> &nbsp;
                  <strong>
                    Folders <i className="bi bi-chevron-right"></i> {active}
                  </strong>
                </h5>
                <p style={{ color: 'var(--text-light)' }}>
                  {filteredImages?.length || 0} photos & videos
                </p>
              </div>
              <div className="p-2 px-0">
                <div className="mb-2">November 19, 2025</div>
                <hr />

                <List
                  className="p-0"
                  style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}
                >
                  {filteredImages.length > 0 ? (
                    filteredImages.map((item, index) => (
                      <ListItem
                        className="p-0 h-auto"
                        key={index}
                        onClick={() => {
                          const encodedPath = encodeURIComponent(`image-res:///${item.path}`)
                          navigate(`/file/${encodedPath}`, {
                            state: {
                              imagesArray: filteredImages,
                              index: index
                            }
                          })
                        }}
                        sx={{
                          width: '100%',
                          aspectRatio: '16/10', // or whatever you prefer
                          backgroundColor: 'var(--background-light)', // placeholder
                          overflow: 'hidden'
                        }}
                      >
                        <img
                          src={
                            item.path.endsWith('.mp4')
                              ? item.thumbnail?.replace(/%5C/g, '/')
                              : `image-res:///${encodeURIComponent(item.path).replace(/%5C/g, '/')}`
                          }
                          alt={item.title}
                          className="rounded-3 shadow img-fluid object-center"
                          style={{
                            width: '100%',
                            height: '100%',
                            cursor: 'pointer',
                            objectFit: 'cover'
                          }}
                          loading="lazy"
                        />
                      </ListItem>
                    ))
                  ) : (
                    <div className="w-100 mt-4 mb-4 text-center p-4">
                      <p className="text-muted">Nothing Here!</p>
                    </div>
                  )}
                </List>
              </div>
            </div>
          )}
        </Box>
      </Box>
    </div>
  )
}
PageContent.propTypes = {
  setTheme: PropTypes.func.isRequired // declare it’s a function
}
