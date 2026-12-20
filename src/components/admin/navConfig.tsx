import type { ComponentType } from 'react'
import type { IconProps } from '@phosphor-icons/react'
import { GearIcon } from '@phosphor-icons/react/dist/csr/Gear'
import { PackageIcon } from '@phosphor-icons/react/dist/csr/Package'
import { SquaresFourIcon } from '@phosphor-icons/react/dist/csr/SquaresFour'
import { StackIcon } from '@phosphor-icons/react/dist/csr/Stack'
import { StorefrontIcon } from '@phosphor-icons/react/dist/csr/Storefront'
import { UsersThreeIcon } from '@phosphor-icons/react/dist/csr/UsersThree'

export type AdminTabId =
  | 'overview'
  | 'orders'
  | 'catalog-products'
  | 'catalog-notes'
  | 'promo-codes'
  | 'promo-banner'
  | 'promo-shipping'
  | 'community'
  | 'system'

export interface AdminNavItem {
  id: AdminTabId
  label: string
}

export interface AdminNavGroup {
  id: string
  label: string
  Icon: ComponentType<IconProps>
  items: AdminNavItem[]
}

export const ADMIN_NAV: AdminNavGroup[] = [
  {
    id: 'overview',
    label: 'Ringkasan',
    Icon: SquaresFourIcon,
    items: [{ id: 'overview', label: 'Ringkasan' }],
  },
  {
    id: 'orders',
    label: 'Pesanan',
    Icon: PackageIcon,
    items: [{ id: 'orders', label: 'Pesanan' }],
  },
  {
    id: 'catalog',
    label: 'Katalog',
    Icon: StackIcon,
    items: [
      { id: 'catalog-products', label: 'Parfum' },
      { id: 'catalog-notes', label: 'Bibit' },
    ],
  },
  {
    id: 'promo',
    label: 'Promo & Toko',
    Icon: StorefrontIcon,
    items: [
      { id: 'promo-codes', label: 'Kode Promo' },
      { id: 'promo-banner', label: 'Banner & Teks' },
      { id: 'promo-shipping', label: 'Pengiriman' },
    ],
  },
  {
    id: 'community',
    label: 'Komunitas',
    Icon: UsersThreeIcon,
    items: [{ id: 'community', label: 'Komunitas' }],
  },
  {
    id: 'system',
    label: 'Sistem',
    Icon: GearIcon,
    items: [{ id: 'system', label: 'Sistem' }],
  },
]

export const ADMIN_TAB_IDS: AdminTabId[] = ADMIN_NAV.flatMap((g) => g.items.map((i) => i.id))

export function parseAdminTab(raw: string | null): AdminTabId {
  return ADMIN_TAB_IDS.find((id) => id === raw) ?? 'overview'
}

export function findGroupOf(tab: AdminTabId): AdminNavGroup {
  return ADMIN_NAV.find((g) => g.items.some((i) => i.id === tab)) ?? ADMIN_NAV[0]
}

export function tabDomId(id: AdminTabId): string {
  return `admin-tab-${id}`
}

export const ADMIN_PANEL_ID = 'admin-panel'
