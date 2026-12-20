import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise'
import { useStoreData } from '../../../store/storeData'
import { useAdminToast } from '../AdminToast'
import { InlineConfirm } from '../AdminUi'

export default function SystemModule() {
  const { resetAllDemoData } = useStoreData()
  const { notify } = useAdminToast()

  return (
    <div className="admin-stack">
      <section className="admin-card admin-system-card" aria-labelledby="system-reset-title">
        <div className="admin-system-copy">
          <h2 id="system-reset-title">Reset data demo</h2>
          <p>
            Mengembalikan pesanan, bibit, kode promo, resep komunitas, akun demo, dan isi Cart ke
            kondisi awal. Kamu akan keluar dari akun Admin. Tindakan ini tidak bisa dibatalkan.
          </p>
        </div>
        <InlineConfirm
          triggerLabel="Reset data demo"
          triggerIcon={<ArrowCounterClockwiseIcon size={16} aria-hidden="true" />}
          message="Semua perubahan Admin dan data demo akan kembali ke kondisi awal. Lanjutkan?"
          confirmLabel="Ya, reset sekarang"
          onConfirm={() => {
            resetAllDemoData()
            notify('Data demo dikembalikan ke kondisi awal.')
          }}
        />
      </section>
    </div>
  )
}
