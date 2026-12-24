import { Icon } from '../assets/icons/Icon'
import { peso } from '../data/format'
import { Product, SellerProfile } from '../types/marketplace'

export function SellerShopPage({
  sellerId,
  products,
  sellers,
  onBack,
  onMessage,
  onOrder,
}: {
  sellerId: string
  products: Product[]
  sellers: SellerProfile[]
  onBack: () => void
  onMessage: (sellerId: string) => void
  onOrder: (product: Product) => void
}) {
  const seller = sellers.find((item) => item.id === sellerId)
  if (!seller) {
    return <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">This shop is no longer available.</div>
  }
  const listings = products.filter((product) => product.sellerId === seller.id && product.status === 'Approved')
  return (
    <section className="font-['DM_Sans',ui-sans-serif,system-ui]">
      <button className="mb-6 inline-flex items-center gap-1 text-sm font-bold text-emerald-700 hover:text-emerald-900" onClick={onBack}>
        <Icon name="arrowLeft" size={17} />
        Back to marketplace
      </button>
      <header className="overflow-hidden rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-800 to-emerald-950 p-6 text-white sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="grid size-16 place-items-center rounded-2xl bg-lime-200 text-xl font-black text-emerald-900">{seller.initials}</div>
          <div className="flex-1">
            <p className="text-xs font-extrabold uppercase tracking-[.16em] text-lime-200">Local producer</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">{seller.shopName}</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-emerald-100">{seller.bio}</p>
            <div className="mt-4 flex items-center gap-2 text-xs text-emerald-100">
              <Icon name="location" size={15} />
              {seller.barangay}
            </div>
          </div>
          <button className="rounded-xl bg-white px-4 py-3 text-sm font-bold text-emerald-800 shadow-sm hover:bg-emerald-50" onClick={() => onMessage(seller.id)}>
            Message seller
          </button>
        </div>
      </header>
      <div className="mt-8 flex items-end justify-between">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[.16em] text-emerald-700">Shop catalogue</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Available from {seller.shopName}</h2>
        </div>
        <span className="text-xs text-slate-500">{listings.length} products</span>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {listings.map((product) => (
          <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" key={product.id}>
            <div className="grid h-32 place-items-center overflow-hidden bg-gradient-to-br from-emerald-50 to-lime-100 text-5xl">
              {product.imageUrl ? <img src={product.imageUrl} alt={product.name} className="size-full object-cover" /> : product.emoji}
            </div>
            <div className="p-4">
              <h3 className="text-base font-bold text-slate-900">{product.name}</h3>
              <p className="mt-1 text-xs text-slate-500">
                Harvest {product.harvest} · {product.stock} left
              </p>
              <div className="mt-4 flex items-center justify-between">
                <b className="text-sm text-emerald-800">
                  {peso(product.price)} / {product.unit}
                </b>
                <button
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 disabled:text-slate-400"
                  disabled={product.stock === 0}
                  onClick={() => onOrder(product)}
                >
                  {product.stock === 0 ? 'Out of stock' : 'Reserve'}
                  {product.stock > 0 && <Icon name="chevron" size={14} />}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
