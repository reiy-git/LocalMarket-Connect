export type Role = 'buyer' | 'seller' | 'admin'
export type View = 'dashboard' | 'products' | 'orders' | 'messages' | 'shop' | 'new-product' | 'seller-shop' | 'order-placed' | 'admin-listings' | 'admin-users' | 'admin-orders' | 'admin-reports' | 'profile' | 'recovery' | 'not-found'
export type OrderStatus = 'Pending' | 'Pending pickup' | 'Fulfilled'
export type PaymentMethod = 'Cash on pickup' | 'GCash' | 'Maya'

export interface User {
  id: string
  name: string
  initials: string
  role: Role
  phone: string
  barangay: string
  email: string
  loginEmail?: string
}

export interface SellerProfile {
  id: string
  shopName: string
  ownerName: string
  initials: string
  barangay: string
  bio: string
  position?: [number, number]
}

export interface Conversation {
  id: string
  buyerId: string
  sellerId: string
  name: string
  initials: string
  topic: string
}

export interface Product {
  id: string
  name: string
  sellerId: string
  seller: string
  category: string
  price: number
  unit: string
  stock: number
  harvest: string
  description: string
  availability: 'In stock' | 'Pre-order only'
  status: 'Approved' | 'Pending' | 'Rejected'
  emoji: string
  imageUrl?: string
  photoPath?: string
  position?: [number, number]
  sellerBarangay?: string
  createdAt?: string
}

export interface PickupPoint {
  id: string
  name: string
  barangay: string
  day: string
  time: string
  position: [number, number]
  combinedOrders: number
}

export interface Order {
  id: string
  assignmentId: string
  buyer: string
  buyerId: string
  sellerId: string
  sellerName: string
  productId: string
  product: string
  quantity: number
  total: number
  pickup: string
  payment: PaymentMethod
  status: OrderStatus
  placedOn: string
}

export interface Message {
  id: string
  conversationId: string
  senderId: string
  sender: string
  body: string
  time: string
}

export interface Flag {
  id: string
  product: string
  reason: string
  reportedBy: string
  resolved: boolean
}

export interface PickupSuggestion {
  id: string
  buyerName: string
  suggestion: string
  createdAt: string
  reviewed: boolean
}
