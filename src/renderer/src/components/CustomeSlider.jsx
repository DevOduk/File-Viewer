import PropTypes from 'prop-types'
import { useState, useRef, useCallback, useEffect } from 'react'

const calculateValue = (clientX, sliderElement, min, max) => {
  if (!sliderElement) return min

  const { left, width } = sliderElement.getBoundingClientRect()
  let normalizedPos = (clientX - left) / width
  normalizedPos = Math.max(0, Math.min(1, normalizedPos))

  const range = max - min
  const step = range / 100 // 100 steps across the range

  // Calculate value and round to step precision
  const value = min + normalizedPos * range
  const rounded = Math.round(value / step) * step

  // Round to 1 or 2 decimals depending on step size
  const decimals = step < 0.1 ? 2 : step < 1 ? 1 : 0
  return Number(rounded.toFixed(decimals))
}

// ----------------------------------------------
// FIXED: Proper controlled + uncontrolled hybrid
// ----------------------------------------------
const useDragSlider = (min, max, sliderRef, externalValue, externalSetValue) => {
  const [internalValue, setInternalValue] = useState(
    externalValue !== undefined ? externalValue : min
  )

  const isControlled = externalValue !== undefined
  const value = isControlled ? externalValue : internalValue
  const setValue = externalSetValue || setInternalValue

  const [isDragging, setIsDragging] = useState(false)

  // Sync external -> internal when NOT dragging
  useEffect(() => {
    if (!isDragging && isControlled) {
      setInternalValue(externalValue)
    }
  }, [externalValue, isDragging, isControlled])

  // Update local + parent in one place
  const update = useCallback(
    (clientX) => {
      const v = calculateValue(clientX, sliderRef.current, min, max)
      setInternalValue(v) // internal for smooth drag
      externalSetValue?.(v) // notify parent
    },
    [externalSetValue, min, max, sliderRef]
  )

  const onMove = useCallback(
    (clientX) => {
      if (isDragging) update(clientX)
    },
    [isDragging, update]
  )

  const startDrag = useCallback(
    (clientX) => {
      setIsDragging(true)
      update(clientX)
    },
    [update]
  )

  const stopDrag = useCallback(() => setIsDragging(false), [])

  useEffect(() => {
    if (!isDragging) return

    const move = (e) => onMove(e.clientX)
    const up = stopDrag
    const touchMove = (e) => onMove(e.touches[0].clientX)
    const touchEnd = stopDrag

    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
    window.addEventListener('touchmove', touchMove)
    window.addEventListener('touchend', touchEnd)

    return () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseup', up)
      window.removeEventListener('touchmove', touchMove)
      window.removeEventListener('touchend', touchEnd)
    }
  }, [isDragging, onMove, stopDrag])

  return { value, setValue, startDrag, isDragging }
}

// -------------------------------------------------------
// RANGE SLIDER COMPONENT
// -------------------------------------------------------
const RangeSlider = ({ min = -100, max = 100, value, setValue }) => {
  const sliderRef = useRef(null)

  const {
    value: sliderValue,
    setValue: updateValue,
    startDrag,
    isDragging
  } = useDragSlider(min, max, sliderRef, value, setValue)

  const range = max - min
  const centerValue = min + range / 2
  const positionPercent = ((sliderValue - min) / range) * 100

  const generateTicks = useCallback(() => {
    const ticks = []
    const majorStep = range > 100 ? 50 : range > 10 ? 10 : 0.1
    const increment = range > 100 ? 10 : range > 20 ? 1 : 0.1

    for (let i = min; i <= max; i += increment) {
      const pct = ((i - min) / range) * 100
      let height = 4
      let width = 1
      let color = '#9ca3af'
      let radius = 0

      if (i === min || i === max || Math.abs(i - centerValue) < 0.01) {
        height = 16
        color = '#3b82f6'
      } else if (majorStep > 0 && Math.abs(i % majorStep) < 0.01) {
        height = 10
        color = '#4b5563'
      } else {
        if (range > 100 && Math.abs(i % 10) !== 0) continue
        width = 4
        radius = 9999
      }

      ticks.push(
        <div
          key={i}
          style={{
            position: 'absolute',
            height,
            width,
            backgroundColor: color,
            borderRadius: radius,
            left: `${pct}%`,
            transform: 'translate(-50%, -50%)'
          }}
        />
      )
    }
    return ticks
  }, [min, max, centerValue, range])

  const handlePointerDown = (e) => {
    e.preventDefault()
    const x = e.clientX || (e.touches && e.touches[0].clientX)
    if (x) startDrag(x)
  }

  const handleStyle = {
    position: 'absolute',
    top: '50%',
    width: '3px',
    height: '80%',
    borderRadius: '8px',
    transform: isDragging ? 'translate(-50%, -50%) scale(1.1)' : 'translate(-50%, -50%) scale(1)',
    transition: 'all 0.1s ease-out',
    left: `${positionPercent}%`,
    backgroundColor: 'var(--primary-color)'
  }

  return (
    <div className="w-75 rounded-4 shadow position-relative p-1">
      <div className="d-flex justify-content-between p-0 small">
        <span>{min}</span>
        <span
          className={Math.abs(sliderValue - centerValue) < 0.01 ? 'text-blue-500' : 'text-gray-500'}
          style={{ color: 'var(--primary-color)' }}
        >
          {Number(value).toFixed(2)}
        </span>
        <span>{max}</span>
      </div>

      <div className="px-2">
        <div
          ref={sliderRef}
          style={{
            height: '30px',
            width: '100%',
            cursor: 'pointer',
            userSelect: 'none',
            position: 'relative'
          }}
          onMouseDown={handlePointerDown}
          onTouchStart={handlePointerDown}
        >
          <div
            className="position-absolute w-100"
            style={{ top: '50%', transform: 'translateY(-50%)' }}
          >
            <div className="position-relative w-100 h-100">{generateTicks()}</div>
          </div>

          <div style={handleStyle} title={value} />
        </div>
      </div>
    </div>
  )
}

export default RangeSlider

RangeSlider.propTypes = {
  min: PropTypes.number,
  max: PropTypes.number,
  value: PropTypes.number,
  setValue: PropTypes.func
}
