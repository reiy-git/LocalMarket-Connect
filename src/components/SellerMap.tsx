import { useEffect } from 'react'
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet'
import { Icon } from '../assets/icons/Icon'
import { SellerProfile } from '../types/marketplace'

const barangayCenters: Record<string, [number, number]> = {
  'Biñan barangay': [14.3412, 121.0797],
  'San Antonio': [14.3455, 121.0751],
  Canlalay: [14.3362, 121.0835],
}

type SellerMapProps = {
  location: string
  sellers: SellerProfile[]
  onSelectSeller: (sellerId: string) => void
}

function RecenterMap({ center }: { center: [number, number] }) {
  const map = useMap()
  useEffect(() => {
    map.setView(center, map.getZoom(), { animate: true })
  }, [center, map])
  return null
}

export function SellerMap({ location, sellers, onSelectSeller }: SellerMapProps) {
  const center = barangayCenters[location] ?? barangayCenters['Biñan barangay']
  return (
    <aside className="order-first rounded-2xl border border-emerald-100 bg-white shadow-sm xl:order-none">
      <div className="flex items-center gap-3 p-4">
        <span className="grid size-9 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
          <Icon name="location" size={18} />
        </span>
        <div>
          <b className="block text-sm text-slate-800">Marketplace sellers</b>
          <small className="block pt-0.5 text-xs text-slate-500">Based on {location}</small>
        </div>
      </div>
      <MapContainer center={center} zoom={14} scrollWheelZoom className="h-56 w-full sm:h-64">
        <RecenterMap center={center} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {sellers.map((seller) => seller.position && (
          <CircleMarker
            center={seller.position}
            radius={9}
            pathOptions={{ color: '#ffffff', weight: 3, fillColor: '#e2763d', fillOpacity: 1 }}
            key={seller.id}
          >
            <Popup>
              <b>{seller.shopName}</b>
              <br />
              {seller.barangay}
              <br />
              <button className="mt-1 font-bold text-emerald-700 underline" onClick={() => onSelectSeller(seller.id)}>
                View shop
              </button>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
      <div className="grid gap-1.5 p-4">
        <b className="mb-1 text-xs text-slate-700">{sellers.length} seller profiles</b>
        {sellers.map((seller) => (
          <button
            key={seller.id}
            type="button"
            onClick={() => onSelectSeller(seller.id)}
            className="flex items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-800"
          >
            <span>{seller.shopName}</span>
            <span className="text-slate-400">{seller.barangay}</span>
          </button>
        ))}
      </div>
    </aside>
  )
}
