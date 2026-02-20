import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet'
import L from 'leaflet'
import iconUrl from '../images/map.png'

const ResetMap = () => {
  const map = useMap()
  map.invalidateSize() // forces Leaflet to recalc dimensions
  return null
}

const StaticMap = ({ lat, lng }) => {
  if (!lat || !lng) return null

  const markerIcon = L.icon({
    iconUrl,
    iconSize: [30, 30],
    iconAnchor: [15, 30]
  })

  return (
    <MapContainer
      center={[lat, lng]}
      zoom={16}
      style={{ height: 150, width: '100%' }}
      scrollWheelZoom={false}
      doubleClickZoom={false}
      dragging={false}
      zoomControl={false}
      touchZoom={false}
      keyboard={false}
      attributionControl={false}
      className="overflow-hidden bg-danger"
    >
      <ResetMap />
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Marker position={[lat, lng]} icon={markerIcon} />
    </MapContainer>
  )
}

export default StaticMap
