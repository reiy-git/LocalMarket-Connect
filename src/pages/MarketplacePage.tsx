import { useMemo, useState } from 'react'
import { Icon } from '../assets/icons/Icon'
import { SellerMap } from '../components/SellerMap'
import { EmptyState } from '../components/Ui'
import { peso } from '../data/format'
import { Product, SellerProfile } from '../types/marketplace'

const categories = ['All', 'Fresh produce', 'Cooked food', 'Crafts', 'Home services']
const locationCenters: Record<string, [number, number]> = {
  'Biñan barangay': [14.3412, 121.0797],
  'San Antonio': [14.3455, 121.0751],
  Canlalay: [14.3362, 121.0835],
}

function distanceKm(from: [number, number], to?: [number, number]) {
  if (!to) return Number.POSITIVE_INFINITY
  const radians = (degrees: number) => degrees * Math.PI / 180
  const [lat1, lon1] = from.map(radians)
  const [lat2, lon2] = to.map(radians)
  const latDelta = lat2 - lat1
  const lonDelta = lon2 - lon1
  const a = Math.sin(latDelta / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(lonDelta / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function MarketplacePage({
  products,
  sellers,
  onOrder,
  onMessage,
  onViewShop,
  onReport,
}: {
  products: Product[]
  sellers: SellerProfile[]
  onOrder: (product: Product) => void
  onMessage: (sellerId: string, product: Product) => void
  onViewShop: (sellerId: string) => void
  onReport: (product: Product, reason: string) => void
}) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [sort, setSort] = useState<'Closest' | 'Price: low to high' | 'Newest'>('Closest')
  const [location, setLocation] = useState('Biñan barangay')
  const [selected, setSelected] = useState<Product | null>(null)
  const shown = useMemo(
    () =>
      products
        .filter(
          (product) =>
            product.status === 'Approved' &&
            (category === 'All' || product.category === category) &&
            `${product.name} ${product.seller}`.toLowerCase().includes(search.toLowerCase()),
        )
        .sort((a, b) =>
          sort === 'Price: low to high'
            ? a.price - b.price
            : sort === 'Newest'
              ? (b.createdAt ?? '').localeCompare(a.createdAt ?? '')
              : distanceKm(locationCenters[location], a.position) - distanceKm(locationCenters[location], b.position),
        ),
    [category, location, products, search, sort],
  )
  if (selected) {
    return (
      <ProductDetails
        product={selected}
        sellers={sellers}
        onBack={() => setSelected(null)}
        onOrder={() => onOrder(selected)}
        onMessage={() => onMessage(selected.sellerId, selected)}
        onViewShop={() => onViewShop(selected.sellerId)}
        onReport={(reason) => onReport(selected, reason)}
      />
    )
  }
  return (
    <section className="font-['DM_Sans',ui-sans-serif,system-ui]">
      <header className="mb-7">
        <p className="mb-2 text-xs font-extrabold uppercase tracking-[.16em] text-emerald-700">{location}</p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Find what your community makes.</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Reserve directly from local producers and collect at a scheduled shared pickup.</p>
      </header>
      <div className="mb-6 xl:hidden">
        <SellerMap location={location} sellers={sellers} onSelectSeller={onViewShop} />
      </div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <label className="flex flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-slate-400 shadow-sm">
          <Icon name="search" size={18} />
          <input
            className="w-full border-0 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products or sellers"
          />
        </label>
        <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 shadow-sm">
          <Icon name="location" size={16} />
          <select className="bg-transparent py-3 outline-none" value={location} onChange={(e) => setLocation(e.target.value)}>
            <option>Biñan barangay</option>
            <option>San Antonio</option>
            <option>Canlalay</option>
          </select>
        </label>
      </div>
      <div className="mb-7 flex gap-2 overflow-x-auto pb-1">
        {categories.map((item) => (
          <button
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${category === item ? 'bg-emerald-700 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-600 hover:border-emerald-300'}`}
            key={item}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_290px]">
        <div>
          <div className="mb-4 flex items-end justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Available now</h2>
              <p className="mt-1 text-xs text-slate-500">{shown.length} local products ready to browse</p>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-500">
              Sort
              <select className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-bold text-slate-700 outline-none" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
                <option>Closest</option>
                <option>Price: low to high</option>
                <option>Newest</option>
              </select>
            </label>
          </div>
          {shown.length === 0 ? (
            <EmptyState
              title="No matching products"
              detail="Try clearing your search or switching back to all categories."
              action={
                <button
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                  onClick={() => {
                    setSearch('')
                    setCategory('All')
                  }}
                >
                  Reset filters
                </button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {shown.map((product) => (
                <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md" key={product.id}>
                  <div className="relative grid h-36 place-items-center overflow-hidden bg-gradient-to-br from-emerald-50 to-lime-100 text-5xl">
                    {product.imageUrl ? (
                      <img src={product.imageUrl} alt={product.name} className="size-full object-cover" />
                    ) : (
                      <span>{product.emoji}</span>
                    )}
                    <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${product.availability === 'In stock' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                      {product.availability}
                    </span>
                  </div>
                  <div className="p-4">
                    <p className="text-[10px] font-extrabold uppercase tracking-[.14em] text-emerald-700">{product.category}</p>
                    <h3 className="mt-1 text-base font-bold text-slate-900">{product.name}</h3>
                    <p className="mt-1 text-xs text-slate-500">{product.seller}</p>
                    <small className="mt-2 block text-xs text-slate-500">
                      {product.stock} left · Harvest {product.harvest}
                    </small>
                    <div className="mt-4 flex items-center justify-between">
                      <strong className="text-sm text-emerald-800">
                        {peso(product.price)} <small className="font-normal text-slate-500">/ {product.unit}</small>
                      </strong>
                      <button className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-900" onClick={() => setSelected(product)}>
                        View
                        <Icon name="chevron" size={14} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
        <div className="hidden xl:block">
          <SellerMap location={location} sellers={sellers} onSelectSeller={onViewShop} />
        </div>
      </div>
    </section>
  )
}

function ProductDetails({ product, sellers, onBack, onOrder, onMessage, onViewShop, onReport }: { product: Product; sellers: SellerProfile[]; onBack: () => void; onOrder: () => void; onMessage: () => void; onViewShop: () => void; onReport: (reason: string) => void }) {
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('Misleading or inaccurate listing')
  const seller = sellers.find((item) => item.id === product.sellerId)
  const initials = seller?.initials ?? product.seller.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()
  const barangay = seller?.barangay ?? product.sellerBarangay ?? 'Location not set'
  return (
    <section className="font-['DM_Sans',ui-sans-serif,system-ui]">
      <button className="mb-6 inline-flex items-center gap-1 text-sm font-bold text-emerald-700 hover:text-emerald-900" onClick={onBack}>
        <Icon name="arrowLeft" size={17} />
        Back to marketplace
      </button>
      <div className="grid max-w-5xl gap-8 lg:grid-cols-2">
        <div className="grid min-h-72 place-items-center overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-50 to-lime-100 text-8xl shadow-sm">
          {product.imageUrl ? <img src={product.imageUrl} alt={product.name} className="h-full max-h-96 w-full object-cover" /> : product.emoji}
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-extrabold uppercase tracking-[.16em] text-emerald-700">{product.category}</p>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
              <Icon name="location" size={12} />
              {barangay}
            </span>
          </div>
          <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-900">{product.name}</h1>
          <p className="mt-3 text-2xl font-bold text-emerald-800">
            {peso(product.price)} <small className="text-sm font-normal text-slate-500">/ {product.unit}</small>
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <span className={`rounded-full px-3 py-1.5 font-bold ${product.availability === 'In stock' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{product.availability}</span>
            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-600">{product.stock} remaining</span>
            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-600">Harvest {product.harvest}</span>
          </div>
          <p className="mt-6 text-sm leading-7 text-slate-600">{product.description}</p>
          <div className="mt-6 flex items-center gap-3 border-y border-slate-100 py-4">
            <span className="grid size-10 place-items-center rounded-full bg-emerald-100 text-xs font-black text-emerald-800">{initials}</span>
            <div className="flex-1">
              <b className="block text-sm text-slate-800">{product.seller}</b>
              <small className="text-xs text-slate-500">{barangay} · {product.stock > 0 ? 'Available to reserve' : 'Currently unavailable'}</small>
            </div>
            <button className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-900" onClick={onViewShop}>
              View shop
              <Icon name="chevron" size={14} />
            </button>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button className="rounded-xl border border-emerald-700 bg-white px-4 py-3 text-sm font-bold text-emerald-800 hover:bg-emerald-50" onClick={onMessage}>
              Message seller
            </button>
            <button
              className="rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              disabled={product.stock === 0}
              onClick={onOrder}
            >
              {product.stock === 0 ? 'Out of stock' : 'Reserve for pickup'}
            </button>
          </div>
          <div className="mt-4">
            {!reportOpen ? (
              <button className="text-xs font-semibold text-slate-500 underline hover:text-slate-800" onClick={() => setReportOpen(true)}>Report this listing</button>
            ) : (
              <form className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3" onSubmit={(event) => { event.preventDefault(); onReport(reportReason); setReportOpen(false) }}>
                <label className="text-xs font-bold text-slate-700">Why are you reporting this listing?
                  <select value={reportReason} onChange={(event) => setReportReason(event.target.value)} className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-normal">
                    <option>Misleading or inaccurate listing</option>
                    <option>Prohibited or unsafe item</option>
                    <option>Inappropriate content</option>
                    <option>Other concern</option>
                  </select>
                </label>
                <div className="flex gap-2">
                  <button className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-white" type="submit">Submit report</button>
                  <button className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600" type="button" onClick={() => setReportOpen(false)}>Cancel</button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
