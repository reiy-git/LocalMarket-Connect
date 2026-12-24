import { User, Product, PickupPoint, Order, Message, Flag, SellerProfile, Conversation, PaymentMethod, OrderStatus, PickupSuggestion } from '../types/marketplace'
import { supabase } from './supabase'

const appError = (error: { message: string }) => new Error(error.message)
const fullName = (name: string) => name.trim()
const initialsFor = (name: string) => name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()
const displayPhone = (phone: string) => phone.startsWith('+639') ? `0${phone.slice(3)}` : phone
const roleFromDb = (role: string): User['role'] => role === 'admin' || role === 'seller' ? role : 'buyer'
const productStatusFromDb = (status: string): Product['status'] => status === 'approved' ? 'Approved' : status === 'rejected' ? 'Rejected' : 'Pending'
const orderStatusFromDb = (status: string): OrderStatus => status === 'fulfilled' ? 'Fulfilled' : status === 'pending_pickup' ? 'Pending pickup' : 'Pending'
const orderStatusToDb = (status: OrderStatus) => status === 'Fulfilled' ? 'fulfilled' : status === 'Pending pickup' ? 'pending_pickup' : 'pending'
const paymentToDb: Record<PaymentMethod, string> = { 'Cash on pickup': 'cash_on_pickup', GCash: 'gcash', Maya: 'maya' }
const paymentFromDb = (payment: string): PaymentMethod => payment === 'gcash' ? 'GCash' : payment === 'maya' ? 'Maya' : 'Cash on pickup'
const toTime = (time: string) => {
  const [hour, minute] = time.split(':').map(Number)
  return `${String(hour % 12 || 12)}:${String(minute).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`
}
const toPosition = (latitude: number | null, longitude: number | null): [number, number] | undefined =>
  latitude === null || longitude === null ? undefined : [Number(latitude), Number(longitude)]
const requiredPosition = (latitude: number | null, longitude: number | null, name: string): [number, number] => {
  const position = toPosition(latitude, longitude)
  if (!position) throw new Error(`Pickup location "${name}" is missing map coordinates. Update it in Supabase before accepting orders.`)
  return position
}

export async function fetchProfile(userId: string, loginEmail = ''): Promise<User> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single()
  if (error) throw appError(error)
  const name = data.full_name as string
  return {
    id: data.id as string,
    name,
    initials: initialsFor(name),
    role: roleFromDb(data.role as string),
    phone: displayPhone((data.phone_number as string) ?? ''),
    barangay: data.barangay as string,
    email: (data.email as string | null) ?? '',
    loginEmail,
  }
}

export async function fetchSignedInProfile(): Promise<User | null> {
  const { data, error } = await supabase.auth.getSession()
  if (error) throw appError(error)
  const authUser = data.session?.user
  return authUser ? fetchProfile(authUser.id, authUser.email ?? '') : null
}

export async function signIn(email: string, password: string): Promise<User> {
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
  if (error) throw appError(error)
  if (!data.user) throw new Error('Sign-in did not return an account.')
  return fetchProfile(data.user.id, data.user.email ?? '')
}

export async function signUp(input: {
  name: string
  phone: string
  email: string
  password: string
  barangay: string
  role: 'buyer' | 'seller'
}) {
  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim().toLowerCase(),
    password: input.password,
    options: {
      emailRedirectTo: window.location.origin,
      data: {
        full_name: fullName(input.name),
        phone_number: input.phone,
        email: input.email || null,
        barangay: input.barangay,
        role: input.role,
        shop_name: `${fullName(input.name)}'s Shop`,
      },
    },
  })
  if (error) throw appError(error)
  if (data.session && data.user) return { needsEmailConfirmation: false, user: await fetchProfile(data.user.id, data.user.email ?? '') }
  return { needsEmailConfirmation: true, user: null }
}

export async function requestPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: `${window.location.origin}/?recovery=1`,
  })
  if (error) throw appError(error)
}

export async function finishPasswordReset(password: string) {
  const { error: passwordError } = await supabase.auth.updateUser({ password })
  if (passwordError) throw appError(passwordError)
  const { error: signOutError } = await supabase.auth.signOut()
  if (signOutError) throw appError(signOutError)
}

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  if (error) throw appError(error)
}

export async function updatePassword(currentPassword: string, newPassword: string) {
  const { data, error: userError } = await supabase.auth.getUser()
  if (userError) throw appError(userError)
  if (!data.user?.email) throw new Error('The signed-in account does not have an email address.')
  const { error: verifyError } = await supabase.auth.signInWithPassword({ email: data.user.email, password: currentPassword })
  if (verifyError) throw appError(verifyError)
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) throw appError(error)
}

export async function saveProfile(user: User) {
  const { error } = await supabase.from('profiles').update({
    full_name: user.name,
    email: user.email || null,
    barangay: user.barangay,
  }).eq('id', user.id)
  if (error) throw appError(error)
  if (user.role === 'seller') {
    const { error: directoryError } = await supabase.from('seller_directory').update({
      display_name: user.name,
      shop_name: `${user.name}'s Shop`,
      barangay: user.barangay,
    }).eq('id', user.id)
    if (directoryError) throw appError(directoryError)
  }
}

export async function loadWorkspace(user: User) {
  const [productResult, pickupResult, orderResult, sellerResult] = await Promise.all([
    supabase.from('products').select('*').order('created_at', { ascending: false }),
    supabase.from('pickup_points').select('*').eq('is_active', true).order('day_label'),
    supabase.from('orders').select('*').order('created_at', { ascending: false }),
    supabase.from('seller_directory').select('*').order('shop_name'),
  ])
  for (const result of [productResult, pickupResult, orderResult, sellerResult]) {
    if (result.error) throw appError(result.error)
  }
  const products: Product[] = (productResult.data ?? []).map((row) => ({
    id: row.id as string,
    name: row.name as string,
    sellerId: row.seller_id as string,
    seller: row.seller_name as string,
    sellerBarangay: row.seller_barangay as string,
    category: row.category as string,
    price: Number(row.price),
    unit: row.unit as string,
    stock: Number(row.stock_quantity),
    harvest: (row.harvest_label as string | null) ?? 'Schedule to be announced',
    description: row.description as string,
    availability: row.availability === 'pre_order_only' ? 'Pre-order only' : 'In stock',
    status: productStatusFromDb(row.listing_status as string),
    emoji: '🧺',
    imageUrl: row.photo_path ? supabase.storage.from('product-photos').getPublicUrl(row.photo_path as string).data.publicUrl : undefined,
    photoPath: (row.photo_path as string | null) ?? undefined,
    position: toPosition(row.latitude as number | null, row.longitude as number | null),
    createdAt: row.created_at as string,
  }))
  const pickupPoints: PickupPoint[] = (pickupResult.data ?? []).map((row) => ({
    id: row.id as string,
    name: row.name as string,
    barangay: row.barangay as string,
    day: row.day_label as string,
    time: toTime(row.pickup_time as string),
    position: requiredPosition(row.latitude as number | null, row.longitude as number | null, row.name as string),
    combinedOrders: (orderResult.data ?? []).filter((order) => order.pickup_point_id === row.id).length,
  }))
  const orders: Order[] = (orderResult.data ?? []).map((row) => ({
    id: row.id as string,
    assignmentId: `PA-${String(row.id).slice(0, 8).toUpperCase()}`,
    buyer: row.buyer_name as string,
    buyerId: row.buyer_id as string,
    sellerId: row.seller_id as string,
    sellerName: row.seller_name as string,
    productId: row.product_id as string,
    product: row.product_name as string,
    quantity: Number(row.quantity),
    total: Number(row.total),
    pickup: row.pickup_label as string,
    payment: paymentFromDb(row.payment_preference as string),
    status: orderStatusFromDb(row.status as string),
    placedOn: new Date(row.created_at as string).toLocaleDateString(),
  }))
  const sellers: SellerProfile[] = (sellerResult.data ?? []).map((row) => ({
    id: row.id as string,
    shopName: row.shop_name as string,
    ownerName: row.display_name as string,
    initials: initialsFor(row.display_name as string),
    barangay: row.barangay as string,
    bio: row.bio as string,
    position: toPosition(row.latitude as number | null, row.longitude as number | null),
  }))

  let users: User[] = []
  let flags: Flag[] = []
  let pickupSuggestions: PickupSuggestion[] = []
  if (user.role === 'admin') {
    const [usersResult, flagsResult, suggestionsResult] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('content_flags').select('*').order('created_at', { ascending: false }),
      supabase.from('pickup_suggestions').select('*').order('created_at', { ascending: false }),
    ])
    if (usersResult.error) throw appError(usersResult.error)
    if (flagsResult.error) throw appError(flagsResult.error)
    if (suggestionsResult.error) throw appError(suggestionsResult.error)
    users = (usersResult.data ?? []).map((row) => ({
      id: row.id as string,
      name: row.full_name as string,
      initials: initialsFor(row.full_name as string),
      role: roleFromDb(row.role as string),
      phone: row.phone_number as string,
      barangay: row.barangay as string,
      email: (row.email as string | null) ?? '',
    }))
    flags = (flagsResult.data ?? []).map((row) => ({
      id: row.id as string,
      product: row.product_name as string,
      reason: row.reason as string,
      reportedBy: row.reporter_name as string,
      resolved: Boolean(row.resolved_at),
    }))
    pickupSuggestions = (suggestionsResult.data ?? []).map((row) => ({
      id: row.id as string,
      buyerName: row.buyer_name as string,
      suggestion: row.suggestion as string,
      createdAt: new Date(row.created_at as string).toLocaleDateString(),
      reviewed: Boolean(row.reviewed_at),
    }))
  }
  const { data: conversationRows, error: conversationError } = await supabase.from('conversations').select('*').order('created_at', { ascending: false })
  if (conversationError) throw appError(conversationError)
  const conversations: Conversation[] = (conversationRows ?? []).map((row) => {
    const counterparty = user.role === 'seller' ? row.buyer_name as string : row.seller_name as string
    return {
      id: row.id as string,
      buyerId: row.buyer_id as string,
      sellerId: row.seller_id as string,
      name: counterparty,
      initials: initialsFor(counterparty),
      topic: row.product_name as string,
    }
  })
  const conversationIds = conversations.map((item) => item.id)
  let messages: Message[] = []
  if (conversationIds.length) {
    const { data, error } = await supabase.from('messages').select('*').in('conversation_id', conversationIds).order('created_at')
    if (error) throw appError(error)
    messages = (data ?? []).map((row) => ({
      id: row.id as string,
      conversationId: row.conversation_id as string,
      senderId: row.sender_id as string,
      sender: row.sender_name as string,
      body: row.body as string,
      time: new Date(row.created_at as string).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    }))
  }
  return { products, pickupPoints, orders, sellers, users, flags, pickupSuggestions, conversations, messages }
}

export async function openConversation(user: User, sellerId: string, product: Product | null) {
  if (user.role !== 'buyer') return null
  const { data: sellerData, error: sellerError } = await supabase.from('seller_directory').select('*').eq('id', sellerId).single()
  if (sellerError) throw appError(sellerError)
  const query = supabase.from('conversations').select('id').eq('buyer_id', user.id).eq('seller_id', sellerId)
  const { data: found, error: lookupError } = product ? await query.eq('product_id', product.id).maybeSingle() : await query.is('product_id', null).maybeSingle()
  if (lookupError) throw appError(lookupError)
  if (found) return found.id as string
  const { data, error } = await supabase.from('conversations').insert({
    buyer_id: user.id,
    seller_id: sellerId,
    product_id: product?.id ?? null,
    buyer_name: user.name,
    seller_name: sellerData.shop_name as string,
    product_name: product?.name ?? 'General inquiry',
  }).select('id').single()
  if (error) throw appError(error)
  return data.id as string
}

export async function sendMessage(user: User, conversationId: string, body: string) {
  const { error } = await supabase.from('messages').insert({
    conversation_id: conversationId,
    sender_id: user.id,
    sender_name: user.name,
    body,
  })
  if (error) throw appError(error)
}

export async function saveProduct(user: User, input: Omit<Product, 'id' | 'sellerId' | 'seller' | 'status'>, existing?: Product) {
  let photoPath: string | null = existing?.photoPath ?? null
  if (input.imageUrl?.startsWith('data:')) {
    const response = await fetch(input.imageUrl)
    const image = await response.blob()
    const extension = image.type === 'image/png' ? 'png' : image.type === 'image/webp' ? 'webp' : 'jpg'
    const path = `${user.id}/${crypto.randomUUID()}.${extension}`
    const { error } = await supabase.storage.from('product-photos').upload(path, image, { contentType: image.type, upsert: false })
    if (error) throw appError(error)
    photoPath = path
  } else if (!input.imageUrl) {
    photoPath = null
  }
  const data = {
    name: input.name,
    category: input.category,
    price: input.price,
    unit: input.unit,
    stock_quantity: input.stock,
    availability: input.availability === 'Pre-order only' ? 'pre_order_only' : 'in_stock',
    description: input.description,
    harvest_label: input.harvest,
    photo_path: photoPath,
    latitude: input.position?.[0] ?? null,
    longitude: input.position?.[1] ?? null,
    seller_name: user.name,
    seller_barangay: user.barangay,
  }
  const { error: locationError } = await supabase.from('seller_directory').update({
    latitude: input.position?.[0] ?? null,
    longitude: input.position?.[1] ?? null,
    barangay: input.sellerBarangay ?? user.barangay,
  }).eq('id', user.id)
  if (locationError) throw appError(locationError)
  const request = existing
    ? supabase.from('products').update(data).eq('id', existing.id).eq('seller_id', user.id)
    : supabase.from('products').insert({ ...data, seller_id: user.id, listing_status: 'pending' })
  const { error } = await request
  if (error) throw appError(error)
}

export async function createOrder(product: Product, user: User, quantity: number, pickup: PickupPoint, payment: PaymentMethod) {
  const { data, error } = await supabase.rpc('create_marketplace_order', {
    p_product_id: product.id,
    p_pickup_point_id: pickup.id,
    p_quantity: quantity,
    p_payment: paymentToDb[payment],
  })
  if (error) throw appError(error)
  const { data: row, error: readError } = await supabase.from('orders').select('*').eq('id', data).single()
  if (readError) throw appError(readError)
  return {
    id: row.id as string,
    assignmentId: `PA-${String(row.id).slice(0, 8).toUpperCase()}`,
    buyer: row.buyer_name as string,
    buyerId: row.buyer_id as string,
    sellerId: row.seller_id as string,
    sellerName: row.seller_name as string,
    productId: row.product_id as string,
    product: row.product_name as string,
    quantity: Number(row.quantity),
    total: Number(row.total),
    pickup: row.pickup_label as string,
    payment,
    status: orderStatusFromDb(row.status as string),
    placedOn: new Date(row.created_at as string).toLocaleDateString(),
  } satisfies Order
}

export async function updateOrder(id: string, status: OrderStatus) {
  const { error } = await supabase.from('orders').update({
    status: orderStatusToDb(status),
    fulfilled_at: status === 'Fulfilled' ? new Date().toISOString() : null,
  }).eq('id', id)
  if (error) throw appError(error)
}

export async function suggestPickupPoint(user: User, name: string, barangay: string) {
  const { error } = await supabase.from('pickup_suggestions').insert({ buyer_id: user.id, buyer_name: user.name, suggestion: `${name} — ${barangay}` })
  if (error) throw appError(error)
}

export async function createPickupPoint(input: { name: string; barangay: string; day: string; time: string; position: [number, number] }) {
  const { error } = await supabase.from('pickup_points').insert({
    name: input.name,
    barangay: input.barangay,
    day_label: input.day,
    pickup_time: input.time,
    latitude: input.position[0],
    longitude: input.position[1],
  })
  if (error) throw appError(error)
}

export async function reviewPickupSuggestion(id: string, user: User) {
  const { error } = await supabase.from('pickup_suggestions').update({
    reviewed_at: new Date().toISOString(),
    reviewed_by: user.id,
  }).eq('id', id)
  if (error) throw appError(error)
}

export async function moderateProduct(id: string, status: Product['status']) {
  const listing_status = status === 'Approved' ? 'approved' : status === 'Rejected' ? 'rejected' : 'pending'
  const { error } = await supabase.from('products').update({ listing_status }).eq('id', id)
  if (error) throw appError(error)
}

export async function resolveFlag(id: string, user: User) {
  const { error } = await supabase.from('content_flags').update({ resolved_at: new Date().toISOString(), resolved_by: user.id }).eq('id', id)
  if (error) throw appError(error)
}

export async function reportProduct(product: Product, user: User, reason: string) {
  const { error } = await supabase.from('content_flags').insert({
    reporter_id: user.id,
    reporter_name: user.name,
    product_id: product.id,
    product_name: product.name,
    reason,
  })
  if (error) throw appError(error)
}

