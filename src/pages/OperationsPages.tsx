import { FormEvent, useEffect, useState } from 'react'
import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet'
import { Icon } from '../assets/icons/Icon'
import { Conversation, Flag, Message, Order, OrderStatus, PaymentMethod, PickupPoint, PickupSuggestion, Product, User } from '../types/marketplace'
import { peso } from '../data/format'
import { EmptyState, PageHeader, StatusBadge } from '../components/Ui'

const nextOrderStatuses = (status: OrderStatus): OrderStatus[] =>
  status === 'Pending' ? ['Pending', 'Pending pickup'] : status === 'Pending pickup' ? ['Pending pickup', 'Fulfilled'] : ['Fulfilled']

export function Checkout({
  product,
  points,
  orders,
  onCancel,
  onMessage,
  onSuggestPoint,
  onConfirm,
}: {
  product: Product
  points: PickupPoint[]
  orders: Order[]
  onCancel: () => void
  onMessage: (sellerId: string) => void
  onSuggestPoint: (name: string, barangay: string) => void
  onConfirm: (quantity: number, pickup: PickupPoint, payment: PaymentMethod) => void
}) {
  const [quantity, setQuantity] = useState(1)
  const [pointId, setPointId] = useState(points[0].id)
  const [dayFilter, setDayFilter] = useState<'All' | 'Day 1' | 'Day 2' | 'Day 3'>('All')
  const [pickupView, setPickupView] = useState<'list' | 'map'>('list')
  const [inspectPointId, setInspectPointId] = useState<string | null>(null)
  const [payment, setPayment] = useState<PaymentMethod>('Cash on pickup')
  const [suggestOpen, setSuggestOpen] = useState(false)
  const [suggestName, setSuggestName] = useState('')
  const [suggestBarangay, setSuggestBarangay] = useState('Biñan barangay')
  const [placing, setPlacing] = useState(false)

  if (points.length === 0) {
    return (
      <>
        <PageHeader eyebrow="PRE-ORDER" title={`Reserve ${product.name}`} description="No pickup locations are accepting orders right now." />
        <div className="panel max-w-xl">
          <p className="text-sm leading-6 text-slate-600">Please check back later or message the seller for availability.</p>
          <button className="button secondary mt-4" onClick={onCancel}>Back to marketplace</button>
        </div>
      </>
    )
  }

  const visiblePoints = points.filter((item) => dayFilter === 'All' || item.day === dayFilter)
  const selected = points.find((item) => item.id === pointId) ?? points[0]

  const submitSuggestion = (event: FormEvent) => {
    event.preventDefault()
    if (!suggestName.trim()) return
    onSuggestPoint(suggestName.trim(), suggestBarangay)
    setSuggestName('')
    setSuggestOpen(false)
  }

  return (
    <>
      <PageHeader
        eyebrow="PRE-ORDER"
        title={`Reserve ${product.name}`}
        description="Confirm quantity, group pickup assignment, and payment preference before placing your order."
      />
      <div className="checkout-layout">
        <div className="panel">
          <div className="mini-product border-t-0 pt-0">
            <span>{product.emoji}</span>
            <div>
              <b>{product.name}</b>
              <small>
                {peso(product.price)} / {product.unit} · Harvest {product.harvest}
              </small>
            </div>
          </div>

          <label>
            Quantity
            <input
              type="number"
              min="1"
              max={Math.max(1, product.stock)}
              value={quantity}
              onChange={(e) => setQuantity(Math.min(Math.max(1, product.stock), Math.max(1, Number(e.target.value))))}
            />
          </label>

          <div className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-700">Group pickup point</p>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setPickupView('list')}
                  className={`rounded-md px-2.5 py-1 ${pickupView === 'list' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-500'}`}
                >
                  List
                </button>
                <button
                  type="button"
                  onClick={() => setPickupView('map')}
                  className={`rounded-md px-2.5 py-1 ${pickupView === 'map' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-500'}`}
                >
                  Map
                </button>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {(['All', 'Day 1', 'Day 2', 'Day 3'] as const).map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setDayFilter(day)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    dayFilter === day ? 'bg-emerald-700 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-emerald-300'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>

            {pickupView === 'map' ? (
              <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
                <MapContainer center={selected.position} zoom={14} scrollWheelZoom={false} className="h-52 w-full">
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  {visiblePoints.map((item) => (
                    <CircleMarker
                      key={item.id}
                      center={item.position}
                      radius={item.id === selected.id ? 11 : 8}
                      pathOptions={{
                        color: '#ffffff',
                        weight: 3,
                        fillColor: item.id === selected.id ? '#15803d' : '#e2763d',
                        fillOpacity: 1,
                      }}
                    >
                      <Popup>
                        <b>{item.name}</b>
                        <br />
                        {item.day} · {item.time}
                        <br />
                        <button className="mt-1 font-bold text-emerald-700 underline" type="button" onClick={() => setPointId(item.id)}>
                          Select pickup point
                        </button>
                      </Popup>
                    </CircleMarker>
                  ))}
                </MapContainer>
              </div>
            ) : (
              <div className="mt-3 grid gap-2.5">
                {visiblePoints.map((item) => {
                  const active = item.id === selected.id
                  const pointOrders = orders.filter((order) => order.pickup.startsWith(item.name))
                  const expanded = inspectPointId === item.id
                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-3.5 transition ${
                        active ? 'border-emerald-700 bg-emerald-50/70 ring-1 ring-emerald-700' : 'border-slate-200 bg-white hover:border-emerald-300'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <b className="block text-sm text-slate-900">{item.name}</b>
                          <small className="mt-0.5 block text-xs text-slate-500">
                            {item.barangay} · {item.day} · {item.time}
                          </small>
                          <small className="mt-1 block text-[11px] font-semibold text-emerald-700">
                            Orders from sellers combined ({Math.max(item.combinedOrders, pointOrders.length)} active)
                          </small>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setInspectPointId(expanded ? null : item.id)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:border-emerald-300 hover:text-emerald-800"
                          >
                            {expanded ? 'Hide order list' : 'View order list'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setPointId(item.id)}
                            className={`rounded-full px-3 py-1 text-xs font-bold ${active ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-emerald-100'}`}
                          >
                            {active ? 'Selected' : 'Select'}
                          </button>
                        </div>
                      </div>
                      {expanded && (
                        <div className="mt-3 border-t border-slate-200/80 pt-2.5 text-xs text-slate-600">
                          {pointOrders.length > 0 ? (
                            <ul className="grid gap-1.5">
                              {pointOrders.map((order) => (
                                <li key={order.id} className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5">
                                  <span>
                                    <b>#{order.id}</b> · {order.product} ({order.sellerName})
                                  </span>
                                  <StatusBadge status={order.status} />
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-slate-500">Combined seller drop-offs for {item.day} ({item.time}) are open for reservations.</p>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            <div className="pickup-note flex items-center justify-between gap-3">
              <span>
                Your assignment: <b>{selected.name}</b> ({selected.day}, {selected.time})
              </span>
              <button
                type="button"
                className="shrink-0 text-xs font-bold text-emerald-800 underline"
                onClick={() => setSuggestOpen(!suggestOpen)}
              >
                Suggest a pickup point
              </button>
            </div>

            {suggestOpen && (
              <form className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5" onSubmit={submitSuggestion}>
                <p className="text-xs font-bold text-slate-800">Suggest a community pickup point</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <input
                    className="mt-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
                    value={suggestName}
                    onChange={(e) => setSuggestName(e.target.value)}
                    placeholder="e.g. San Antonio Chapel"
                  />
                  <select
                    className="mt-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
                    value={suggestBarangay}
                    onChange={(e) => setSuggestBarangay(e.target.value)}
                  >
                    <option>Biñan barangay</option>
                    <option>San Antonio</option>
                    <option>Canlalay</option>
                  </select>
                </div>
                <div className="mt-2.5 flex gap-2">
                  <button className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800" type="submit">
                    Submit suggestion
                  </button>
                  <button className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600" type="button" onClick={() => setSuggestOpen(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>

          <p className="eyebrow mt-6">PAYMENT PREFERENCE</p>
          <div className="category-tabs flex-wrap">
            {(['Cash on pickup', 'GCash', 'Maya'] as PaymentMethod[]).map((item) => (
              <button className={payment === item ? 'selected' : ''} type="button" onClick={() => setPayment(item)} key={item}>
                {item}
              </button>
            ))}
          </div>
        </div>

        <aside className="summary-card">
          <h2>Order summary</h2>
          <p>
            <span>Item subtotal ({quantity} × {peso(product.price)})</span>
            <b>{peso(product.price * quantity)}</b>
          </p>
          <p>
            <span>Pickup fee</span>
            <b>₱0</b>
          </p>
          <hr />
          <p className="total">
            <span>Total</span>
            <b>{peso(product.price * quantity)}</b>
          </p>
          <button className="button primary" disabled={placing} onClick={async () => {
            setPlacing(true)
            try { await onConfirm(quantity, selected, payment) } finally { setPlacing(false) }
          }}>
            {placing ? 'Placing order…' : 'Place pre-order'}
          </button>
          <button className="button secondary" onClick={() => onMessage(product.sellerId)}>
            Message seller
          </button>
          <button className="mt-2 w-full rounded-xl py-2 text-xs font-bold text-slate-500 hover:text-slate-800" onClick={onCancel}>
            Cancel
          </button>
        </aside>
      </div>
    </>
  )
}

export function OrderPlacedPage({
  order,
  onViewOrders,
  onDiscover,
}: {
  order: Order
  onViewOrders: () => void
  onDiscover: () => void
}) {
  return (
    <section className="mx-auto max-w-xl rounded-3xl border border-emerald-100 bg-white p-7 shadow-sm sm:p-9">
      <span className="mb-4 grid size-12 place-items-center rounded-full bg-emerald-100 text-emerald-700">
        <Icon name="check" size={24} />
      </span>
      <p className="eyebrow">PRE-ORDER CONFIRMED</p>
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Order placed</h1>
      <p className="mt-2 text-sm leading-6 text-slate-500">
        Your reservation has been sent to {order.sellerName}. Track pickup readiness anytime in My orders.
      </p>

      <div className="mt-6 grid gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-5 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-500">Order ID</span>
          <b className="text-slate-900">#{order.id}</b>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Assignment ID</span>
          <b className="text-slate-900">#{order.assignmentId}</b>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Item</span>
          <b className="text-right text-slate-900">{order.product} × {order.quantity}</b>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Pickup</span>
          <b className="text-right text-slate-900">{order.pickup}</b>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Payment preference</span>
          <b className="text-slate-900">{order.payment}</b>
        </div>
        <div className="flex justify-between border-t border-slate-200 pt-3">
          <span className="font-bold text-slate-700">Total</span>
          <b className="text-base text-emerald-800">{peso(order.total)}</b>
        </div>
        <div className="flex items-center justify-between pt-1">
          <span className="text-slate-500">Status</span>
          <StatusBadge status={order.status} />
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <button className="button primary" onClick={onViewOrders}>
          View my orders
        </button>
        <button className="button secondary" onClick={onDiscover}>
          Back to Discover
        </button>
      </div>
    </section>
  )
}

export function OrdersPage({
  user,
  orders,
  onStatus,
}: {
  user: User
  orders: Order[]
  onStatus: (id: string, status: Order['status']) => void
}) {
  const role = user.role
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All')
  const relevant = orders.filter((order) => {
    const roleMatch = role === 'buyer' ? order.buyerId === user.id : role === 'seller' ? order.sellerId === user.id : true
    const statusMatch = statusFilter === 'All' || order.status === statusFilter
    return roleMatch && statusMatch
  })

  return (
    <>
      <PageHeader
        eyebrow={role === 'seller' ? 'FULFILLMENT' : 'ORDER TRACKING'}
        title={role === 'seller' ? 'Order queue' : 'My orders'}
        description={role === 'seller' ? 'Keep buyers informed as every order reaches pickup readiness.' : 'Follow every reservation from confirmation to collection.'}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {(['All', 'Pending', 'Pending pickup', 'Fulfilled'] as const).map((item) => (
          <button
            key={item}
            onClick={() => setStatusFilter(item)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              statusFilter === item ? 'bg-emerald-700 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-emerald-300'
            }`}
          >
            {item}
          </button>
        ))}
      </div>
      {relevant.length === 0 ? (
        <EmptyState title="No orders in this view" detail="Orders matching the selected status will appear here." />
      ) : (
        <div className="panel table-panel">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>{role === 'seller' ? 'Buyer' : 'Seller'}</th>
                <th>Pickup</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {relevant.map((order) => (
                <tr key={order.id}>
                  <td>
                    <b>#{order.id}</b>
                    <small>
                      {order.product} · Qty {order.quantity} · #{order.assignmentId}
                    </small>
                  </td>
                  <td>{role === 'seller' ? order.buyer : order.sellerName}</td>
                  <td>{order.pickup}</td>
                  <td>
                    <b>{peso(order.total)}</b>
                    <small>{order.payment}</small>
                  </td>
                  <td>
                    {role === 'seller' ? (
                      <select value={order.status} onChange={(e) => onStatus(order.id, e.target.value as Order['status'])}>
                        {nextOrderStatuses(order.status).map((status) => <option key={status}>{status}</option>)}
                      </select>
                    ) : (
                      <StatusBadge status={order.status} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

export function MessagesPage({
  user,
  conversations,
  messages,
  initialConversationId,
  onSend,
}: {
  user: User
  conversations: Conversation[]
  messages: Message[]
  initialConversationId?: string
  onSend: (body: string, conversationId: string) => void
}) {
  const [text, setText] = useState('')
  const [activeId, setActiveId] = useState(initialConversationId ?? conversations[0]?.id ?? '')
  const [pickerOpen, setPickerOpen] = useState(false)

  useEffect(() => {
    if (initialConversationId && conversations.some((c) => c.id === initialConversationId)) {
      setActiveId(initialConversationId)
    }
  }, [initialConversationId, conversations])

  const active = conversations.find((conversation) => conversation.id === activeId) ?? conversations[0]
  const visibleMessages = active ? messages.filter((message) => message.conversationId === active.id) : []
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (text.trim() && active) {
      onSend(text.trim(), active.id)
      setText('')
    }
  }

  return (
    <div className="messages-page">
      <PageHeader eyebrow="BUYER–SELLER INQUIRIES" title="Messages" description="Ask about products and keep pre-order details clear before pickup." />
      <div className="messages-layout">
        <aside className="conversation-list">
          <b>Conversations</b>
          {conversations.length === 0 && <p className="px-3 py-4 text-xs leading-5 text-slate-500">Product inquiries will appear here when a conversation starts.</p>}
          {conversations.map((conversation) => (
            <button className={`conversation ${active?.id === conversation.id ? 'selected' : ''}`} key={conversation.id} onClick={() => setActiveId(conversation.id)}>
              <span className="avatar">{conversation.initials}</span>
              <span>
                <b>{conversation.name}</b>
                <small>{conversation.topic}</small>
              </span>
            </button>
          ))}
        </aside>
        <section className="chat-panel">
          {active ? <><header className="relative">
            <button className="mobile-conversation-trigger" onClick={() => setPickerOpen(!pickerOpen)}>
              <span className="avatar">{active.initials}</span>
              <span>
                <b>{active.name}</b>
                <small>{active.topic}</small>
              </span>
              <Icon name="chevron" size={16} className="rotate-90 text-slate-400" />
            </button>
            <div className={`mobile-conversation-list ${pickerOpen ? 'open' : ''}`}>
              {conversations.map((conversation) => (
                <button
                  className={active.id === conversation.id ? 'selected' : ''}
                  key={conversation.id}
                  onClick={() => {
                    setActiveId(conversation.id)
                    setPickerOpen(false)
                  }}
                >
                  <span className="avatar">{conversation.initials}</span>
                  <span>
                    <b>{conversation.name}</b>
                    <small>{conversation.topic}</small>
                  </span>
                </button>
              ))}
            </div>
          </header>
          <div className="chat-body">
            {visibleMessages.length ? (
              visibleMessages.map((message) => (
                <div className={message.senderId === user.id ? 'message own' : 'message'} key={message.id}>
                  <small>
                    {message.sender} · {message.time}
                  </small>
                  <p>{message.body}</p>
                </div>
              ))
            ) : (
              <div className="chat-empty">
                <span><Icon name="message" size={20} /></span>
                <b>Start the conversation</b>
                <p>Ask {active.name} about availability, harvest timing, or pickup details.</p>
              </div>
            )}
          </div>
          <form className="chat-compose" onSubmit={submit}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={`Message ${active.name}...`} />
            <button className="button primary">Send</button>
          </form></> : <div className="grid flex-1 place-items-center p-8 text-center text-sm text-slate-500">Choose a conversation to view messages.</div>}
        </section>
      </div>
    </div>
  )
}

export function ShopPage({
  user,
  products,
  orders,
  conversations,
  onAddProduct,
  onCreateBatch,
  onEditProduct,
  onStatus,
}: {
  user: User
  products: Product[]
  orders: Order[]
  conversations: Conversation[]
  onAddProduct: () => void
  onCreateBatch: () => void
  onEditProduct: (product: Product) => void
  onStatus: (id: string, status: OrderStatus) => void
}) {
  const [orderFilter, setOrderFilter] = useState<'All' | OrderStatus>('All')
  const sellerOrders = orders.filter((order) => order.sellerId === user.id)
  const filteredOrders = sellerOrders.filter((order) => orderFilter === 'All' || order.status === orderFilter)
  const sales = sellerOrders.filter((order) => order.status === 'Fulfilled').reduce((sum, order) => sum + order.total, 0)
  const newOrdersCount = sellerOrders.filter((order) => order.status === 'Pending').length

  return (
    <>
      <PageHeader
        eyebrow={user.name.toUpperCase()}
        title="My shop"
        description="Manage your product catalogue, create harvest pre-order batches, and update order fulfillment."
        action={
          <div className="flex flex-wrap gap-2">
            <button className="button secondary gap-1.5" onClick={onCreateBatch}>
              <Icon name="calendar" size={16} />
              Create pre-order batch
            </button>
            <button className="button primary gap-1.5" onClick={onAddProduct}>
              <Icon name="plus" size={16} />
              Add product
            </button>
          </div>
        }
      />

      <section className="metrics-grid">
        <div className="metric-card">
          <strong>{peso(sales)}</strong>
          <b>Sales</b>
          <small>Fulfilled orders</small>
        </div>
        <div className="metric-card">
          <strong>{newOrdersCount}</strong>
          <b>New orders</b>
          <small>Awaiting preparation</small>
        </div>
        <div className="metric-card">
          <strong>{conversations.filter((conversation) => conversation.sellerId === user.id).length}</strong>
          <b>Buyer conversations</b>
          <small>Threads with customers</small>
        </div>
      </section>

      <div className="panel table-panel">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">My listings</h2>
            <p className="text-xs text-slate-500">{products.length} products in your shop</p>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Availability</th>
              <th>Stock</th>
              <th>Price</th>
              <th>Review status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td>
                  <div className="flex items-center gap-2.5">
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt={p.name} className="size-9 rounded-lg object-cover" />
                    ) : (
                      <span className="grid size-9 place-items-center rounded-lg bg-emerald-50 text-lg">{p.emoji}</span>
                    )}
                    <div>
                      <b>{p.name}</b>
                      <small>
                        {p.category} · Harvest {p.harvest}
                      </small>
                    </div>
                  </div>
                </td>
                <td>
                  <StatusBadge status={p.availability} />
                </td>
                <td>
                  {p.stock} {p.unit}
                </td>
                <td>{peso(p.price)}</td>
                <td>
                  <StatusBadge status={p.status} />
                </td>
                <td>
                  <button
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-emerald-300 hover:text-emerald-800"
                    onClick={() => onEditProduct(p)}
                  >
                    <Icon name="edit" size={13} />
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="panel mt-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">Order history</h2>
          <div className="flex flex-wrap gap-1.5">
            {(['All', 'Pending', 'Pending pickup', 'Fulfilled'] as const).map((item) => (
              <button
                key={item}
                onClick={() => setOrderFilter(item)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  orderFilter === item ? 'bg-emerald-700 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-emerald-300'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-3">
          {filteredOrders.length === 0 ? (
            <p className="py-4 text-xs text-slate-500">No orders match the selected status.</p>
          ) : (
            filteredOrders.map((order) => (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4" key={order.id}>
                <div>
                  <b className="block text-sm text-slate-900">
                    #{order.id} · {order.product} (Qty {order.quantity})
                  </b>
                  <small className="mt-0.5 block text-xs text-slate-500">
                    {order.buyer} · {order.pickup}
                  </small>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {nextOrderStatuses(order.status).map((status) => (
                    <button
                      key={status}
                      onClick={() => onStatus(order.id, status)}
                      className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                        order.status === status ? 'bg-emerald-700 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-emerald-300'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  )
}

export function AdminPage({
  user,
  view,
  users,
  products,
  orders,
  pickupPoints,
  pickupSuggestions,
  flags,
  onModerate,
  onResolve,
  onExportCsv,
  onAddPickupPoint,
  onReviewPickupSuggestion,
}: {
  user: User
  view: string
  users: User[]
  products: Product[]
  orders: Order[]
  pickupPoints: PickupPoint[]
  pickupSuggestions: PickupSuggestion[]
  flags: Flag[]
  onModerate: (id: string, status: Product['status']) => void
  onResolve: (id: string) => void
  onExportCsv: () => void
  onAddPickupPoint: (input: { name: string; barangay: string; day: string; time: string; position: [number, number] }) => Promise<void>
  onReviewPickupSuggestion: (id: string) => void
}) {
  if (view === 'admin-orders') {
    return (
      <>
        <OrdersPage user={user} orders={orders} onStatus={() => {}} />
        <div className="panel table-panel mt-5">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-slate-900">Community pickup points</h2>
            <p className="text-xs text-slate-500">{pickupPoints.length} active group pickup locations</p>
          </div>
          <table>
            <thead>
              <tr>
                <th>Pickup point</th>
                <th>Barangay</th>
                <th>Schedule</th>
                <th>Combined orders</th>
              </tr>
            </thead>
            <tbody>
              {pickupPoints.length === 0 && <tr><td colSpan={4} className="py-6 text-center text-sm text-slate-500">No active pickup points. Add a verified location below before buyers can place orders.</td></tr>}
              {pickupPoints.map((point) => (
                <tr key={point.id}>
                  <td><b>{point.name}</b></td>
                  <td>{point.barangay}</td>
                  <td>{point.day} · {point.time}</td>
                  <td>{point.combinedOrders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <PickupPointForm onCreate={onAddPickupPoint} />
        <div className="panel mt-5">
          <div className="mb-3">
            <h2 className="text-base font-bold text-slate-900">Pickup point suggestions</h2>
            <p className="text-xs text-slate-500">Verify each location before adding it as an active pickup point.</p>
          </div>
          {pickupSuggestions.filter((suggestion) => !suggestion.reviewed).length === 0 ? (
            <p className="py-3 text-sm text-slate-500">No pending pickup suggestions.</p>
          ) : pickupSuggestions.filter((suggestion) => !suggestion.reviewed).map((suggestion) => (
            <div className="flag-row" key={suggestion.id}>
              <div><b>{suggestion.suggestion}</b><small>Suggested by {suggestion.buyerName} · {suggestion.createdAt}</small></div>
              <button className="button secondary" onClick={() => onReviewPickupSuggestion(suggestion.id)}>Mark reviewed</button>
            </div>
          ))}
        </div>
      </>
    )
  }

  function PickupPointForm({
    onCreate,
  }: {
    onCreate: (input: { name: string; barangay: string; day: string; time: string; position: [number, number] }) => Promise<void>
  }) {
    const [name, setName] = useState('')
    const [barangay, setBarangay] = useState('')
    const [day, setDay] = useState('Day 1')
    const [time, setTime] = useState('09:00')
    const [latitude, setLatitude] = useState('')
    const [longitude, setLongitude] = useState('')
    const [error, setError] = useState('')
    const [saving, setSaving] = useState(false)

    const submit = async (event: FormEvent) => {
      event.preventDefault()
      const lat = Number(latitude)
      const lng = Number(longitude)
      if (!name.trim() || !barangay.trim() || !Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
        setError('Enter the location name, barangay, and valid map coordinates.')
        return
      }
      setSaving(true)
      setError('')
      try {
        await onCreate({ name: name.trim(), barangay: barangay.trim(), day, time, position: [lat, lng] })
        setName('')
        setBarangay('')
        setLatitude('')
        setLongitude('')
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : 'The pickup point could not be saved.')
      } finally {
        setSaving(false)
      }
    }

    return (
      <form className="panel mt-5 grid gap-3" onSubmit={submit}>
        <div>
          <h2 className="text-base font-bold text-slate-900">Add a pickup point</h2>
          <p className="text-xs text-slate-500">Use an approved community location and its approximate public coordinates.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label>Location name<input value={name} onChange={(event) => setName(event.target.value)} required /></label>
          <label>Barangay<input value={barangay} onChange={(event) => setBarangay(event.target.value)} required /></label>
          <label>Pickup day<select value={day} onChange={(event) => setDay(event.target.value)}><option>Day 1</option><option>Day 2</option><option>Day 3</option></select></label>
          <label>Pickup time<input type="time" value={time} onChange={(event) => setTime(event.target.value)} required /></label>
          <label>Latitude<input type="number" step="any" min="-90" max="90" value={latitude} onChange={(event) => setLatitude(event.target.value)} required /></label>
          <label>Longitude<input type="number" step="any" min="-180" max="180" value={longitude} onChange={(event) => setLongitude(event.target.value)} required /></label>
        </div>
        {error && <p className="form-error">{error}</p>}
        <button className="button primary w-fit" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Add pickup point'}</button>
      </form>
    )
  }

  if (view === 'admin-reports') {
    return (
      <>
        <PageHeader eyebrow="REPORTING" title="Marketplace order report" description="Export current marketplace order data for your operations review." />
        <div className="panel max-w-xl">
          <h2 className="text-lg font-bold text-slate-900">Monthly summary</h2>
          <p className="mt-2 text-sm text-slate-500">{orders.length} orders across {pickupPoints.length} active community pickup points.</p>
          <button className="button primary mt-5 gap-2" onClick={onExportCsv}>
            <Icon name="download" size={16} />
            Export monthly report (CSV)
          </button>
        </div>
      </>
    )
  }

  if (view === 'admin-users') {
    return (
      <>
        <PageHeader eyebrow="MODERATION" title="Marketplace users" description="Manage marketplace roles and account activity across barangays." />
        <div className="panel table-panel">
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>Phone</th>
                <th>Barangay</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              {users.map((account) => (
                <tr key={account.id}>
                  <td>
                    <b>{account.name}</b>
                    <small>{account.email}</small>
                  </td>
                  <td>{account.phone}</td>
                  <td>{account.barangay}</td>
                  <td>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-extrabold uppercase text-emerald-800">
                      {account.role}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    )
  }

  return (
    <>
      <PageHeader eyebrow="MODERATION" title="Listing review" description="Approve compliant product listings and resolve reported content." />
      <div className="panel table-panel">
        <table>
          <thead>
            <tr>
              <th>Listing</th>
              <th>Category</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td>
                  <b>{p.name}</b>
                  <small>{p.seller}</small>
                </td>
                <td>{p.category}</td>
                <td>
                  <StatusBadge status={p.status} />
                </td>
                <td>
                  {p.status === 'Pending' ? (
                    <>
                      <button className="small-action approve" onClick={() => onModerate(p.id, 'Approved')}>
                        Approve
                      </button>
                      <button className="small-action reject" onClick={() => onModerate(p.id, 'Rejected')}>
                        Reject
                      </button>
                    </>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="panel mt-5">
        <h2 className="mb-2 text-base font-bold text-slate-900">Flagged content</h2>
        {flags.map((flag) => (
          <div className="flag-row" key={flag.id}>
            <div>
              <b>{flag.product}</b>
              <small>
                {flag.reason} · Reported by {flag.reportedBy}
              </small>
            </div>
            {flag.resolved ? (
              <StatusBadge status="Approved" />
            ) : (
              <button className="button secondary" onClick={() => onResolve(flag.id)}>
                Resolve
              </button>
            )}
          </div>
        ))}
      </div>
    </>
  )
}
