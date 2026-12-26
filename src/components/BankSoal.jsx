import BankSoalDashboard from './bank-soal/BankSoalDashboard'

/**
 * Pintu masuk modul Bank Soal siswa.
 * Berisi kartu 4 subtopik, kuis 10 soal, nilai langsung, pembahasan, dan riwayat.
 */
export default function BankSoal({ studentId }) {
  return <BankSoalDashboard studentId={studentId} />
}
