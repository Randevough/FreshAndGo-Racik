import { useAuth } from '../store/auth'
import { Button, EmptyState } from '../components/ui'
import AdminShell from '../components/admin/AdminShell'
import { AdminToastProvider } from '../components/admin/AdminToast'
import '../components/admin/admin.css'

export default function AdminPage() {
  const { currentUser, loginAsDemo } = useAuth()

  // The toast provider sits above the gate so a reset (which signs the admin out)
  // can still confirm itself.
  return (
    <AdminToastProvider>
      {currentUser?.role !== 'admin' ? (
        <section className="wrap page-section admin-page">
          <EmptyState title="Akses Admin">
            <p className="mb-6 text-muted">
              Halaman ini hanya tersedia untuk akun Admin. Gunakan 1 klik di bawah untuk masuk
              sebagai Admin demo.
            </p>
            <Button onClick={() => loginAsDemo('user-admin')}>Masuk sebagai Admin demo</Button>
          </EmptyState>
        </section>
      ) : (
        <AdminShell />
      )}
    </AdminToastProvider>
  )
}
