import { ChevronDown, RotateCcw, Search, X } from 'lucide-react';
import Button from '../ui/Button.jsx';
import Field from '../ui/Field.jsx';
import Alert from '../ui/Alert.jsx';
import { programLabel } from '../../utils/formatters.js';

const sortOptions = [
  ['newest', 'Pendaftaran terbaru'],
  ['oldest', 'Pendaftaran terlama'],
  ['name-asc', 'Nama A–Z'],
  ['name-desc', 'Nama Z–A'],
];

export default function ParticipantFilters({ search, filters, programs, programsLoading, programsError, rangeError, onSearch, onChange, onReset, onRetry }) {
  const options = [...(programs || [])];
  if (filters.programStudi !== null && !options.includes(filters.programStudi)) options.push(filters.programStudi);

  return (
    <section className="panel filter-panel" aria-label="Pencarian dan filter peserta">
      <div className="filter-grid">
        <Field id="participant-search" label="Cari pendaftar">
          <div className="input-wrap">
            <Search size={19} aria-hidden="true" />
            <input id="participant-search" type="text" value={search} maxLength={100} onChange={(event) => onSearch(event.target.value)} placeholder="Nama, NIM, atau email" />
            {search && <button type="button" className="input-icon-button" aria-label="Hapus pencarian" onClick={() => onSearch('')}><X size={17} aria-hidden="true" /></button>}
          </div>
        </Field>
        <Field id="program-studi" label="Program studi">
          <div className="select-wrap">
            <select id="program-studi" className="control" value={filters.programStudi === null ? '' : `:${filters.programStudi}`} onChange={(event) => onChange('programStudi', event.target.value ? event.target.value.slice(1) : null)} disabled={programsLoading && !options.length}>
              <option value="">{programsLoading ? 'Memuat pilihan…' : 'Semua program studi'}</option>
              {options.map((program) => <option value={`:${program}`} key={program}>{programLabel(program)}</option>)}
            </select>
            <ChevronDown size={18} aria-hidden="true" />
          </div>
        </Field>
        <Field id="sort" label="Urutkan berdasarkan">
          <div className="select-wrap">
            <select id="sort" className="control" value={filters.sort} onChange={(event) => onChange('sort', event.target.value)}>
              {sortOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <ChevronDown size={18} aria-hidden="true" />
          </div>
        </Field>
        <Field id="date-from" label="Tanggal awal">
          <input id="date-from" className="control" type="date" value={filters.from} max={filters.to || undefined} onChange={(event) => onChange('from', event.target.value)} />
        </Field>
        <Field id="date-to" label="Tanggal akhir" error={rangeError}>
          <input id="date-to" className="control" type="date" value={filters.to} min={filters.from || undefined} onChange={(event) => onChange('to', event.target.value)} aria-invalid={Boolean(rangeError)} aria-describedby={rangeError ? 'date-to-error' : undefined} />
        </Field>
        <div className="filter-reset"><Button icon={RotateCcw} onClick={onReset}>Reset filter</Button></div>
      </div>
      {programsError && <Alert action={<button className="text-button" type="button" onClick={onRetry}>Coba lagi</button>}>Pilihan program studi gagal dimuat.</Alert>}
    </section>
  );
}
