import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { ArrowRightIcon as ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight'
import { CheckIcon as Check } from '@phosphor-icons/react/dist/csr/Check'
import { CopyIcon as Copy } from '@phosphor-icons/react/dist/csr/Copy'
import { ListIcon as Menu } from '@phosphor-icons/react/dist/csr/List'
import { BagIcon as ShoppingBag } from '@phosphor-icons/react/dist/csr/Bag'
import { XIcon as X } from '@phosphor-icons/react/dist/csr/X'
import { Link, NavLink, useLocation, useOutlet } from 'react-router-dom'
import { useCart } from '../../store/cart'
import { useAuth } from '../../store/auth'
import { useStoreData } from '../../store/storeData'
import { getBannerPromo, getPromoBannerText } from '../../lib/promos'
import { CONFIG } from '../../data/config'
import { ROUTE_VARIANTS, SILK_EASE, SPRING_SILK_PILL, SPRING_TACTILE_POP } from '../../lib/motion'
import BrandSeal from '../BrandSeal'
import AuthModal from '../auth/AuthModal'
import DemoAccountSwitcher from '../auth/DemoAccountSwitcher'
import MiniCartDrawer from '../cart/MiniCartDrawer'

const BASE_LINKS: Array<[string, string]> = [
  ['/', 'Home'],
  ['/katalog', 'Katalog'],
  ['/scent-lab', 'Scent Lab'],
  ['/community', 'Community'],
  ['/scentpedia', 'Scentpedia'],
  ['/orders', 'Pesanan'],
]

export default function SiteLayout() {
  const { count } = useCart()
  const { currentUser } = useAuth()
  const [menu, setMenu] = useState(false)
  const { promoCodes, storefront } = useStoreData()
  const bannerPromo = useMemo(() => getBannerPromo(promoCodes), [promoCodes])
  const announcementText = storefront.announcement.text.trim()
  const announcementKey = `${bannerPromo?.code ?? ''}|${announcementText}`
  const [dismissedKey, setDismissedKey] = useState<string | null>(null)
  const showAnnouncement =
    storefront.announcement.enabled &&
    (!!bannerPromo || !!announcementText) &&
    dismissedKey !== announcementKey
  const [promoCopied, setPromoCopied] = useState(false)
  const { pathname, search } = useLocation()
  const outlet = useOutlet()

  const handleCopyPromo = () => {
    if (!bannerPromo) return
    navigator.clipboard?.writeText(bannerPromo.code).catch(() => {})
    setPromoCopied(true)
    window.setTimeout(() => setPromoCopied(false), 1800)
  }

  const navLinks =
    currentUser?.role === 'admin'
      ? [...BASE_LINKS, ['/admin', 'Admin'] as [string, string]]
      : BASE_LINKS

  useEffect(() => {
    setMenu(false)
    window.scrollTo({ top: 0 })
    document.getElementById('main')?.focus({ preventScroll: true })
  }, [pathname])

  useEffect(() => {
    if (!menu) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenu(false)
        document.getElementById('nav-toggle')?.focus()
      }
    }
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', handleEscape)
    }
  }, [menu])

  useEffect(() => {
    const titleMap: Record<string, string> = {
      '/': 'Beranda',
      '/katalog': 'Signature Collection',
      '/catalog': 'Signature Collection',
      '/scent-lab': 'Scent Lab',
      '/community': 'Community Vault',
      '/scentpedia': 'Scentpedia',
      '/cart': 'Cart',
      '/checkout': 'Checkout',
      '/orders': 'Pesanan',
      '/admin': 'Admin',
    }
    const title = pathname.startsWith('/produk')
      ? 'Detail Signature'
      : titleMap[pathname] ?? 'Fresh & Go'
    document.title = `${title} | ${CONFIG.brand}`
  }, [pathname, search])

  return (
    <>
      <a className="skip-link" href="#main">
        Lompat ke konten utama
      </a>
      {showAnnouncement && (
        <div className="fng-announcement-bar" role="region" aria-label="Penawaran spesial">
          <div className="wrap fng-announcement-inner">
            <span className="fng-announcement-text">
              {announcementText || (bannerPromo ? getPromoBannerText(bannerPromo) : '')}
            </span>
            {bannerPromo && (
              <button
                type="button"
                className="fng-announcement-code"
                onClick={handleCopyPromo}
                aria-label={`Salin kode promo ${bannerPromo.code}`}
              >
                <span>{bannerPromo.code}</span>
                {promoCopied ? (
                  <>
                    <Check size={12} weight="bold" aria-hidden="true" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <Copy size={12} aria-hidden="true" />
                )}
              </button>
            )}
            <button
              type="button"
              className="fng-announcement-close"
              aria-label="Tutup banner promo"
              onClick={() => setDismissedKey(announcementKey)}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      <header className="site-header">
        <div className="wrap header-inner">
          <Link to="/" aria-label="Fresh & Go Perfume, beranda" className="no-underline">
            <BrandSeal size={38} />
          </Link>

          <nav className="header-nav" aria-label="Navigasi utama">
            {navLinks.map(([url, title]) => {
              const isActive =
                url === '/'
                  ? pathname === '/'
                  : pathname === url || pathname.startsWith(`${url}/`)
              return (
                <Link
                  key={url}
                  to={url}
                  aria-current={isActive ? 'page' : undefined}
                  className={`header-nav-link ${isActive ? 'is-active' : ''}`}
                >
                  {isActive && (
                    <m.span
                      layoutId="fng-nav-pill"
                      className="header-nav-pill"
                      transition={SPRING_SILK_PILL}
                    />
                  )}
                  <span>{title}</span>
                </Link>
              )
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <DemoAccountSwitcher />
            <Link className="cart-link" to="/cart" aria-label={`Cart, ${count} item`}>
              <ShoppingBag aria-hidden="true" size={18} />
              <span className="hidden md:inline">Cart</span>
              <m.span
                key={count}
                className="cart-count"
                data-empty={count === 0}
                initial={{ scale: count > 0 ? 0.85 : 1 }}
                animate={{ scale: count > 0 ? [1.2, 1] : 1 }}
                transition={SPRING_TACTILE_POP}
              >
                {count}
              </m.span>
            </Link>
            <button
              id="nav-toggle"
              className="mobile-menu"
              aria-label={menu ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={menu}
              aria-controls="mobile-nav"
              onClick={() => setMenu((v) => !v)}
            >
              {menu ? <X aria-hidden="true" size={21} /> : <Menu aria-hidden="true" size={21} />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menu && (
          <m.div
            className="mobile-nav-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: SILK_EASE }}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setMenu(false)
                document.getElementById('nav-toggle')?.focus()
              }
            }}
          >
            <m.aside
              id="mobile-nav"
              className="mobile-nav-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Navigasi mobile"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.26, ease: SILK_EASE }}
            >
              <div className="mobile-nav-head">
                <Link
                  to="/"
                  aria-label="Fresh & Go Perfume, beranda"
                  className="no-underline"
                  onClick={() => setMenu(false)}
                >
                  <BrandSeal size={32} />
                </Link>
                <button
                  type="button"
                  className="fng-modal-close"
                  aria-label="Tutup menu navigasi"
                  onClick={() => {
                    setMenu(false)
                    document.getElementById('nav-toggle')?.focus()
                  }}
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>
              <nav className="mobile-nav-links" aria-label="Menu halaman">
                {navLinks.map(([url, title]) => (
                  <NavLink
                    key={url}
                    to={url}
                    end={url === '/'}
                    className={({ isActive }) =>
                      `mobile-nav-link${isActive ? ' is-active' : ''}`
                    }
                    onClick={() => setMenu(false)}
                  >
                    {title}
                  </NavLink>
                ))}
              </nav>
            </m.aside>
          </m.div>
        )}
      </AnimatePresence>

      <main id="main" tabIndex={-1} className="outline-none">
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={pathname}
            variants={ROUTE_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            {outlet}
          </m.div>
        </AnimatePresence>
      </main>

      <footer className="site-footer">
        <div className="wrap">
          <div className="footer-top">
            <div>
              <Link to="/" aria-label="Fresh & Go Perfume, beranda" className="no-underline">
                <BrandSeal size={38} />
              </Link>
              <p>{CONFIG.tagline} Bespoke custom perfumery &amp; social fragrance vault.</p>
            </div>
            <nav className="footer-links" aria-label="Navigasi footer">
              <h2 className="footer-label">Jelajahi</h2>
              <Link to="/katalog">Signature Collection</Link>
              <Link to="/scent-lab">Scent Lab</Link>
              <Link to="/community">Community Vault</Link>
              <Link to="/scentpedia">Scentpedia</Link>
              <Link to="/orders">Pesanan</Link>
            </nav>
            <div className="footer-contact">
              <h2>Siap racik parfum karaktermu sendiri?</h2>
              <Link to="/scent-lab" className="btn btn-primary">
                Buka Scent Lab{' '}
                <ArrowRight className="arrow-motion arrow-right" aria-hidden="true" size={16} />
              </Link>
            </div>
          </div>
          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} {CONFIG.brand}
            </span>
            <Link to="/admin">Admin</Link>
          </div>
        </div>
      </footer>

      <AuthModal />
      <MiniCartDrawer />
    </>
  )
}