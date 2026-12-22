import { useState } from 'react';
import { ChevronDown, Save } from 'lucide-react';
import useAdminQuery from '../../hooks/useAdminQuery.js';
import { programLabel } from '../../utils/formatters.js';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import Dialog from '../ui/Dialog.jsx';
import Field from '../ui/Field.jsx';
import { ErrorState, LoadingState } from '../ui/StatePanel.jsx';

const FIELDS = [
  {
    name: 'nama_lengkap', label: 'Nama lengkap', wide: true,
    inputProps: { minLength: 3, maxLength: 100 },
    invalidMessage: 'Nama lengkap harus antara 3 hingga 100 karakter.',
  },
  {
    name: 'nim', label: 'NIM',
    inputProps: { maxLength: 20, pattern: '[A-Z][0-9]{2}\\.[0-9]{4}\\.[0-9]{5}' },
    invalidMessage: 'Format NIM tidak valid (contoh: A11.2025.16509).',
  },
  {
    name: 'no_hp', label: 'Nomor HP',
    inputProps: { type: 'tel', inputMode: 'numeric', maxLength: 13, pattern: '08[0-9]{8,11}' },
    invalidMessage: 'Nomor HP harus diawali 08 dan memiliki panjang 10-13 digit.',
  },
  {
    name: 'email', label: 'Email', wide: true,
    inputProps: { type: 'email', maxLength: 100 },
    invalidMessage: 'Masukkan alamat email yang valid (maksimal 100 karakter).',
  },
  { name: 'program_studi', label: 'Program studi', wide: true, invalidMessage: 'Program studi tidak valid.' },
];

function EditParticipantForm({ participant, programStudiOptions = [], onClose, onSave, saving }) {
  const initialValues = Object.fromEntries(FIELDS.map(({ name }) => [name, participant[name] ?? '']));
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const changes = Object.fromEntries(Object.entries(values).filter(([name, value]) => value !== initialValues[name]));
  const hasChanges = Object.keys(changes).length > 0;
  const programs = [...new Set([initialValues.program_studi, ...programStudiOptions])];

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: name === 'nim' ? value.toUpperCase() : value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setMessage('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving || !hasChanges) return;

    const form = event.currentTarget;
    const validation = {};
    for (const field of FIELDS) {
      if (!Object.hasOwn(changes, field.name)) continue;
      if (!changes[field.name].trim()) {
        validation[field.name] = `${field.label} wajib diisi.`;
      } else if (!form.elements.namedItem(field.name).validity.valid) {
        validation[field.name] = field.invalidMessage;
      }
    }

    setErrors(validation);
    setMessage('');
    if (Object.keys(validation).length) {
      form.elements.namedItem(Object.keys(validation)[0])?.focus();
      return;
    }

    try {
      await onSave(changes);
    } catch (error) {
      setErrors(error.errors || {});
      setMessage(error.message);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="participant-edit-form">
      <div className="dialog-body">
        <p className="edit-registration-id">ID pendaftaran #{participant.id}</p>
        {message && <Alert>{message}</Alert>}
        <div className="edit-form-grid">
          {FIELDS.map(({ name, label, wide, inputProps }) => {
            const id = `edit-${name}`;
            const controlProps = {
              id, name, value: values[name], onChange: handleChange, disabled: saving,
              className: 'control', required: true, 'aria-invalid': Boolean(errors[name]),
              'aria-describedby': errors[name] ? `${id}-error` : undefined,
            };

            return (
              <Field key={name} id={id} label={label} error={errors[name]} className={wide ? 'edit-field-wide' : ''}>
                {name === 'program_studi' ? (
                  <div className="select-wrap">
                    <select {...controlProps}>
                      {programs.map((program) => <option key={program} value={program}>{programLabel(program)}</option>)}
                    </select>
                    <ChevronDown size={18} aria-hidden="true" />
                  </div>
                ) : <input {...controlProps} {...inputProps} />}
              </Field>
            );
          })}
        </div>
      </div>
      <footer className="dialog-footer">
        <Button disabled={saving} onClick={onClose}>Batal</Button>
        <Button type="submit" variant="primary" icon={Save} loading={saving} disabled={!hasChanges}>
          {saving ? 'Menyimpan…' : 'Simpan perubahan'}
        </Button>
      </footer>
    </form>
  );
}

export default function EditParticipantDialog({ id, onClose, onSave }) {
  const [revision, setRevision] = useState(0);
  const [saving, setSaving] = useState(false);
  const { response, loading, error } = useAdminQuery(`/participants/${id}`, revision);

  async function saveChanges(changes) {
    setSaving(true);
    try {
      await onSave(id, changes);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog title="Edit pendaftar" onClose={onClose} busy={saving}>
      {response?.data ? (
        <EditParticipantForm participant={response.data} programStudiOptions={response.programStudiOptions} onClose={onClose} onSave={saveChanges} saving={saving} />
      ) : (
        <>
          <div className="dialog-body">
            {loading && <LoadingState label="Memuat data pendaftar…" />}
            {error && <ErrorState message={error.message} onRetry={() => setRevision((previous) => previous + 1)} />}
          </div>
          <footer className="dialog-footer"><Button onClick={onClose}>Tutup</Button></footer>
        </>
      )}
    </Dialog>
  );
}
