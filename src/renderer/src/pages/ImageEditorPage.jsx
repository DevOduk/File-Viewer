import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import RangeSlider from '../components/CustomeSlider'
import StaticMap from '../assets/utilities/StaticMap'

const cleanFileName = (fullPath) => {
  if (!fullPath || typeof fullPath !== 'string') {
    return 'Unknown'
  }

  const cleanPath = fullPath.replace(/^\/file\/image-res:\/\//, '')
  const fileName = cleanPath.split(/[/\\]/).pop()

  return fileName || 'Unknown'
}

function ImageEditorPage() {
  const { filename } = useParams()
  const imageSrc = decodeURIComponent(filename)
  const navigate = useNavigate()
  const decodedFilename = filename ? decodeURIComponent(filename) : ''
  const [properties, setProperties] = useState('Crop')
  const [brightness, setBrightness] = useState(0)
  const [contrast, setContrast] = useState(0)
  const [imageDetails, setImageDetails] = useState()
  const canvasRef = useRef(null)

  // const [ctx, setCtx] = useState(null)
  // const [originalImg, setOriginalImg] = useState(null)
  const [showOriginal, setShowOriginal] = useState(false)
  const [crop, setCrop] = useState(null)

  const [aspect, setAspect] = useState('free') // free | square | tall | wide
  const containerRef = useRef(null)
  const isDragging = useRef(null)

  const [canvasBounds, setCanvasBounds] = useState(null)

  useEffect(() => {
    const updateCanvasBounds = () => {
      if (!canvasRef?.current) return

      // update DOM bounds always
      const rect = canvasRef.current.getBoundingClientRect()
      setCanvasBounds(rect)

      // if crop not initialized yet, skip
      if (!crop) return

      const maxX = canvasRef.current.width - crop.width
      const maxY = canvasRef.current.height - crop.height

      // clamp
      const clampedX = Math.max(0, Math.min(crop.x, maxX))
      const clampedY = Math.max(0, Math.min(crop.y, maxY))

      // only update crop if changed
      if (clampedX !== crop.x || clampedY !== crop.y) {
        setCrop((prev) => ({
          ...prev,
          x: clampedX,
          y: clampedY
        }))
      }
    }

    updateCanvasBounds()
    window.addEventListener('resize', updateCanvasBounds)

    return () => window.removeEventListener('resize', updateCanvasBounds)
  }, [canvasRef, crop])

  useEffect(() => {
    if (!canvasRef?.current || !canvasBounds) return

    const scaleX = canvasRef?.current?.width / canvasBounds?.width
    const scaleY = canvasRef?.current?.height / canvasBounds?.height

    setCrop({
      x: scaleX,
      y: scaleY,
      width: canvasBounds?.width * scaleX,
      height: canvasBounds?.height * scaleY
    })
  }, [canvasBounds, canvasRef])

  const getAspect = () => {
    switch (aspect) {
      case 'square':
        return 1
      case 'wide':
        return 16 / 9
      case 'tall':
        return 3 / 4
      default:
        return null // free
    }
  }

  const startDrag = (e, type) => {
    e.preventDefault()
    isDragging.current = {
      type,
      startX: e.clientX,
      startY: e.clientY,
      initial: { ...crop }
    }
  }

  const onMouseMove = (e) => {
    if (!isDragging.current) return
    if (!canvasRef?.current) return

    // 1. get canvas bounds once
    const canvasBounds = canvasRef.current?.getBoundingClientRect()

    // 2. DOM delta movement
    const dx = e.clientX - isDragging.current?.startX
    const dy = e.clientY - isDragging.current?.startY

    // 3. convert DOM → canvas units
    const scaleX = canvasRef.current?.width / canvasBounds.width
    const scaleY = canvasRef.current?.height / canvasBounds.height

    const dxCanvas = dx * scaleX
    const dyCanvas = dy * scaleY

    const A = getAspect()

    // 4. pull initial crop
    let { x, y, width, height } = isDragging.current.initial

    // 5. switch purely in canvas coordinate space
    switch (isDragging.current?.type) {
      case 'move':
        x += dxCanvas
        y += dyCanvas
        break

      case 'right':
        width += dxCanvas
        if (A) height = width / A
        break

      case 'bottom':
        height += dyCanvas
        if (A) width = height * A
        break

      case 'left':
        x += dxCanvas
        width -= dxCanvas
        if (A) height = width / A
        break

      case 'top':
        y += dyCanvas
        height -= dyCanvas
        if (A) width = height * A
        break
    }

    // 6. minimum size
    if (width < 30) width = 30
    if (height < 30) height = 30

    // 7. clamp to canvas
    const maxX = canvasRef.current?.width
    const maxY = canvasRef.current?.height

    if (x < 0) x = 0
    if (y < 0) y = 0
    if (x + width > maxX) x = maxX - width
    if (y + height > maxY) y = maxY - height

    // 8. commit
    setCrop({ x, y, width, height })
  }

  const stopDrag = () => {
    isDragging.current = null
  }
  useEffect(() => {
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', stopDrag)
    return () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', stopDrag)
    }
  }, [])

  // Handle aspect ratio changes by reshaping the crop box
  useEffect(() => {
    if (!crop || !canvasRef.current) return

    const A = getAspect()
    if (!A) return // free aspect, no change needed

    // Keep width fixed and adjust height based on new aspect ratio
    let newWidth = crop.width
    let newHeight = newWidth / A

    // Make sure it fits in canvas
    const maxX = canvasRef.current.width
    const maxY = canvasRef.current.height

    if (newHeight > maxY) {
      newHeight = maxY
      newWidth = newHeight * A
    }

    // Center the crop box if it goes out of bounds
    let newX = crop.x
    let newY = crop.y

    if (newX + newWidth > maxX) {
      newX = maxX - newWidth
    }
    if (newY + newHeight > maxY) {
      newY = maxY - newHeight
    }

    if (newX < 0) newX = 0
    if (newY < 0) newY = 0

    setCrop({
      x: newX,
      y: newY,
      width: newWidth,
      height: newHeight
    })
  }, [aspect])

  console.log('canvas item current: ', canvasRef.current?.getBoundingClientRect())

  useEffect(() => {
    if (!imageSrc.endsWith('.mp4')) {
      window.api
        .getImageInfo(imageSrc)
        .then((info) => setImageDetails(info))
        .catch((err) => console.error(err))
    } else {
      setImageDetails({ name: imageSrc.split('/').pop(), width: 0, height: 0, size: 0 })
    }
  }, [imageSrc])

  const hasGPS = imageDetails?.exif?.GPSLatitude && imageDetails?.exif?.GPSLongitude

  useEffect(() => {
    if (!canvasRef.current || !decodedFilename) return

    const img = new Image()
    img.src = decodedFilename

    img.onload = () => {
      const c = canvasRef?.current
      const ctx = c.getContext('2d')

      const parent = c.parentElement
      const pW = parent.clientWidth
      const pH = parent.clientHeight

      // Fit image proportionally
      let w = img.width
      let h = img.height
      const ratio = Math.min(pW / w, pH / h)

      w *= ratio
      h *= ratio

      // Set canvas size
      c.width = w
      c.height = h

      ctx.clearRect(0, 0, w, h)
      ctx.drawImage(img, 0, 0, w, h)

      const initialCrop = {
        x: 10,
        y: 10,
        width: c?.width,
        height: c?.height
      }

      setCrop(initialCrop)
    }
  }, [decodedFilename])

  const canvasPreviewFilter = `brightness(${100 + brightness}%) saturate(${100 + contrast}%)`

  return (
    <div className="p-2 d-flex flex-column" style={{ height: 'calc(100vh - 38px)' }}>
      <div className="d-flex justify-content-between mt-3 mb-3 px-4  align-items-center">
        <div className="w-100 d-flex gap-2 align-items-center flex-grow-1">
          <i role="button" title="Rotate" className="bi bi-zoom-in fs-5 me-2 ms-2"></i>
          <i role="button" title="Rotate" className="bi bi-zoom-out fs-5 me-2 ms-2"></i>
          <i
            role="button"
            title="Undo (ctrl z)"
            className="bi bi-arrow-counterclockwise fs-5 me-2 ms-2"
          ></i>
          <i
            role="button"
            title="Redo (ctrl y)"
            className="bi bi-arrow-clockwise fs-5 me-2 ms-2"
          ></i>
          <span>100%</span>
        </div>
        <div className="w-100 activeEdit d-flex  position-relative gap-2 align-items-center flex-grow-1 justify-content-center">
          <i
            role="button"
            title="Crop"
            className={`bi bi-crop fs-5 me-2 ms-2 ${properties === 'Crop' && 'fm'}`}
            onClick={() => setProperties('Crop')}
          ></i>
          <i
            role="button"
            title="Rotate Right"
            className={`bi bi-arrow-clockwise fs-5 me-2 ms-2 ${properties === 'Rotate 90' && 'fm'}`}
            onClick={() => setProperties('Rotate 90')}
          ></i>
          <i
            role="button"
            title="Brightness"
            className={`bi bi-sun fs-5 me-2 ms-2 ${properties === 'Brightness' && 'fm'}`}
            onClick={() => setProperties('Brightness')}
          ></i>
          <i
            role="button"
            title="Contrast"
            className={`bi bi-highlights fs-5 me-2 ms-2 ${properties === 'Contrast' && 'fm'}`}
            onClick={() => setProperties('Contrast')}
          ></i>
          <i
            role="button"
            title="Edit"
            className={`bi bi-pen fs-5 me-2 ms-2 ${properties === 'Edit' && 'fm'}`}
            onClick={() => setProperties('Edit')}
          ></i>
        </div>

        <div className="w-100 d-flex gap-2 align-items-center flex-grow-1 justify-content-end">
          <button
            className="p-0 d-flex gap-2 rounded-2 border-0 outline-0 px-4 align-items-center text-light"
            style={{ height: 30, backgroundColor: 'var(--primary-color)' }}
            onClick={() => navigate('/edit' + location.pathname)}
          >
            <i className="bi bi-pencil-square"></i>
            Save changes
          </button>
          <button
            className="p-0 bg-transparent d-flex gap-2 rounded-2 outline-0 px-4 align-items-center"
            style={{
              height: 30,
              color: 'var(--text-color)',
              border: '1px solid var(--text-color)'
            }}
            onClick={() => navigate('/edit' + location.pathname)}
          >
            <i className="bi bi-floppy"></i>
            Save as
          </button>
          <button
            className="p-0 bg-transparent border border-danger d-flex gap-2 rounded-2 outline-0 px-4 align-items-center text-danger"
            style={{ height: 30 }}
            onClick={() => navigate('/edit' + location.pathname)}
          >
            Reset
          </button>
        </div>
      </div>
      <div
        className="flex-grow-1 d-flex imageView w-100 d-flex justify-content-center align-items-center"
        style={{ overflow: 'hidden', minHeight: 0 }}
      >
        {/* <div
          className="position-relative h-100 p-3 d-flex imageView w-100 d-flex justify-content-center align-items-center"
          style={{ overflow: 'hidden', minHeight: 0 }}
        >
          <img
            className="img-fluid shadow"
            src={decodedFilename}
            role="button"
            style={{
              maxHeight: '100%',
              maxWidth: '100%',
              objectFit: 'contain'
            }}
          />
        </div> */}
        <div
          className="position-relative h-100 p-0 d-flex imageView w-100 justify-content-center align-items-center"
          style={{
            overflow: 'hidden',
            minHeight: 0,
            filter: 'none',
            transition: '.15s linear'
          }}
          ref={containerRef}
        >
          {/* CANVAS */}
          <canvas
            ref={canvasRef}
            className="shadow border position-relative"
            style={{
              maxHeight: '100%',
              maxWidth: '100%',
              objectFit: 'contain',
              filter: canvasPreviewFilter,
              transition: '.15s linear'
            }}
          />

          {/* Crop Overlay */}
          {canvasRef.current &&
            properties === 'Crop' &&
            canvasBounds &&
            crop &&
            (() => {
              const canvasBounds = canvasRef.current.getBoundingClientRect()
              const scaleX = canvasBounds.width / canvasRef.current.width
              const scaleY = canvasBounds.height / canvasRef.current.height

              const displayX = crop.x * scaleX
              const displayY = crop.y * scaleY
              const displayWidth = crop.width * scaleX
              const displayHeight = crop.height * scaleY

              return (
                <div
                  className="crop-box"
                  style={{
                    position: 'fixed',
                    top: canvasBounds.top,
                    left: canvasBounds.left,
                    width: canvasBounds.width,
                    height: canvasBounds.height,
                    border: '2px dotted white',
                    cursor: 'move',
                    zIndex: 50
                  }}
                  onMouseDown={(e) => startDrag(e, 'move')}
                >
                  {/* Outer masks */}
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: displayY,
                      backgroundColor: 'rgba(0,0,0,0.4)'
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: displayY + displayHeight,
                      left: 0,
                      width: '100%',
                      height: `calc(100% - ${displayY + displayHeight}px)`,
                      backgroundColor: 'rgba(0,0,0,0.4)'
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: displayY,
                      left: 0,
                      width: displayX,
                      height: displayHeight,
                      backgroundColor: 'rgba(0,0,0,0.4)'
                    }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: displayY,
                      left: displayX + displayWidth,
                      width: `calc(100% - ${displayX + displayWidth}px)`,
                      height: displayHeight,
                      backgroundColor: 'rgba(0,0,0,0.4)'
                    }}
                  />

                  {/* Inner editable crop area */}
                  <div
                    className="crop-inner"
                    style={{
                      position: 'absolute',
                      top: displayY,
                      left: displayX,
                      width: displayWidth,
                      height: displayHeight,
                      border: '2px solid var(--primary-color)',
                      cursor: 'move'
                    }}
                    onMouseDown={(e) => startDrag(e, 'move')}
                  >
                    <div className="handle handle-left" onMouseDown={(e) => startDrag(e, 'left')} />
                    <div
                      className="handle handle-right"
                      onMouseDown={(e) => startDrag(e, 'right')}
                    />
                    <div className="handle handle-top" onMouseDown={(e) => startDrag(e, 'top')} />
                    <div
                      className="handle handle-bottom"
                      onMouseDown={(e) => startDrag(e, 'bottom')}
                    />
                  </div>
                </div>
              )
            })()}

          {/* ORIGINAL OVERLAY FOR COMPARISON */}
          {showOriginal && (
            <img
              src={decodedFilename}
              className="img-fluid shadow"
              style={{
                maxHeight: '100%',
                maxWidth: '100%',
                filter: 'none',
                objectFit: 'contain',
                pointerEvents: 'none',
                zIndex: 10
              }}
            />
          )}

          {/* SHOW ORIGINAL BUTTON */}
          <button
            className="position-absolute bottom-0 end-0 m-3 btn btn-sm btn-dark"
            onMouseDown={() => setShowOriginal(true)}
            onMouseUp={() => setShowOriginal(false)}
            onMouseLeave={() => setShowOriginal(false)}
            style={{
              zIndex: 55
            }}
          >
            <i className="bi bi-image" role="button"></i> Original
          </button>
        </div>

        <div
          className="position-relative border-0 overflow-hidden h-100"
          style={{ width: properties === 'Edit' ? '475px' : 0, transition: '.3s ease' }}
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
              <strong>Edit Image</strong>
              <i
                className="bi bi-x-lg fw-bold"
                title="Exit"
                role="button"
                onClick={() => setProperties('Crop')}
              ></i>
            </h6>
            <div className="d-flex gap-3 align-items-start mt-3">
              <i className="bi bi-image fs-6" role="button"></i>{' '}
              <div className="d-flex flex-column">
                <div className="">Name</div>
                <span className="small" style={{ color: 'var(--text-light)' }}>
                  {imageDetails?.title || cleanFileName(imageDetails?.name)}
                </span>
              </div>
            </div>
            <div className="d-flex gap-3 align-items-start mt-2">
              <i className="bi bi-calendar-date fs-6" role="button"></i>{' '}
              <div className="d-flex flex-column">
                <div className="">Date Created</div>
                <span className="small" style={{ color: 'var(--text-light)' }}>
                  {new Date(imageDetails?.created).toLocaleString() || 'N/A'}
                </span>
              </div>
            </div>

            <div className="d-flex gap-3 align-items-start mt-2">
              <i className="bi bi-geo-alt fs-6" role="button"></i>{' '}
              <div className="d-flex flex-column w-100">
                <div className="">Location</div>
                <span className="small" style={{ color: 'var(--text-light)' }}>
                  Lat:
                  {(imageDetails?.exif && imageDetails?.exif?.GPSLatitude) || 'N/A'}, Long:
                  {(imageDetails?.exif && imageDetails?.exif?.GPSLongitude) || 'N/A'}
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
              <i className="bi bi-floppy fs-6" role="button"></i>{' '}
              <div className="d-flex flex-column">
                <div className="">Size Info</div>
                <span className="small" style={{ color: 'var(--text-light)' }}>
                  {imageDetails?.width} x {imageDetails?.height}{' '}
                </span>
              </div>
            </div>

            <div className="d-flex gap-3 align-items-start mt-2">
              <i className="bi bi-camera fs-6" role="button"></i>{' '}
              <div className="d-flex flex-column">
                <div className="">Device Info</div>
                <div className="small" style={{ color: 'var(--text-light)' }}>
                  <div>
                    {imageDetails?.exif && Object.keys(imageDetails.exif).length > 0 ? (
                      <>
                        {Object.entries(imageDetails.exif).map(([key, value]) => (
                          <div className="p-1 ps-2" key={key}>
                            <strong>{key}:</strong> {String(value)}
                          </div>
                        ))}
                      </>
                    ) : (
                      'Not Available!'
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="d-flex gap-3 align-items-start mt-2">
              <i className="bi bi-file-earmark fs-6" role="button"></i>{' '}
              <div className="d-flex flex-column">
                <div className="">Source</div>
                <span className="small" style={{ color: 'var(--text-light)' }}>
                  {imageDetails?.width} x {imageDetails?.height}{' '}
                </span>
              </div>
            </div>

            <div className="d-flex gap-3 align-items-start mt-2">
              <i className="bi bi-folder fs-6" role="button"></i>{' '}
              <div className="d-flex flex-column">
                <div className="">File Path</div>
                <span
                  className="small d-flex w-100 gap-2 overflow-auto"
                  style={{ color: 'var(--primary-color)' }}
                >
                  {imageDetails?.fullPath} <i className="bi bi-clipboard" role="button"></i>{' '}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="d-flex justify-content-between mt-2 px-4  align-items-center">
        {properties == 'Crop' ? (
          <div className="w-100 d-flex gap-3 align-items-center flex-grow-1 justify-content-center">
            <strong>Aspect Ratio:</strong>
            <span
              onClick={() => setAspect('free')}
              className="d-flex gap-2 align-items-center"
              title="Free"
              role="button"
              style={{ color: aspect === 'free' ? 'var(--primary-color)' : 'var(--text-color)' }}
            >
              <i role="button" className="bi bi-fullscreen fs-6 me-2 ms-2"></i>{' '}
              <span
                role="button"
                style={{ color: aspect === 'free' ? 'var(--primary-color)' : 'var(--text-light)' }}
              >
                Free
              </span>
            </span>

            <span
              onClick={() => setAspect('square')}
              className="d-flex gap-2 align-items-center"
              title="Square"
              role="button"
              style={{ color: aspect === 'square' ? 'var(--primary-color)' : 'var(--text-color)' }}
            >
              <i role="button" className="bi bi-square fs-6 me-2 ms-2"></i>{' '}
              <span
                role="button"
                style={{
                  color: aspect === 'square' ? 'var(--primary-color)' : 'var(--text-light)'
                }}
              >
                1 : 1
              </span>
            </span>

            <span
              onClick={() => setAspect('wide')}
              className="d-flex gap-2 align-items-center"
              title="Wide"
              role="button"
              style={{ color: aspect === 'wide' ? 'var(--primary-color)' : 'var(--text-color)' }}
            >
              <i role="button" className="bi bi-aspect-ratio fs-5 me-2 ms-2"></i>{' '}
              <span
                role="button"
                style={{ color: aspect === 'wide' ? 'var(--primary-color)' : 'var(--text-light)' }}
              >
                16 : 9
              </span>
            </span>

            <span
              onClick={() => setAspect('tall')}
              className="d-flex gap-2 align-items-center"
              title="Tall"
              role="button"
              style={{ color: aspect === 'tall' ? 'var(--primary-color)' : 'var(--text-color)' }}
            >
              <i role="button" className="bi bi-file fs-5 me-2 ms-2"></i>{' '}
              <span
                role="button"
                style={{ color: aspect === 'tall' ? 'var(--primary-color)' : 'var(--text-light)' }}
              >
                3 : 4
              </span>
            </span>
          </div>
        ) : properties === 'Rotate 90' ? (
          <div className="w-100 d-flex gap-2 align-items-center flex-grow-1 justify-content-center">
            <i role="button" title="Rotate" className="bi bi-diamond fs-6 me-2 ms-2"></i>{' '}
          </div>
        ) : properties === 'Brightness' ? (
          <div className="w-100 d-flex gap-2 align-items-center flex-grow-1 justify-content-center">
            <RangeSlider min={-100} max={100} value={brightness} setValue={setBrightness} />{' '}
          </div>
        ) : properties === 'Contrast' ? (
          <div className="w-100 d-flex gap-2 align-items-center flex-grow-1 justify-content-center">
            <RangeSlider min={0} max={100} value={contrast} setValue={setContrast} />{' '}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export default ImageEditorPage
