import PropTypes from 'prop-types'

export default function VideoPlayer({ src, poster }) {
  return (
    <video
      src={src}
      poster={poster}
      controls
      preload="metadata"
      playsInline
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'contain',
        background: 'transparent',
        color: 'var(--text-color)',
        borderRadius: '6px'
      }}
    />
  )
}

VideoPlayer.propTypes = {
  src: PropTypes.string.isRequired,
  poster: PropTypes.string.isRequired
}
