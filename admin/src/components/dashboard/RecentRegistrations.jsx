import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDateTime, programLabel } from '../../utils/formatters.js';
import { EmptyState } from '../ui/StatePanel.jsx';

export default function RecentRegistrations({ registrations }) {
  return (
    <section className="panel recent-panel">
      <div className="panel-heading">
        <h2>Pendaftaran terbaru</h2>
        <Link to="/participants" className="text-link">Lihat semua <ArrowRight size={18} aria-hidden="true" /></Link>
      </div>
      {registrations.length ? (
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Pendaftaran terbaru">
          <table className="data-table recent-table">
            <thead><tr><th scope="col">Nama lengkap</th><th scope="col">NIM</th><th scope="col">Program studi</th><th scope="col">Waktu pendaftaran</th></tr></thead>
            <tbody>
              {registrations.map((row) => (
                <tr key={row.id}>
                  <td className="table-name">{row.nama_lengkap}</td>
                  <td className="mono-data">{row.nim}</td>
                  <td>{programLabel(row.program_studi)}</td>
                  <td className="mono-data">{formatDateTime(row.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <EmptyState title="Belum ada pendaftaran" description="Pendaftaran terbaru akan muncul setelah peserta mengirim formulir." />}
    </section>
  );
}
