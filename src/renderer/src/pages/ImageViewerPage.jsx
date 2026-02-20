// FULL UPDATED COMPONENT — UI NOT MODIFIED

import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useParams, useNavigate } from 'react-router-dom'
import StaticMap from '../assets/utilities/StaticMap'
import VideoPlayer from '../components/VideoPlayer'

const cleanFileName = (fullPath) => {
  if (!fullPath || typeof fullPath !== 'string') {
    return 'Unknown'
  }

  const cleanPath = fullPath.replace(/^\/file\/image-res:\/\//, '')
  const fileName = cleanPath.split(/[/\\]/).pop()

  return fileName || 'Unknown'
}

function getParentFolderName(filePath) {
  if (!filePath) return

  let normalizedPath = filePath?.replace(/\\/g, '/')
  let pathWithoutProtocol = normalizedPath?.replace(/^file:\/\/\//, '')

  let parts = pathWithoutProtocol?.split('/')
  parts.pop()
  const parentFolder = parts.pop()

  return parentFolder || 'Root Directory'
}

function ImageViewerPage() {
  const image = useRef()
  const { filename } = useParams()
  const location = useLocation()
  const navigate = useNavigate()

  // SAFE fallback for open-with
  const safeImages = location.state?.imagesArray?.length
    ? location.state.imagesArray
    : [decodeURIComponent(filename)]

  const safeIndex = typeof location.state?.index === 'number' ? location.state.index : 0

  const [currentIndex, setCurrentIndex] = useState(safeIndex)
  const imagesArray = Array.isArray(safeImages)
    ? safeImages.map((item) => {
        if (typeof item === 'string') return item

        if (item && typeof item === 'object' && item.path) {
          const p = item.path

          // If it's an image, wrap it
          if (p.match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
            return `image-res:///${p}`
          }

          // If it's a video, leave it raw
          return p
        }

        return String(item)
      })
    : []

  const containerRef = useRef()
  const [imageDetails, setImageDetails] = useState()
  const [imageSrc, setImageSrc] = useState('')
  const [isFavorite, setIsFavorite] = useState(false)
  const [menu, setMenu] = useState(false)
  const [properties, setProperties] = useState(false)
  const [menuPos, setMenuPos] = useState({ x: 0, y: 0 })
  const [scale, setScale] = useState(1)
  const [isDragging, setIsDragging] = useState(false)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [start, setStart] = useState({ x: 0, y: 0 })
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

  const isAtStart = currentIndex <= 0
  const isAtEnd = currentIndex >= imagesArray.length - 1

  const goTo = (i) => {
    const nextPath = encodeURIComponent(imagesArray[i])
    navigate(`/file/${nextPath}`, {
      replace: true,
      state: {
        imagesArray,
        index: i
      }
    })
    setCurrentIndex(i)
  }

  const next = () => {
    if (!isAtEnd) goTo(currentIndex + 1)
  }

  const prev = () => {
    if (!isAtStart) goTo(currentIndex - 1)
  }

  // refs
  const isDraggingRef = useRef(false)
  const startRef = useRef({ x: 0, y: 0 })
  const offsetRef = useRef({ x: 0, y: 0 })
  const scaleRef = useRef(1)
  const imgageRef = useRef(null)

  const videoSourceUrl = imageSrc.startsWith('image-res:///')
    ? imageSrc.replace('image-res:///', '')
    : imageSrc

  const isVideo = imageSrc.endsWith('.mp4')

  useEffect(() => {
    isDraggingRef.current = isDragging
    startRef.current = start
    offsetRef.current = offset
    scaleRef.current = scale
  }, [isDragging, start, offset, scale])

  useEffect(() => {
    if (filename) {
      const decoded = decodeURIComponent(filename)
      setImageSrc(decoded)
    }
  }, [filename])

  const handleMouseDown = useCallback((e) => {
    if (scaleRef.current <= 1) return

    isDraggingRef.current = true
    setIsDragging(true)

    setStart({
      x: e.clientX - offsetRef.current.x,
      y: e.clientY - offsetRef.current.y
    })
  }, [])

  const handleMouseMove = useCallback((e) => {
    if (!isDraggingRef.current) return

    const container = containerRef.current
    const img = image.current
    if (!container || !img) return

    const containerRect = container.getBoundingClientRect()

    const imgWidth = img.naturalWidth * scaleRef.current
    const imgHeight = img.naturalHeight * scaleRef.current

    const rawX = e.clientX - startRef.current.x
    const rawY = e.clientY - startRef.current.y

    const maxX = 0
    const minX = containerRect.width - imgWidth

    const maxY = 0
    const minY = containerRect.height - imgHeight

    const clampedX = clamp(rawX, minX, maxX)
    const clampedY = clamp(rawY, minY, maxY)

    setOffset({ x: clampedX, y: clampedY })
  }, [])

  const handleMouseUp = useCallback(() => {
    if (!isDraggingRef.current) return
    isDraggingRef.current = false
    setIsDragging(false)
  }, [])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    container.addEventListener('mousedown', handleMouseDown)
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)

    return () => {
      container.removeEventListener('mousedown', handleMouseDown)
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [handleMouseDown, handleMouseMove, handleMouseUp])

  useEffect(() => {
    if (imageSrc.trim() == '') return

    if (!imageSrc.endsWith('.mp4')) {
      window.api
        .getImageInfo(imageSrc)
        .then((info) => setImageDetails(info))
        .catch((err) => console.error(err))
    } else {
      setImageDetails({
        name: cleanFileName(imageSrc),
        width: 0,
        height: 0,
        size: 0,
        fullPath: imageSrc
      })
    }
  }, [imageSrc])

  const sizeInMB = (imageDetails?.size / (1024 * 1024)).toFixed(2)

  useEffect(() => {
    const raw = localStorage.getItem('favorites')
    const favorites = raw ? JSON.parse(raw) : []

    const exists = favorites.some((f) => f.path === imageSrc)
    setIsFavorite(exists)
  }, [imageSrc])

  const handleFavorite = (path, title) => {
    const raw = localStorage.getItem('favorites')
    const favorites = raw ? JSON.parse(raw) : []

    const exists = favorites.some((f) => f.path === path)

    let updated

    if (exists) {
      updated = favorites.filter((f) => f.path !== path)
      setIsFavorite(false)
    } else {
      updated = [...favorites, { path, title }]
      setIsFavorite(true)
    }

    localStorage.setItem('favorites', JSON.stringify(updated))
  }

  const zoomIn = () => setScale((prev) => Math.min(prev + 0.1, 5))
  const zoomOut = () => setScale((prev) => Math.max(prev - 0.1, 0.2))

  useEffect(() => {
    if (scale === 1) {
      setOffset({ x: 0, y: 0 })
    }
  }, [scale])

  const hasGPS = imageDetails?.exif?.GPSLatitude && imageDetails?.exif?.GPSLongitude

  return (
    <div className="p-2 d-flex" style={{ height: 'calc(100vh - 38px)' }}>
      <div className="p-2 flex-grow-1 d-flex flex-column">
        <div className="imageView w-100 d-flex flex-grow-1">
          {/* LEFT NAVIGATION CONTAINER */}
          <div
            className="p-3 fs-6 d-flex align-items-center"
            role="button"
            onClick={prev}
            style={{
              pointerEvents: isAtStart ? 'none' : 'auto',
              color: isAtStart ? 'var(--text-light)' : 'inherit'
            }}
          >
            <i className="bi bi-chevron-left" role="button"></i>
          </div>

          {/* IMAGE AREA */}
          <div
            className="imageView w-100 p-1 d-flex justify-content-center align-items-center"
            style={{ overflow: 'hidden', minHeight: 0 }}
          >
            <div
              ref={containerRef}
              className="d-flex flex-column h-100 justify-content-center"
              style={{
                width: '100%',
                maxHeight: '85vh',
                overflow: 'hidden',
                position: 'relative',
                cursor: isDragging ? 'grabbing' : 'grab'
              }}
              onClick={() => {
                if (menu) setMenu(false)
              }}
              onContextMenu={(e) => {
                e.preventDefault()
                const rect = containerRef.current.getBoundingClientRect()
                setMenuPos({ x: e.clientX - rect.left, y: e.clientY - rect.top })
                setMenu(true)
              }}
            >
              {menu && (
                <div
                  className="p-2 position-absolute pe-4 shadow d-flex flex-column gap-2 small"
                  style={{
                    zIndex: 10,
                    backgroundColor: 'var(--background-color)',
                    top: menuPos.y,
                    left: menuPos.x,
                    cursor: 'default'
                  }}
                >
                  <div>Copy</div>
                  <div>Edit</div>
                  <div>Copy Address</div>
                  <div>Use as Wallpaper</div>
                  <div>Rename</div>
                  <div role="button" onClick={() => setProperties(true)}>
                    Properties
                  </div>
                  <div>Delete</div>
                </div>
              )}

              {isVideo ? (
                <VideoPlayer
                  key="stable-player"
                  src={videoSourceUrl}
                  poster={`image-res:///C:/Users/austi/.videoThumbs/${decodeURIComponent(cleanFileName(videoSourceUrl).replace('.mp4', ''))}.png`}
                />
              ) : (
                <img
                  ref={imgageRef}
                  src={`${imageSrc}`}
                  alt=""
                  style={{
                    transform: `scale(${scale}) translate(${offset.x}px, ${offset.y}px)`,
                    transformOrigin: 'center center',
                    transition: isDragging ? 'none' : 'transform 0.1s ease-out',
                    objectFit: 'contain',
                    maxWidth: '100%',
                    maxHeight: '100%',
                    width: 'auto',
                    height: 'auto',
                    userSelect: 'none',
                    pointerEvents: 'none'
                  }}
                  draggable={false}
                />
              )}
            </div>
          </div>

          {/* RIGHT NAVIGATION CONTAINER */}
          <div
            className="p-3 fs-6 d-flex align-items-center"
            role="button"
            onClick={next}
            style={{
              pointerEvents: isAtEnd ? 'none' : 'auto',
              color: isAtEnd ? 'var(--text-light)' : 'inherit'
            }}
          >
            <i className="bi bi-chevron-right" role="button"></i>
          </div>
        </div>

        {/* BOTTOM TOOLBAR */}
        <div
          className="d-flex justify-content-between mt-2 p-0  align-items-center"
          style={{ background: 'var(--background-light)' }}
        >
          <div className="d-flex gap-2 align-items-center flex-grow-1">
            <i className="bi bi-image fs-5 me-2 ms-2" style={{ color: 'var(--text-light)' }}></i>
            <i
              role="button"
              title="Favorite"
              onClick={() => handleFavorite(imageSrc, imageDetails?.name)}
              className={`bi ${isFavorite ? 'bi-heart-fill' : 'bi-heart'} fs-5 me-2 ms-2`}
              style={{ color: isFavorite && 'red' }}
            ></i>

            <i
              role="button"
              title="Zoom In"
              className="bi bi-zoom-in fs-5 me-2 ms-2"
              onClick={zoomIn}
            ></i>
            <i
              role="button"
              title="Zoom Out"
              className="bi bi-zoom-out fs-5 me-2 ms-2"
              onClick={zoomOut}
            ></i>

            <span className="p-1" role="button" onClick={() => setScale(1)}>
              Reset
            </span>

            <span>{parseInt(scale * 100)}%</span>

            <div className="border me-2 ms-2" style={{ height: 20 }}></div>

            <span
              className="d-flex gap-1 align-items-center"
              style={{ color: 'var(--text-light)' }}
            >
              <i role="button" className="bi bi-aspect-ratio fs-6 me-2 ms-2"></i>
              {imageDetails?.width} x {imageDetails?.height}
            </span>

            <span
              className="d-flex gap-1 align-items-center"
              style={{ color: 'var(--text-light)' }}
            >
              <i role="button" className="bi bi-floppy fs-6 me-2 ms-2"></i> {sizeInMB} MB
            </span>
          </div>

          <div className="d-flex gap-2 px-3 align-items-center flex-grow-1 justify-content-end">
            <i
              role="button"
              title="Fullscreen"
              className="bi bi-arrows-angle-expand fs-5 me-2 ms-2"
            ></i>
          </div>
        </div>
      </div>

      {/* PROPERTIES PANEL */}
      <div
        className="position-relative overflow-hidden"
        style={{
          width: properties ? '400px' : 0,
          minWidth: properties ? '400px' : 0,
          transition: '.3s ease'
        }}
      >
        <div
          className="p-3 position-absolute top-0 h-100"
          style={{
            width: '100%',
            backgroundColor: 'var(--background-light)',
            overflowY: 'auto',
            transition: '.4s ease'
          }}
        >
          <h6 className="mt-2 mb-2 d-flex justify-content-between">
            <strong>Properties</strong>
            <i
              className="bi bi-x-lg fw-bold"
              title="Exit"
              role="button"
              onClick={() => setProperties(false)}
            ></i>
          </h6>

          <div className="d-flex gap-3 align-items-start mt-3">
            <i className="bi bi-image fs-6" role="button"></i>
            <div className="d-flex flex-column">
              <div>Name</div>
              <span className="small" style={{ color: 'var(--text-light)' }}>
                {imageDetails?.title || cleanFileName(imageDetails?.name)}
              </span>
            </div>
          </div>

          <div className="d-flex gap-3 align-items-start mt-2">
            <i className="bi bi-calendar-date fs-6" role="button"></i>
            <div className="d-flex flex-column">
              <div>Date Created</div>
              <span className="small" style={{ color: 'var(--text-light)' }}>
                {imageDetails?.created ? new Date(imageDetails?.created).toLocaleString() : 'N/A'}
              </span>
            </div>
          </div>

          <div className="d-flex gap-3 align-items-start mt-2">
            <i className="bi bi-geo-alt fs-6" role="button"></i>
            <div className="d-flex flex-column w-100">
              <div>Location</div>
              <span className="small" style={{ color: 'var(--text-light)' }}>
                Lat: {imageDetails?.exif?.GPSLatitude || 'N/A'}, Long:{' '}
                {imageDetails?.exif?.GPSLongitude || 'N/A'}
              </span>

              {hasGPS ? (
                <StaticMap
                  lat={imageDetails.exif.GPSLatitude}
                  lng={imageDetails.exif.GPSLongitude}
                />
              ) : (
                <div
                  className="py-5 mt-2 mb-3 small text-center text-danger"
                  style={{ backgroundColor: 'var(--text-color)' }}
                >
                  No Location Data
                </div>
              )}
            </div>
          </div>

          <div className="d-flex gap-3 align-items-start mt-2">
            <i className="bi bi-floppy fs-6" role="button"></i>
            <div className="d-flex flex-column">
              <div>Size Info</div>
              <span className="small" style={{ color: 'var(--text-light)' }}>
                {imageDetails?.width} x {imageDetails?.height} &nbsp; | &nbsp; {sizeInMB} MB
              </span>
            </div>
          </div>

          <div className="d-flex gap-3 align-items-start mt-2">
            <i className="bi bi-camera fs-6" role="button"></i>
            <div className="d-flex flex-column">
              <div>Device Info</div>
              <div className="small" style={{ color: 'var(--text-light)' }}>
                {imageDetails?.exif && Object.keys(imageDetails.exif).length > 0 ? (
                  <>
                    {Object.entries(imageDetails.exif).map(([key, value]) => (
                      <div className="p-1 ps-2" key={key}>
                        <strong>{key}:</strong> {String(value)}
                      </div>
                    ))}
                  </>
                ) : (
                  'Not Available'
                )}
              </div>
            </div>
          </div>

          <div className="d-flex gap-3 align-items-start mt-2">
            <i className="bi bi-file-earmark fs-6" role="button"></i>
            <div className="d-flex flex-column">
              <div>Source</div>
              <span className="small" style={{ color: 'var(--text-light)' }}>
                {getParentFolderName(imageDetails?.fullPath)}
              </span>
            </div>
          </div>

          <div className="d-flex gap-3 align-items-start mt-2">
            <i className="bi bi-folder fs-6" role="button"></i>
            <div className="d-flex flex-column">
              <div>File Path</div>
              <span
                className="small d-flex w-100 gap-2 overflow-auto"
                style={{ color: 'var(--primary-color)', maxWidth: 'calc(100% - 20px)' }}
              >
                {imageDetails?.fullPath} <i className="bi bi-clipboard" role="button"></i>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ImageViewerPage
