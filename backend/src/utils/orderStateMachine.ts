export type OrderStatus =
  | 'RECEIVED'
  | 'AWAITING_CONFIRMATION'
  | 'ACCEPTED'
  | 'PREPARING'
  | 'READY_PICKUP'
  | 'WAITING_DRIVER'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

/** Fluxo normal do pedido (mesma ordem do app original: aguardando -> aceito -> preparando -> pronto -> coleta -> entregue). */
export const ORDER_FLOW: OrderStatus[] = [
  'RECEIVED',
  'AWAITING_CONFIRMATION',
  'ACCEPTED',
  'PREPARING',
  'READY_PICKUP',
  'WAITING_DRIVER',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

/** Transições permitidas a partir de cada estado. */
export const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  RECEIVED: ['AWAITING_CONFIRMATION', 'CANCELLED'],
  AWAITING_CONFIRMATION: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY_PICKUP', 'CANCELLED'],
  READY_PICKUP: ['WAITING_DRIVER', 'CANCELLED'],
  WAITING_DRIVER: ['OUT_FOR_DELIVERY', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

/** Estados a partir dos quais o pedido ainda pode ser cancelado. */
export const CANCELLABLE_STATES: OrderStatus[] = [
  'RECEIVED',
  'AWAITING_CONFIRMATION',
  'ACCEPTED',
  'PREPARING',
  'READY_PICKUP',
  'WAITING_DRIVER',
];

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return (ALLOWED_TRANSITIONS[from] ?? []).includes(to);
}

export function isTerminal(status: OrderStatus): boolean {
  return status === 'DELIVERED' || status === 'CANCELLED';
}

/** Quem pode mudar o status em cada transição (papel mínimo esperado). */
export const TRANSITION_ROLES: Partial<Record<OrderStatus, string[]>> = {
  AWAITING_CONFIRMATION: ['RESTAURANT_OWNER', 'STAFF', 'SUPERADMIN'],
  ACCEPTED: ['RESTAURANT_OWNER', 'STAFF', 'SUPERADMIN'],
  PREPARING: ['RESTAURANT_OWNER', 'STAFF', 'SUPERADMIN'],
  READY_PICKUP: ['RESTAURANT_OWNER', 'STAFF', 'SUPERADMIN'],
  WAITING_DRIVER: ['RESTAURANT_OWNER', 'STAFF', 'SUPERADMIN', 'DRIVER'],
  OUT_FOR_DELIVERY: ['DRIVER', 'SUPERADMIN'],
  DELIVERED: ['DRIVER', 'SUPERADMIN'],
  CANCELLED: ['CUSTOMER', 'RESTAURANT_OWNER', 'STAFF', 'SUPERADMIN'],
};
