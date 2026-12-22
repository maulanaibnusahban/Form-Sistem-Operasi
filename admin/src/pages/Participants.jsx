import { useCallback, useState } from 'react';
import { Download } from 'lucide-react';
import { useAuth } from '../contexts/auth.js';
import useDebounce from '../hooks/useDebounce.js';
import useAdminQuery from '../hooks/useAdminQuery.js';
import { formatNumber, todayKey } from '../utils/formatters.js';
import Button from '../components/ui/Button.jsx';
import Toast from '../components/ui/Toast.jsx';
import ParticipantFilters from '../components/participants/ParticipantFilters.jsx';
import ParticipantTable from '../components/participants/ParticipantTable.jsx';
import ParticipantDetail from '../components/participants/ParticipantDetail.jsx';
import EditParticipantDialog from '../components/participants/EditParticipantDialog.jsx';
import DeleteParticipantDialog from '../components/participants/DeleteParticipantDialog.jsx';

const INITIAL_FILTERS = { programStudi: null, from: '', to: '', sort: 'newest', page: 1, limit: 10 };

function participantParams(filters, search, paginate = true) {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (filters.programStudi !== null) params.set('program_studi', filters.programStudi);
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  params.set('sort', filters.sort);
  if (paginate) {
    params.set('page', String(filters.page));
    params.set('limit', String(filters.limit));
  }
  return params.toString();
}

function downloadFile({ blob, filename }) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename || `pendaftar-${todayKey()}.xlsx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Participants() {
  const { request } = useAuth();
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [revision, setRevision] = useState(0);
  const [detailId, setDetailId] = useState(null);
  const [editId, setEditId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const debouncedSearch = useDebounce(search.trim());
  const searchPending = search.trim() !== debouncedSearch;
  const rangeError = filters.from && filters.to && filters.from > filters.to ? 'Tanggal akhir harus sama atau setelah tanggal awal.' : '';
  const path = searchPending || rangeError ? null : `/participants?${participantParams(filters, debouncedSearch)}`;
  const list = useAdminQuery(path, revision);
  const programs = useAdminQuery('/participants/program-studi', revision);
  const loading = searchPending || list.loading;
  const pagination = list.response?.pagination;
  const filtered = Boolean(debouncedSearch || filters.programStudi !== null || filters.from || filters.to);
  const refresh = () => setRevision((previous) => previous + 1);
  const dismissFeedback = useCallback(() => setFeedback(null), []);

  function updateFilter(name, value) {
    setFilters((previous) => ({ ...previous, [name]: value, page: 1 }));
  }

  function updateSearch(value) {
    setSearch(value);
    setFilters((previous) => ({ ...previous, page: 1 }));
  }

  function resetFilters() {
    setSearch('');
    setFilters(INITIAL_FILTERS);
  }

  async function exportParticipants() {
    if (loading || rangeError || exporting) return;
    setExporting(true);
    try {
      const exported = await request(`/participants/export?${participantParams(filters, debouncedSearch, false)}`, { responseType: 'blob' });
      downloadFile(exported);
      setFeedback({ tone: 'success', message: 'Export Excel berhasil.' });
    } catch (error) {
      setFeedback({ tone: 'error', message: error.message });
    } finally {
      setExporting(false);
    }
  }

  async function editParticipant(id, changes) {
    try {
      const result = await request(`/participants/${id}`, { method: 'PATCH', body: changes });
      setEditId(null);
      setFeedback({ tone: 'success', message: result.message });
      refresh();
    } catch (error) {
      if (error.status === 404) refresh();
      throw error;
    }
  }

  async function deleteParticipant(id) {
    try {
      const result = await request(`/participants/${id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      setFeedback({ tone: 'success', message: result.message });
      refresh(); // Query dashboard juga selalu dimuat ulang ketika halaman dashboard dibuka.
    } catch (error) {
      if (error.status === 404) refresh();
      throw error;
    }
  }

  return (
    <div className="participants-stack">
      <div className="page-intro">
        <div><h2>{pagination ? `${formatNumber(pagination.total)} pendaftar` : 'Daftar peserta'}</h2><p>{filtered ? 'Hasil pencarian dan filter' : 'Pendaftaran SEMNASTI'}</p></div>
        <Button variant="primary" icon={Download} loading={exporting} disabled={loading || Boolean(rangeError) || Boolean(list.error)} onClick={exportParticipants}>{exporting ? 'Mengekspor…' : 'Export Excel'}</Button>
      </div>
      <ParticipantFilters search={search} filters={filters} programs={programs.response?.data} programsLoading={programs.loading} programsError={programs.error} rangeError={rangeError} onSearch={updateSearch} onChange={updateFilter} onReset={resetFilters} onRetry={refresh} />
      <ParticipantTable
        rows={list.response?.data || []} pagination={pagination} limit={filters.limit} loading={loading} error={list.error} rangeError={rangeError} filtered={filtered}
        onDetail={setDetailId} onEdit={setEditId} onDelete={setDeleteTarget} onPageChange={(page) => setFilters((previous) => ({ ...previous, page }))}
        onLimitChange={(limit) => updateFilter('limit', limit)} onRetry={refresh} onReset={resetFilters}
      />
      {detailId !== null && <ParticipantDetail id={detailId} onClose={() => setDetailId(null)} />}
      {editId !== null && <EditParticipantDialog id={editId} onClose={() => setEditId(null)} onSave={editParticipant} />}
      {deleteTarget && <DeleteParticipantDialog participant={deleteTarget} onClose={() => setDeleteTarget(null)} onDelete={deleteParticipant} />}
      <Toast feedback={feedback} onClose={dismissFeedback} />
    </div>
  );
}
