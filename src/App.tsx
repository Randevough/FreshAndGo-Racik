import { lazy, Suspense } from 'react'
import { HashRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { domMax, LazyMotion, MotionConfig } from 'framer-motion'
import { AuthProvider } from './store/auth'
import { StoreDataProvider } from './store/storeData'
import { CartProvider } from './store/cart'
import SiteLayout from './components/layout/SiteLayout'
import LandingPage from './pages/LandingPage'
import { EmptyState } from './components/ui'

const CatalogPage = lazy(() => import('./pages/CatalogPage'))
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage'))
const ScentpediaPage = lazy(() => import('./pages/ScentpediaPage'))
const ScentLabPage = lazy(() => import('./pages/ScentLabPage'))
const CommunityPage = lazy(() => import('./pages/CommunityPage'))
const CartPage = lazy(() => import('./pages/CartPage'))
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'))
const OrdersPage = lazy(() => import('./pages/OrdersPage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))

function PageFallback() {
  return (
    <section className="wrap page-section">
      <p className="text-sm text-muted">Memuat halaman...</p>
    </section>
  )
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domMax} strict>
        <HashRouter>
          <AuthProvider>
            <StoreDataProvider>
              <CartProvider>
                <Routes>
                  <Route element={<SiteLayout />}>
                    <Route path="/" element={<LandingPage />} />
                    <Route
                      path="/katalog"
                      element={
                        <Suspense fallback={<PageFallback />}>
                          <CatalogPage />
                        </Suspense>
                      }
                    />
                    <Route path="/catalog" element={<Navigate to="/katalog" replace />} />
                    <Route
                      path="/produk/:slug"
                      element={
                        <Suspense fallback={<PageFallback />}>
                          <ProductDetailPage />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/scentpedia"
                      element={
                        <Suspense fallback={<PageFallback />}>
                          <ScentpediaPage />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/scent-lab"
                      element={
                        <Suspense fallback={<PageFallback />}>
                          <ScentLabPage />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/community"
                      element={
                        <Suspense fallback={<PageFallback />}>
                          <CommunityPage />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/cart"
                      element={
                        <Suspense fallback={<PageFallback />}>
                          <CartPage />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/checkout"
                      element={
                        <Suspense fallback={<PageFallback />}>
                          <CheckoutPage />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/orders"
                      element={
                        <Suspense fallback={<PageFallback />}>
                          <OrdersPage />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/admin"
                      element={
                        <Suspense fallback={<PageFallback />}>
                          <AdminPage />
                        </Suspense>
                      }
                    />
                    <Route
                      path="*"
                      element={
                        <section className="wrap page-section">
                          <EmptyState title="Halaman tidak ditemukan">
                            <p>Alamat ini belum tersedia.</p>
                            <Link to="/" className="btn btn-primary mt-6">
                              Kembali ke Home
                            </Link>
                          </EmptyState>
                        </section>
                      }
                    />
                  </Route>
                </Routes>
              </CartProvider>
            </StoreDataProvider>
          </AuthProvider>
        </HashRouter>
      </LazyMotion>
    </MotionConfig>
  )
}