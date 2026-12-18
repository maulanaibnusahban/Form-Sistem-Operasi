import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import Dialog from '../ui/Dialog.jsx';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';

export default function DeleteParticipantDialog({ participant, onClose, onDelete }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  async function confirmDelete() {
    if (deleting) return;
    setDeleting(true);
    setError('');
    try {
      await onDelete(participant.id);
    } catch (failure) {
      setError(failure.message);
      setDeleting(false);
    }
  }

  return (
    <Dialog title="Hapus pendaftar" onClose={onClose} busy={deleting} alert>
      <div className="dialog-body delete-body">
        <span className="state-icon state-icon--error"><Trash2 size={25} aria-hidden="true" /></span>
        <p className="delete-question">Hapus data <strong>{participant.nama_lengkap}</strong>?</p>
        <p>Data yang dihapus tidak dapat dikembalikan melalui aplikasi.</p>
        {error && <Alert>{error}</Alert>}
      </div>
      <footer className="dialog-footer">
        <Button disabled={deleting} onClick={onClose}>Batal</Button>
        <Button variant="danger" icon={Trash2} loading={deleting} onClick={confirmDelete}>{deleting ? 'Menghapus…' : 'Hapus data'}</Button>
      </footer>
    </Dialog>
  );
}
