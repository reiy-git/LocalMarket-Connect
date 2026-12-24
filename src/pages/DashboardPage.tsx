import { Icon } from '../assets/icons/Icon'
import { Flag, Order, Product, SellerProfile, User, View } from '../types/marketplace'
import { peso } from '../data/format'
import { PageHeader, StatusBadge } from '../components/Ui'

export function DashboardPage({
  user,
  products,
  orders,
  sellers,
  flags,
  onNavigate,
}: {
  user: User
  products: Product[]
  orders: Order[]
  sellers: SellerProfile[]
  flags: Flag[]
  onNavigate: (view: View) => void
}) {
  const buyerOrders = orders.filter((order) => order.buyerId === user.id)
  const nextBuyerOrder = buyerOrders.find((order) => order.status !== 'Fulfilled')
  const sellerOrders = orders.filter((order) => order.sellerId === user.id)
  const firstName = user.name.split(' ')[0].toUpperCase()
  const sellerProfile = sellers.find((item) => item.id === user.id)

  if (user.role === 'buyer') {
    return (
      <>
        <PageHeader
          eyebrow={`WELCOME BACK, ${firstName}`}
          title="Your local market, organized."
          description="Browse from producers nearby and keep every pickup on schedule."
          action={<button className="button primary" onClick={() => onNavigate('products')}>Browse marketplace</button>}
        />
        <section className="metrics-grid">
          <Metric value={String(buyerOrders.filter((order) => order.status !== 'Fulfilled').length)} label="Active orders" detail="Your current reservations" />
          <Metric value={String(buyerOrders.filter((order) => order.status === 'Pending pickup').length)} label="Ready for pickup" detail="Check My orders for details" />
          <Metric value={String(sellers.length)} label="Local sellers" detail="Shops on the marketplace" />
        </section>
        <section className="dashboard-grid">
          <div className="panel">
            <div className="panel-title">
              <div>
                <h2>Next pickup</h2>
                <p>Your reservation is prepared for collection.</p>
              </div>
              <button className="link-button gap-1" onClick={() => onNavigate('orders')}>
                View orders
                <Icon name="chevron" size={14} />
              </button>
            </div>
            {nextBuyerOrder ? <div className="pickup-hero">
              <span className="pickup-icon"><Icon name="location" size={18} /></span>
              <div>
                <b>{nextBuyerOrder.pickup.split(' · ')[0]}</b>
                <p>{nextBuyerOrder.pickup}</p>
                <small>{nextBuyerOrder.product} · {nextBuyerOrder.status}</small>
              </div>
              <StatusBadge status={nextBuyerOrder.status} />
            </div> : <p className="py-4 text-sm text-slate-500">You have no upcoming pickups. Browse the marketplace to find local products.</p>}
          </div>
          <div className="panel">
            <div className="panel-title">
              <div>
                <h2>Recommended nearby</h2>
                <p>Fresh products available for the next harvest.</p>
              </div>
              <button className="link-button gap-1" onClick={() => onNavigate('products')}>
                Browse all
                <Icon name="chevron" size={14} />
              </button>
            </div>
            {products.filter((product) => product.status === 'Approved').slice(0, 2).map((product) => (
              <div className="mini-product" key={product.id}>
                <span>{product.emoji}</span>
                <div>
                  <b>{product.name}</b>
                  <small>{product.seller} · {product.stock} left</small>
                </div>
                <strong>{peso(product.price)}</strong>
              </div>
            ))}
          </div>
        </section>
      </>
    )
  }

  if (user.role === 'seller') {
    const sales = sellerOrders.filter((order) => order.status === 'Fulfilled').reduce((total, order) => total + order.total, 0)
    return (
      <>
        <PageHeader
          eyebrow={(sellerProfile?.shopName ?? user.name).toUpperCase()}
          title="Run today’s market with confidence."
          description="Track current orders, listings, and buyer inquiries from one workspace."
          action={
            <div className="flex flex-wrap gap-2">
              <button className="button secondary gap-1.5" onClick={() => onNavigate('shop')}>
                Manage shop
              </button>
              <button className="button primary gap-1.5" onClick={() => onNavigate('new-product')}>
                <Icon name="plus" size={16} />
                Add product
              </button>
            </div>
          }
        />
        <section className="metrics-grid">
          <Metric value={peso(sales)} label="Completed sales" detail="Fulfilled orders" />
          <Metric value={String(sellerOrders.filter((order) => order.status !== 'Fulfilled').length)} label="Orders to fulfill" detail="Ready for action" />
          <Metric value={String(products.filter((product) => product.sellerId === user.id).length)} label="My listings" detail="Products in your shop" />
        </section>
        <section className="dashboard-grid">
          <div className="panel">
            <div className="panel-title">
              <div>
                <h2>Order queue</h2>
                <p>Advance each order as it reaches pickup readiness.</p>
              </div>
              <button className="link-button gap-1" onClick={() => onNavigate('orders')}>
                Open queue
                <Icon name="chevron" size={14} />
              </button>
            </div>
            {sellerOrders.map((order) => (
              <div className="mini-product" key={order.id}>
                <span className="text-emerald-700"><Icon name="package" size={18} /></span>
                <div>
                  <b>{order.product}</b>
                  <small>{order.buyer} · {order.pickup}</small>
                </div>
                <StatusBadge status={order.status} />
              </div>
            ))}
          </div>
          <div className="panel">
            <div className="panel-title">
              <div>
                <h2>Listing health</h2>
                <p>Keep your products visible and ready to reserve.</p>
              </div>
            </div>
            <div className="listing-stat">
              <b>{products.filter((product) => product.sellerId === user.id && product.status === 'Approved').length}</b>
              <span>Approved listings</span>
            </div>
            <div className="listing-stat">
              <b>{products.filter((product) => product.sellerId === user.id && product.status === 'Pending').length}</b>
              <span>Awaiting approval</span>
            </div>
          </div>
        </section>
      </>
    )
  }

  return (
    <>
      <PageHeader
        eyebrow="MARKETPLACE OPERATIONS"
        title="Keep the marketplace moving."
        description="Review listings, safeguard the community, and see order activity across pickup points."
        action={<button className="button primary" onClick={() => onNavigate('admin-listings')}>Review listings</button>}
      />
      <section className="metrics-grid">
        <Metric value={String(products.filter((product) => product.status === 'Pending').length)} label="Listings to review" detail="Require moderation" />
        <Metric value={String(orders.filter((order) => order.status !== 'Fulfilled').length)} label="Active orders" detail="Across pickup points" />
        <Metric value={String(flags.filter((flag) => !flag.resolved).length)} label="Open content flags" detail="Require review" />
      </section>
      <div className="panel operations-panel">
        <h2 className="mb-4 text-lg font-bold text-slate-900">Today’s operations</h2>
        <div className="operations">
          <button onClick={() => onNavigate('admin-listings')}>
            <Icon name="market" size={20} />
            <span>Moderate listings</span>
            <small>Review newly submitted products</small>
          </button>
          <button onClick={() => onNavigate('admin-orders')}>
            <Icon name="orders" size={20} />
            <span>Monitor orders</span>
            <small>Check pickups and fulfillment</small>
          </button>
          <button onClick={() => onNavigate('admin-reports')}>
            <Icon name="download" size={20} />
            <span>Export report</span>
            <small>Download monthly CSV data</small>
          </button>
        </div>
      </div>
    </>
  )
}

function Metric({ value, label, detail }: { value: string; label: string; detail: string }) {
  return (
    <div className="metric-card">
      <strong>{value}</strong>
      <b>{label}</b>
      <small>{detail}</small>
    </div>
  )
}
