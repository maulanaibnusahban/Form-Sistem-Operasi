import { ChevronLeft, ChevronRight, Eye, Pencil, Trash2, ChevronDown, ArrowLeftRight } from 'lucide-react';
import Button from '../ui/Button.jsx';
import { EmptyState, ErrorState } from '../ui/StatePanel.jsx';
import { formatDate, formatTime, formatNumber, programLabel } from '../../utils/formatters.js';

function TableSkeleton() {
  return (
    <div className="table-skeleton" role="status" aria-label="Memuat data pendaftar">
      {Array.from({ length: 5 }, (_, index) => (
        <div className="skeleton-row" key={index} aria-hidden="true"><span className="skeleton" /><span className="skeleton" /><span className="skeleton" /><span className="skeleton" /></div>
      ))}
    </div>
  );
}

export default function ParticipantTable({ rows, pagination, limit, loading, error, rangeError, filtered, onDetail, onEdit, onDelete, onPageChange, onLimitChange, onRetry, onReset }) {
  const ready = !loading && !error && !rangeError && Boolean(pagination);
  const page = pagination?.page || 1;
  const totalPages = pagination?.totalPages || 1;
  const total = pagination?.total || 0;
  const offset = (page - 1) * limit;

  return (
    <section className="panel table-panel" aria-label="Tabel data pendaftar" aria-busy={loading}>
      {loading ? <TableSkeleton /> : error ? <ErrorState message={error.message} onRetry={onRetry} /> : rangeError ? (
        <EmptyState title="Periksa rentang tanggal" description={rangeError} />
      ) : rows.length ? (
        <>
        <div className="table-scroll-hint"><ArrowLeftRight size={17} aria-hidden="true" /> Geser tabel untuk melihat semua kolom.</div>
        <div className="table-scroll" role="region" aria-label="Data pendaftar, dapat digulir horizontal" tabIndex={0}>
          <table className="data-table participant-table">
            <thead>
              <tr>
                <th scope="col" className="number-cell">No.</th><th scope="col">Nama lengkap</th><th scope="col">NIM</th><th scope="col">Email</th>
                <th scope="col">Nomor HP</th><th scope="col">Program studi</th><th scope="col">Tanggal pendaftaran</th><th scope="col" className="actions-cell">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.id}>
                  <td className="number-cell mono-data">{formatNumber(offset + index + 1)}</td>
                  <td className="table-name">{row.nama_lengkap}</td>
                  <td className="mono-data">{row.nim}</td>
                  <td className="email-cell">{row.email}</td>
                  <td className="mono-data">{row.no_hp}</td>
                  <td>{programLabel(row.program_studi)}</td>
                  <td className="date-cell"><span>{formatDate(row.created_at)}</span>{row.created_at && <small>{formatTime(row.created_at)}</small>}</td>
                  <td className="actions-cell">
                    <div className="row-actions">
                      <button type="button" className="icon-button action-button" aria-label={`Lihat detail ${row.nama_lengkap}`} title="Lihat detail" onClick={() => onDetail(row.id)}><Eye size={19} aria-hidden="true" /></button>
                      <button type="button" className="icon-button action-button" aria-label={`Edit ${row.nama_lengkap} (${row.nim})`} title="Edit pendaftar" onClick={() => onEdit(row.id)}><Pencil size={18} aria-hidden="true" /></button>
                      <button type="button" className="icon-button action-button action-button--danger" aria-label={`Hapus ${row.nama_lengkap}`} title="Hapus pendaftar" onClick={() => onDelete(row)}><Trash2 size={18} aria-hidden="true" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      ) : (
        <EmptyState
          title={filtered ? 'Data tidak ditemukan' : 'Belum ada pendaftar'}
          description={filtered ? 'Coba sesuaikan pencarian atau filter yang digunakan.' : 'Data akan muncul setelah peserta mengirim formulir pendaftaran.'}
          action={filtered && <Button onClick={onReset}>Reset filter</Button>}
        />
      )}
      <footer className="table-footer">
        <div className="table-footer-left">
          <label htmlFor="page-limit" className="page-limit-label">Per halaman</label>
          <div className="select-wrap page-limit-select">
            <select id="page-limit" className="control" value={limit} onChange={(event) => onLimitChange(Number(event.target.value))}>
              {[10, 25, 50].map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </div>
          <span className="table-summary" aria-live="polite">{ready ? `${total ? formatNumber(offset + 1) : '0'}–${formatNumber(total ? offset + rows.length : 0)} dari ${formatNumber(total)} data` : loading ? 'Memuat data…' : ''}</span>
        </div>
        <div className="pagination" aria-label="Pagination">
          <button type="button" className="icon-button" disabled={!ready || page <= 1} aria-label="Halaman sebelumnya" onClick={() => onPageChange(page - 1)}><ChevronLeft size={21} aria-hidden="true" /></button>
          <span>Halaman {ready ? formatNumber(page) : '—'} dari {ready ? formatNumber(totalPages) : '—'}</span>
          <button type="button" className="icon-button" disabled={!ready || page >= totalPages} aria-label="Halaman berikutnya" onClick={() => onPageChange(page + 1)}><ChevronRight size={21} aria-hidden="true" /></button>
        </div>
      </footer>
    </section>
  );
}
