import { useState } from 'react';
import useAdminQuery from '../../hooks/useAdminQuery.js';
import { formatDateTime, programLabel } from '../../utils/formatters.js';
import Dialog from '../ui/Dialog.jsx';
import Button from '../ui/Button.jsx';
import { ErrorState, LoadingState } from '../ui/StatePanel.jsx';

export default function ParticipantDetail({ id, onClose }) {
  const [revision, setRevision] = useState(0);
  const { response, loading, error } = useAdminQuery(`/participants/${id}`, revision);
  const row = response?.data;

  return (
    <Dialog title="Detail pendaftar" onClose={onClose}>
      <div className="dialog-body">
        {loading && <LoadingState label="Memuat detail pendaftar…" />}
        {error && <ErrorState message={error.message} onRetry={() => setRevision((previous) => previous + 1)} />}
        {row && (
          <dl className="detail-grid">
            <div className="detail-primary"><dt>Nama lengkap</dt><dd>{row.nama_lengkap}</dd></div>
            <div><dt>ID pendaftaran</dt><dd className="mono-data">#{row.id}</dd></div>
            <div><dt>NIM</dt><dd className="mono-data">{row.nim}</dd></div>
            <div><dt>Email</dt><dd>{row.email}</dd></div>
            <div><dt>Nomor HP</dt><dd className="mono-data">{row.no_hp}</dd></div>
            <div><dt>Program studi</dt><dd>{programLabel(row.program_studi)}</dd></div>
            <div><dt>Waktu pendaftaran</dt><dd>{formatDateTime(row.created_at)}</dd></div>
          </dl>
        )}
      </div>
      <footer className="dialog-footer"><Button onClick={onClose}>Tutup</Button></footer>
    </Dialog>
  );
}
