import { useEffect, useState } from 'react'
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
  const [promoDismissed, setPromoDismissed] = useState(false)
  const [promoCopied, setPromoCopied] = useState(false)
  const { pathname, search } = useLocation()
  const outlet = useOutlet()

  const handleCopyPromo = () => {
    navigator.clipboard?.writeText('FRESH15').catch(() => {})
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
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenu(false)
        document.getElementById('nav-toggle')?.focus()
      }
    }
    if (menu) document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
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
      '/admin': 'Mini Admin',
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
      {!promoDismissed && (
        <div className="fng-announcement-bar" role="region" aria-label="Penawaran spesial">
          <div className="wrap fng-announcement-inner">
            <span className="fng-announcement-text">
              Diskon 15% untuk pembelian pertama (min. Rp 150.000) dengan kode
            </span>
            <button
              type="button"
              className="fng-announcement-code"
              onClick={handleCopyPromo}
              aria-label="Salin kode promo FRESH15"
            >
              <span>FRESH15</span>
              {promoCopied ? (
                <>
                  <Check size={12} weight="bold" aria-hidden="true" />
                  <span>Tersalin</span>
                </>
              ) : (
                <Copy size={12} aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              className="fng-announcement-close"
              aria-label="Tutup banner promo"
              onClick={() => setPromoDismissed(true)}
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

        <AnimatePresence>
          {menu && (
            <m.nav
              id="mobile-nav"
              className="mobile-nav"
              aria-label="Navigasi mobile"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: SILK_EASE }}
            >
              {navLinks.map(([url, title]) => (
                <NavLink key={url} to={url} end={url === '/'} onClick={() => setMenu(false)}>
                  {title}
                </NavLink>
              ))}
            </m.nav>
          )}
        </AnimatePresence>
      </header>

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
            <Link to="/admin">Mini Admin</Link>
          </div>
        </div>
      </footer>

      <AuthModal />
      <MiniCartDrawer />
    </>
  )
}