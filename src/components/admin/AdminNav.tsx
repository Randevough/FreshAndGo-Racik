import { useEffect, type KeyboardEvent } from 'react'
import {
  ADMIN_NAV,
  ADMIN_PANEL_ID,
  ADMIN_TAB_IDS,
  findGroupOf,
  tabDomId,
  type AdminNavGroup,
  type AdminTabId,
} from './navConfig'

export type AdminCounts = Partial<Record<AdminTabId, number>>

interface NavProps {
  tab: AdminTabId
  counts: AdminCounts
  onSelect: (id: AdminTabId) => void
}

const PREV_KEYS = ['ArrowUp', 'ArrowLeft']
const NEXT_KEYS = ['ArrowDown', 'ArrowRight']

/** Roving-tabindex arrow/Home/End handling shared by every tablist. */
function moveWithKeys<T>(
  event: KeyboardEvent,
  list: T[],
  current: T,
  select: (next: T) => void,
  focusId: (next: T) => string,
) {
  const idx = list.indexOf(current)
  if (idx === -1) return
  let next: T | null = null
  if (PREV_KEYS.includes(event.key)) next = list[(idx - 1 + list.length) % list.length]
  else if (NEXT_KEYS.includes(event.key)) next = list[(idx + 1) % list.length]
  else if (event.key === 'Home') next = list[0]
  else if (event.key === 'End') next = list[list.length - 1]
  if (next === null) return
  event.preventDefault()
  select(next)
  document.getElementById(focusId(next))?.focus()
}

function Count({ value }: { value?: number }) {
  if (value === undefined) return null
  return <span className="admin-tab-count tabular-nums">{value}</span>
}

/** Desktop: one vertical tablist inside the 240px rail. */
export function AdminNavRail({ tab, counts, onSelect }: NavProps) {
  return (
    <div
      role="tablist"
      aria-orientation="vertical"
      aria-label="Menu admin"
      className="admin-rail-nav"
    >
      {ADMIN_NAV.map((group) => {
        const multi = group.items.length > 1
        return (
          <div
            role="presentation"
            className={`admin-rail-group${group.id === 'system' ? ' is-system' : ''}`}
            key={group.id}
          >
            {multi && (
              <span className="admin-rail-label" aria-hidden="true">
                {group.label}
              </span>
            )}
            {group.items.map((item) => {
              const selected = item.id === tab
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  id={tabDomId(item.id)}
                  aria-selected={selected}
                  aria-controls={ADMIN_PANEL_ID}
                  aria-label={multi ? `${group.label}: ${item.label}` : undefined}
                  tabIndex={selected ? 0 : -1}
                  className={`admin-tab${multi ? ' is-sub' : ''}`}
                  onClick={() => onSelect(item.id)}
                  onKeyDown={(e) =>
                    moveWithKeys(e, ADMIN_TAB_IDS, item.id, onSelect, (id) => tabDomId(id))
                  }
                >
                  {!multi && <group.Icon size={18} aria-hidden="true" />}
                  <span className="admin-tab-text">{item.label}</span>
                  <Count value={counts[item.id]} />
                </button>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

function groupTabId(group: AdminNavGroup): string {
  return group.items.length === 1 ? tabDomId(group.items[0].id) : `admin-gtab-${group.id}`
}

/** Mobile: one scrollable row of groups plus a pill row for the active group's sub items. */
export function AdminNavMobile({ tab, counts, onSelect }: NavProps) {
  const activeGroup = findGroupOf(tab)

  useEffect(() => {
    const id = activeGroup.items.length === 1 ? tabDomId(tab) : groupTabId(activeGroup)
    document.getElementById(id)?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [tab, activeGroup])

  return (
    <div className="admin-mnav">
      <div role="tablist" aria-label="Menu admin" className="admin-mnav-row">
        {ADMIN_NAV.map((group) => {
          const selected = group.id === activeGroup.id
          const single = group.items.length === 1
          const iconOnly = group.id === 'system'
          return (
            <button
              key={group.id}
              type="button"
              role="tab"
              id={groupTabId(group)}
              aria-selected={selected}
              aria-controls={single ? ADMIN_PANEL_ID : `admin-subnav-${group.id}`}
              aria-label={iconOnly ? group.label : undefined}
              title={iconOnly ? group.label : undefined}
              tabIndex={selected ? 0 : -1}
              className={`admin-mtab${iconOnly ? ' is-icon' : ''}`}
              onClick={() => onSelect(selected ? tab : group.items[0].id)}
              onKeyDown={(e) =>
                moveWithKeys(
                  e,
                  ADMIN_NAV,
                  group,
                  (next) => onSelect(next.items[0].id),
                  (next) => groupTabId(next),
                )
              }
            >
              {iconOnly ? (
                <group.Icon size={20} aria-hidden="true" />
              ) : (
                <>
                  <span>{group.label}</span>
                  {single && <Count value={counts[group.items[0].id]} />}
                </>
              )}
            </button>
          )
        })}
      </div>

      {activeGroup.items.length > 1 && (
        <div
          role="tablist"
          id={`admin-subnav-${activeGroup.id}`}
          aria-label={`Submenu ${activeGroup.label}`}
          className="admin-msub-row"
        >
          {activeGroup.items.map((item) => {
            const selected = item.id === tab
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={tabDomId(item.id)}
                aria-selected={selected}
                aria-controls={ADMIN_PANEL_ID}
                tabIndex={selected ? 0 : -1}
                className="admin-msub"
                onClick={() => onSelect(item.id)}
                onKeyDown={(e) =>
                  moveWithKeys(
                    e,
                    activeGroup.items.map((i) => i.id),
                    item.id,
                    onSelect,
                    (id) => tabDomId(id),
                  )
                }
              >
                <span>{item.label}</span>
                <Count value={counts[item.id]} />
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
