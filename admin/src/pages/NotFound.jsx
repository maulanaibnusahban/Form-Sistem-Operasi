import { Link } from 'react-router-dom';
import { ArrowLeft, FileQuestion } from 'lucide-react';

export default function NotFound() {
  return (
    <section className="panel not-found">
      <div className="state-icon"><FileQuestion size={32} aria-hidden="true" /></div>
      <h2>Halaman tidak ditemukan</h2>
      <p>Halaman yang Anda cari mungkin telah berpindah atau tidak tersedia.</p>
      <Link className="button button--primary" to="/dashboard"><ArrowLeft size={19} aria-hidden="true" /> Kembali ke dashboard</Link>
    </section>
  );
}
