import { ChangeEvent, FormEvent, useEffect, useState } from 'react'
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { Icon } from '../assets/icons/Icon'
import { Product, User } from '../types/marketplace'

const categories = ['Fresh produce', 'Cooked food', 'Crafts', 'Home services']
const units = ['kg', 'tray', 'box', 'piece', 'bundle']
const emojis = ['🍅', '🥬', '🥚', '🍰', '🧺', '🫑', '🍌', '🍯']

const barangayCenters: Record<string, [number, number]> = {
  'Biñan barangay': [14.3412, 121.0797],
  'San Antonio': [14.3455, 121.0751],
  Canlalay: [14.3362, 121.0835],
}

function RecenterMap({ center }: { center: [number, number] }) {
  const map = useMap()
  useEffect(() => {
    map.setView(center, map.getZoom(), { animate: true })
  }, [center, map])
  return null
}

function PinPicker({ position, onPick }: { position: [number, number]; onPick: (pos: [number, number]) => void }) {
  useMapEvents({
    click(event) {
      onPick([event.latlng.lat, event.latlng.lng])
    },
  })
  return <CircleMarker center={position} radius={10} pathOptions={{ color: '#ffffff', weight: 3, fillColor: '#15803d', fillOpacity: 1 }} />
}

export function NewProductPage({
  user,
  initialProduct,
  defaultAvailability = 'In stock',
  onCancel,
  onSave,
}: {
  user: User
  initialProduct?: Product | null
  defaultAvailability?: 'In stock' | 'Pre-order only'
  onCancel: () => void
  onSave: (product: Omit<Product, 'id' | 'sellerId' | 'seller' | 'status'>, existingId?: string) => Promise<void>
}) {
  const [name, setName] = useState(initialProduct?.name ?? '')
  const [category, setCategory] = useState(initialProduct?.category ?? 'Fresh produce')
  const [price, setPrice] = useState(initialProduct ? String(initialProduct.price) : '')
  const [unit, setUnit] = useState(initialProduct?.unit ?? 'kg')
  const [stock, setStock] = useState(initialProduct ? String(initialProduct.stock) : '10')
  const [harvest, setHarvest] = useState(initialProduct?.harvest ?? '')
  const [description, setDescription] = useState(initialProduct?.description ?? '')
  const [availability, setAvailability] = useState<'In stock' | 'Pre-order only'>(initialProduct?.availability ?? defaultAvailability)
  const [emoji, setEmoji] = useState(initialProduct?.emoji ?? '🍅')
  const [imageUrl, setImageUrl] = useState(initialProduct?.imageUrl ?? '')
  const [barangay, setBarangay] = useState(initialProduct?.sellerBarangay ?? user.barangay ?? 'Biñan barangay')
  const [position, setPosition] = useState<[number, number]>(initialProduct?.position ?? barangayCenters[user.barangay] ?? [14.3412, 121.0797])
  const [positionConfirmed, setPositionConfirmed] = useState(Boolean(initialProduct?.position))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const isEditing = Boolean(initialProduct)
  const isBatch = !isEditing && defaultAvailability === 'Pre-order only'

  const handleBarangayChange = (next: string) => {
    setBarangay(next)
    if (barangayCenters[next]) setPosition(barangayCenters[next])
    setPositionConfirmed(false)
  }

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError('Choose a JPG, PNG, or WebP image smaller than 5 MB.')
      event.target.value = ''
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result)
        setError('')
      }
    }
    reader.onerror = () => setError('The selected photo could not be read.')
    reader.readAsDataURL(file)
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const parsedPrice = Number(price)
    const parsedStock = Number(stock)
    if (!name.trim()) {
      setError('Enter a product name before saving.')
      return
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError('Enter a valid price greater than ₱0.')
      return
    }
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      setError('Enter a valid stock quantity (0 or more).')
      return
    }
    if (!harvest.trim()) {
      setError('Specify a harvest day or availability schedule.')
      return
    }
    if (!positionConfirmed) {
      setError('Click the map to confirm your approximate seller pickup location.')
      return
    }
    setError('')
    setSaving(true)
    try {
      await onSave({
        name: name.trim(),
        category,
        price: parsedPrice,
        unit,
        stock: parsedStock,
        harvest: harvest.trim(),
        description: description.trim() || `Fresh ${name.trim().toLowerCase()} prepared for community pickup in ${barangay}.`,
        availability,
        emoji,
        imageUrl: imageUrl || undefined,
        position,
        sellerBarangay: barangay,
      }, initialProduct?.id)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The listing could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="font-['DM_Sans',ui-sans-serif,system-ui]">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-900" type="button" onClick={onCancel}>
          <Icon name="arrowLeft" size={17} />
          Cancel
        </button>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
          {isEditing ? 'Editing listing' : isBatch ? 'New harvest pre-order batch' : 'New product listing'}
        </span>
      </div>

      <header className="mb-7">
        <p className="mb-2 text-xs font-extrabold uppercase tracking-[.16em] text-emerald-700">MY SHOP</p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          {isEditing ? `Edit ${initialProduct?.name}` : isBatch ? 'Create pre-order batch' : 'Add new product'}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
          Set your pricing, stock quantity, harvest schedule, and pickup origin pin. New listings are reviewed before appearing in Discover.
        </p>
      </header>

      <form className="grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,1fr)_340px]" onSubmit={submit}>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block text-xs font-bold text-slate-700 sm:col-span-2">
              Product name
              <input
                className="mt-2 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-normal text-slate-800 outline-none focus:border-emerald-500"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Sweet tomatoes"
              />
            </label>

            <label className="block text-xs font-bold text-slate-700">
              Category
              <select
                className="mt-2 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-normal text-slate-800 outline-none focus:border-emerald-500"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categories.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-bold text-slate-700">
              Harvest / availability schedule
              <input
                className="mt-2 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-normal text-slate-800 outline-none focus:border-emerald-500"
                value={harvest}
                onChange={(e) => setHarvest(e.target.value)}
                placeholder="e.g. Friday, June 26"
              />
            </label>

            <label className="block text-xs font-bold text-slate-700">
              Price (₱)
              <input
                className="mt-2 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-normal text-slate-800 outline-none focus:border-emerald-500"
                type="number"
                min="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="65"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-bold text-slate-700">
                Unit
                <select
                  className="mt-2 block w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-normal text-slate-800 outline-none focus:border-emerald-500"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                >
                  {units.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-bold text-slate-700">
                Stock quantity
                <input
                  className="mt-2 block w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-normal text-slate-800 outline-none focus:border-emerald-500"
                  type="number"
                  min="0"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                />
              </label>
            </div>

            <div className="sm:col-span-2">
              <p className="text-xs font-bold text-slate-700">Listing status</p>
              <div className="mt-2 grid grid-cols-2 gap-3">
                {(['In stock', 'Pre-order only'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setAvailability(option)}
                    className={`rounded-xl border px-4 py-3 text-left text-xs font-bold transition ${
                      availability === option
                        ? 'border-emerald-700 bg-emerald-700 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300'
                    }`}
                  >
                    <span className="block text-sm">{option}</span>
                    <span className={`mt-0.5 block font-normal ${availability === option ? 'text-emerald-100' : 'text-slate-400'}`}>
                      {option === 'In stock' ? 'Ready for the next pickup slot' : 'Reserve ahead of harvest day'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2">
              <p className="text-xs font-bold text-slate-700">Product photo (optional)</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                {imageUrl ? (
                  <div className="relative size-20 overflow-hidden rounded-xl border border-slate-200">
                    <img src={imageUrl} alt="Product preview" className="size-full object-cover" />
                    <button
                      type="button"
                      aria-label="Remove photo"
                      onClick={() => setImageUrl('')}
                      className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-slate-900/75 text-white hover:bg-slate-900"
                    >
                      <Icon name="close" size={12} />
                    </button>
                  </div>
                ) : (
                  <div className="grid size-20 place-items-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-3xl">
                    {emoji}
                  </div>
                )}
                <label className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:border-emerald-300 hover:text-emerald-800">
                  {imageUrl ? 'Change photo' : 'Upload photo'}
                  <input type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
                </label>
              </div>
            </div>

            <div className="sm:col-span-2">
              <p className="text-xs font-bold text-slate-700">Product badge</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {emojis.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setEmoji(item)}
                    className={`grid size-11 place-items-center rounded-xl border text-xl transition ${
                      emoji === item ? 'border-emerald-700 bg-emerald-50 ring-2 ring-emerald-200' : 'border-slate-200 bg-white hover:border-emerald-300'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <label className="block text-xs font-bold text-slate-700 sm:col-span-2">
              Description
              <textarea
                className="mt-2 block min-h-24 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-normal text-slate-800 outline-none focus:border-emerald-500"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe freshness, harvest notes, or packaging details..."
              />
            </label>
          </div>

          {error && (
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-700">
              <Icon name="alert" size={16} />
              <span>{error}</span>
            </div>
          )}
        </div>

        <aside className="flex h-fit flex-col gap-5">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100 p-4">
              <span className="grid size-9 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                <Icon name="location" size={18} />
              </span>
              <div>
                <b className="block text-sm text-slate-800">Seller origin pin</b>
                <small className="block text-xs text-slate-500">{positionConfirmed ? 'Approximate location confirmed' : 'Click the map to confirm your approximate pin'}</small>
              </div>
            </div>
            <div className="p-4 pb-3">
              <label className="block text-xs font-bold text-slate-700">
                Barangay
                <select
                  className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-emerald-500"
                  value={barangay}
                  onChange={(e) => handleBarangayChange(e.target.value)}
                >
                  <option>Biñan barangay</option>
                  <option>San Antonio</option>
                  <option>Canlalay</option>
                </select>
              </label>
            </div>
            <MapContainer center={position} zoom={14} scrollWheelZoom={false} className="h-52 w-full">
              <RecenterMap center={position} />
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <PinPicker position={position} onPick={(next) => { setPosition(next); setPositionConfirmed(true) }} />
            </MapContainer>
            <div className="px-4 py-3 text-[11px] text-slate-500">
              Pin coordinates: {position[0].toFixed(4)}, {position[1].toFixed(4)}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <button className="w-full rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-70" type="submit" disabled={saving || !positionConfirmed}>
              {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Save product'}
            </button>
            <button
              className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
              type="button"
              onClick={onCancel}
            >
              Cancel
            </button>
          </div>
        </aside>
      </form>
    </section>
  )
}
