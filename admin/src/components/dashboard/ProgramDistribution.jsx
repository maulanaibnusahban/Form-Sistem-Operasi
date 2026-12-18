import { EmptyState } from '../ui/StatePanel.jsx';
import { formatNumber, programLabel } from '../../utils/formatters.js';

export default function ProgramDistribution({ programs }) {
  const maximum = Math.max(1, ...programs.map((program) => program.count));
  return (
    <section className="panel chart-panel distribution-panel">
      <div className="panel-heading">
        <div><h2>Distribusi program studi</h2><p>Jumlah peserta per program studi</p></div>
      </div>
      {programs.length ? (
        <ul className="distribution-list">
          {programs.map((program) => (
            <li key={program.program_studi} className="distribution-item">
              <div className="distribution-label"><span>{programLabel(program.program_studi)}</span><strong>{formatNumber(program.count)}</strong></div>
              <div className="distribution-track" aria-hidden="true"><div className="distribution-fill" style={{ width: `${program.count / maximum * 100}%` }} /></div>
            </li>
          ))}
        </ul>
      ) : <EmptyState title="Belum ada pendaftar" />}
    </section>
  );
}
