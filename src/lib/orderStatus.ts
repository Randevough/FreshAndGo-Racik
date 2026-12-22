import type { OrderStatus } from '../types'

/** Happy-path lab progression. Cancelled sits outside the flow. */
export const ORDER_STATUS_FLOW: OrderStatus[] = [
  'Paid',
  'Mixing in Lab',
  'Quality Check',
  'Shipped',
  'Delivered',
]

export const ORDER_STATUS_OPTIONS: OrderStatus[] = [...ORDER_STATUS_FLOW, 'Cancelled']

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  Paid: 'Dibayar',
  'Mixing in Lab': 'Diracik di Lab',
  'Quality Check': 'Cek Kualitas',
  Shipped: 'Dikirim',
  Delivered: 'Selesai',
  Cancelled: 'Dibatalkan',
}

export function getOrderStatusLabel(status: OrderStatus): string {
  return ORDER_STATUS_LABELS[status] ?? status
}

export function getOrderStatusTone(status: OrderStatus): '' | 'is-success' | 'is-info' | 'is-muted' {
  if (status === 'Delivered') return 'is-success'
  if (status === 'Shipped' || status === 'Quality Check') return 'is-info'
  if (status === 'Cancelled') return 'is-muted'
  return ''
}

export function isOrderClosed(status: OrderStatus): boolean {
  return status === 'Delivered' || status === 'Cancelled'
}

/** Customer can confirm receipt only once the order has been shipped. */
export function canCustomerConfirmReceived(status: OrderStatus): boolean {
  return status === 'Shipped'
}

/** Next step in the happy path, or null when the order is closed. */
export function getNextOrderStatus(status: OrderStatus): OrderStatus | null {
  const idx = ORDER_STATUS_FLOW.indexOf(status)
  if (idx === -1 || idx >= ORDER_STATUS_FLOW.length - 1) return null
  return ORDER_STATUS_FLOW[idx + 1]
}
