import { useEffect, useState } from 'react'
import { AppShell } from './components/AppShell'
import { Toast } from './components/Toast'
import { AdminPage, Checkout, MessagesPage, OrderPlacedPage, OrdersPage, ShopPage } from './pages/OperationsPages'
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'
import { MarketplacePage } from './pages/MarketplacePage'
import { NewProductPage } from './pages/NewProductPage'
import { NotFoundPage, ProfilePage } from './pages/ProfilePage'
import { RecoveryPage } from './pages/RecoveryPage'
import { SellerShopPage } from './pages/SellerShopPage'
import { Conversation, Flag, Message, Order, OrderStatus, PaymentMethod, PickupPoint, PickupSuggestion, Product, SellerProfile, User, View } from './types/marketplace'
import {
  createOrder,
  createPickupPoint,
  fetchSignedInProfile,
  finishPasswordReset,
  loadWorkspace,
  moderateProduct,
  openConversation,
  requestPasswordReset,
  reportProduct,
  reviewPickupSuggestion,
  resolveFlag,
  saveProduct as persistProduct,
  saveProfile,
  sendMessage,
  signIn,
  signOut,
  signUp,
  suggestPickupPoint,
  updateOrder,
  updatePassword,
} from './lib/marketplaceApi'

type Registration = { name: string; phone: string; email: string; password: string; barangay: string; role: 'buyer' | 'seller' }

export default function App() {
  const [user, setUser] = useState<User | null>(null)
  const [view, setView] = useState<View>('dashboard')
  const [products, setProducts] = useState<Product[]>([])
  const [pickupPoints, setPickupPoints] = useState<PickupPoint[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [sellers, setSellers] = useState<SellerProfile[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [flags, setFlags] = useState<Flag[]>([])
  const [pickupSuggestions, setPickupSuggestions] = useState<PickupSuggestion[]>([])
  const [checkoutProduct, setCheckoutProduct] = useState<Product | null>(null)
  const [lastOrder, setLastOrder] = useState<Order | null>(null)
  const [activeSellerId, setActiveSellerId] = useState('')
  const [activeConversationId, setActiveConversationId] = useState<string>()
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [newProductMode, setNewProductMode] = useState<'In stock' | 'Pre-order only'>('In stock')
  const [toast, setToast] = useState('')
  const [loading, setLoading] = useState(true)
  const [workspaceError, setWorkspaceError] = useState('')
  const [recoveryStage, setRecoveryStage] = useState<'closed' | 'request' | 'update'>(() =>
    new URLSearchParams(window.location.search).get('recovery') === '1' ? 'update' : 'closed',
  )

  const applyWorkspace = async (profile: User) => {
    setWorkspaceError('')
    const data = await loadWorkspace(profile)
    setProducts(data.products)
    setPickupPoints(data.pickupPoints)
    setOrders(data.orders)
    setMessages(data.messages)
    setConversations(data.conversations)
    setSellers(data.sellers)
    setUsers(data.users)
    setFlags(data.flags)
    setPickupSuggestions(data.pickupSuggestions)
    setUser(profile)
  }

  useEffect(() => {
    let active = true
    const initialize = async () => {
      try {
        const profile = await fetchSignedInProfile()
        if (active && profile) await applyWorkspace(profile)
      } catch (reason) {
        if (active) setWorkspaceError(reason instanceof Error ? reason.message : 'The marketplace could not load.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void initialize()
    return () => { active = false }
  }, [])

  const handleSignIn = async (email: string, password: string) => {
    const profile = await signIn(email, password)
    await applyWorkspace(profile)
  }

  const handleSignUp = async (registration: Registration) => {
    const result = await signUp(registration)
    if (result.user) await applyWorkspace(result.user)
    return result.needsEmailConfirmation
  }

  const handleFinishPasswordReset = async (password: string) => {
    await finishPasswordReset(password)
    setUser(null)
    setRecoveryStage('closed')
    window.history.replaceState({}, '', window.location.pathname)
  }

  const handleOrder = async (quantity: number, pickup: PickupPoint, payment: PaymentMethod) => {
    if (!user || !checkoutProduct) return
    try {
      const order = await createOrder(checkoutProduct, user, quantity, pickup, payment)
      await applyWorkspace(user)
      setLastOrder(order)
      setCheckoutProduct(null)
      setView('order-placed')
      setToast(`Order placed for ${pickup.name}.`)
    } catch (reason) {
      setToast(reason instanceof Error ? reason.message : 'The order could not be placed.')
    }
  }

  const handleSaveProduct = async (data: Omit<Product, 'id' | 'sellerId' | 'seller' | 'status'>, existingId?: string) => {
    if (!user) return
    try {
      await persistProduct(user, data, existingId ? editingProduct ?? undefined : undefined)
      await applyWorkspace(user)
      setEditingProduct(null)
      setView('shop')
      setToast(existingId ? `Updated "${data.name}".` : `"${data.name}" submitted for listing review.`)
    } catch (reason) {
      setToast(reason instanceof Error ? reason.message : 'The listing could not be saved.')
      throw reason
    }
  }

  const handleOrderStatus = async (id: string, status: OrderStatus) => {
    if (!user) return
    try {
      await updateOrder(id, status)
      await applyWorkspace(user)
      setToast(`Order status updated to ${status}.`)
    } catch (reason) {
      setToast(reason instanceof Error ? reason.message : 'The order status could not be updated.')
    }
  }

  const handleSuggestPickup = async (name: string, barangay: string) => {
    if (!user) return
    try {
      await suggestPickupPoint(user, name, barangay)
      setToast('Pickup location suggestion sent for review.')
    } catch (reason) {
      setToast(reason instanceof Error ? reason.message : 'The pickup suggestion could not be sent.')
    }
  }

  const handleAddPickupPoint = async (input: { name: string; barangay: string; day: string; time: string; position: [number, number] }) => {
    if (!user) return
    await createPickupPoint(input)
    await applyWorkspace(user)
    setToast(`Pickup point "${input.name}" is now active.`)
  }

  const handleReviewPickupSuggestion = async (id: string) => {
    if (!user) return
    try {
      await reviewPickupSuggestion(id, user)
      await applyWorkspace(user)
      setToast('Pickup suggestion marked as reviewed.')
    } catch (reason) {
      setToast(reason instanceof Error ? reason.message : 'The suggestion could not be updated.')
    }
  }

  const openMessages = async (sellerId?: string, product?: Product) => {
    if (!user) return
    setCheckoutProduct(null)
    try {
      const conversationId = sellerId ? await openConversation(user, sellerId, product ?? null) : null
      await applyWorkspace(user)
      setActiveConversationId(conversationId ?? undefined)
      setView('messages')
    } catch (reason) {
      setToast(reason instanceof Error ? reason.message : 'The conversation could not be opened.')
    }
  }

  const handleSendMessage = async (body: string, conversationId: string) => {
    if (!user) return
    try {
      await sendMessage(user, conversationId, body)
      await applyWorkspace(user)
    } catch (reason) {
      setToast(reason instanceof Error ? reason.message : 'The message could not be sent.')
    }
  }

  const handleModerate = async (id: string, status: Product['status']) => {
    if (!user) return
    try {
      await moderateProduct(id, status)
      await applyWorkspace(user)
      setToast(`Listing marked as ${status}.`)
    } catch (reason) {
      setToast(reason instanceof Error ? reason.message : 'The listing could not be updated.')
    }
  }

  const handleResolveFlag = async (id: string) => {
    if (!user) return
    try {
      await resolveFlag(id, user)
      await applyWorkspace(user)
      setToast('Flagged content marked as resolved.')
    } catch (reason) {
      setToast(reason instanceof Error ? reason.message : 'The report could not be resolved.')
    }
  }

  const handleReportProduct = async (product: Product, reason: string) => {
    if (!user) return
    try {
      await reportProduct(product, user, reason)
      setToast('Thanks. The listing was sent to our moderation team.')
    } catch (reason) {
      setToast(reason instanceof Error ? reason.message : 'The listing report could not be sent.')
    }
  }

  const exportCsv = () => {
    const header = 'Order ID,Assignment ID,Buyer,Seller,Product,Quantity,Total,Pickup,Payment,Status,Placed On'
    const rows = orders.map((order) =>
      [order.id, order.assignmentId, order.buyer, order.sellerName, order.product, order.quantity, order.total, order.pickup, order.payment, order.status, order.placedOn]
        .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
        .join(','),
    )
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'localmarket-orders.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return <main className="grid min-h-screen place-items-center text-sm text-slate-600">Connecting to LocalMarket…</main>
  }

  if (recoveryStage !== 'closed') {
    return (
      <RecoveryPage
        mode={recoveryStage}
        onBack={() => {
          setRecoveryStage('closed')
          window.history.replaceState({}, '', window.location.pathname)
        }}
        onRequestReset={requestPasswordReset}
        onResetPassword={handleFinishPasswordReset}
      />
    )
  }

  if (workspaceError && !user) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 p-6">
        <section className="max-w-lg rounded-2xl border border-rose-200 bg-white p-7 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Marketplace could not start</h1>
          <p className="mt-2 text-sm leading-6 text-rose-700">{workspaceError}</p>
          <button className="button secondary mt-5" onClick={() => window.location.reload()}>Try again</button>
        </section>
      </main>
    )
  }

  if (!user) {
    return (
      <LoginPage
        onSignIn={handleSignIn}
        onSignUp={handleSignUp}
        onRecovery={() => setRecoveryStage('request')}
      />
    )
  }

  if (workspaceError) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 p-6">
        <section className="max-w-lg rounded-2xl border border-rose-200 bg-white p-7 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Could not load marketplace data</h1>
          <p className="mt-2 text-sm leading-6 text-rose-700">{workspaceError}</p>
          <button className="button secondary mt-5" onClick={() => void applyWorkspace(user).catch((reason) => setWorkspaceError(reason instanceof Error ? reason.message : 'Could not load marketplace data.'))}>Retry</button>
        </section>
      </main>
    )
  }

  const sellerProducts = products.filter((product) => product.sellerId === user.id)
  const sellerShopName = sellers.find((seller) => seller.id === user.id)?.shopName ?? `${user.name}’s Shop`

  const body = checkoutProduct ? (
    <Checkout
      product={checkoutProduct}
      points={pickupPoints}
      orders={orders}
      onCancel={() => setCheckoutProduct(null)}
      onMessage={(sellerId) => void openMessages(sellerId, checkoutProduct)}
      onSuggestPoint={handleSuggestPickup}
      onConfirm={handleOrder}
    />
  ) : view === 'order-placed' && lastOrder ? (
    <OrderPlacedPage order={lastOrder} onViewOrders={() => setView('orders')} onDiscover={() => setView('products')} />
  ) : view === 'dashboard' ? (
    <DashboardPage user={user} products={products} orders={orders} sellers={sellers} flags={flags} onNavigate={setView} />
  ) : view === 'products' ? (
    <MarketplacePage products={products} sellers={sellers} onOrder={setCheckoutProduct} onReport={(product, reason) => void handleReportProduct(product, reason)} onMessage={(sellerId, product) => {
      void openMessages(sellerId, product)
    }} onViewShop={(sellerId) => { setActiveSellerId(sellerId); setView('seller-shop') }} />
  ) : view === 'seller-shop' ? (
    <SellerShopPage
      sellerId={activeSellerId}
      sellers={sellers}
      products={products}
      onBack={() => setView('products')}
      onMessage={(sellerId) => {
        const product = products.find((item) => item.sellerId === sellerId)
        void openMessages(sellerId, product)
      }}
      onOrder={setCheckoutProduct}
    />
  ) : view === 'profile' ? (
    <ProfilePage
      user={user}
      onBack={() => setView('dashboard')}
      onSave={async (updated) => {
        await saveProfile(updated)
        setUser(updated)
        setToast('Your profile changes were saved.')
      }}
      onPasswordChanged={async (currentPassword, newPassword) => {
        await updatePassword(currentPassword, newPassword)
        setToast('Your password has been updated.')
      }}
    />
  ) : view === 'not-found' ? (
    <NotFoundPage onHome={() => setView('dashboard')} />
  ) : view === 'orders' ? (
    <OrdersPage user={user} orders={orders} onStatus={(id, status) => void handleOrderStatus(id, status)} />
  ) : view === 'messages' ? (
    <MessagesPage
      user={user}
      conversations={conversations}
      messages={messages}
      initialConversationId={activeConversationId}
      onSend={(body, conversationId) => void handleSendMessage(body, conversationId)}
    />
  ) : view === 'shop' ? (
    <ShopPage
      user={user}
      products={sellerProducts}
      orders={orders}
      conversations={conversations}
      onAddProduct={() => { setEditingProduct(null); setNewProductMode('In stock'); setView('new-product') }}
      onCreateBatch={() => { setEditingProduct(null); setNewProductMode('Pre-order only'); setView('new-product') }}
      onEditProduct={(product) => { setEditingProduct(product); setNewProductMode(product.availability); setView('new-product') }}
      onStatus={(id, status) => void handleOrderStatus(id, status)}
    />
  ) : view === 'new-product' ? (
    <NewProductPage
      user={user}
      initialProduct={editingProduct}
      defaultAvailability={newProductMode}
      onCancel={() => { setEditingProduct(null); setView('shop') }}
      onSave={handleSaveProduct}
    />
  ) : (
    <AdminPage
      user={user}
      view={view}
      users={users}
      products={products}
      orders={orders}
      pickupPoints={pickupPoints}
      pickupSuggestions={pickupSuggestions}
      flags={flags}
      onModerate={(id, status) => void handleModerate(id, status)}
      onResolve={(id) => void handleResolveFlag(id)}
      onExportCsv={exportCsv}
      onAddPickupPoint={handleAddPickupPoint}
      onReviewPickupSuggestion={(id) => void handleReviewPickupSuggestion(id)}
    />
  )

  return (
    <AppShell
      user={user}
      view={view}
      onNavigate={(next) => {
        setCheckoutProduct(null)
        setEditingProduct(null)
        if (next === 'new-product') setNewProductMode('In stock')
        setView(next)
      }}
      onProfile={() => { setCheckoutProduct(null); setView('profile') }}
      onSignOut={() => {
        void signOut().then(() => { setUser(null); setView('dashboard'); setCheckoutProduct(null); setEditingProduct(null) })
          .catch((reason) => setToast(reason instanceof Error ? reason.message : 'Could not sign out.'))
      }}
    >
      {body}
      {toast && <Toast message={toast} onClose={() => setToast('')} />}
    </AppShell>
  )
}
