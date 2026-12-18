import { Users, UserPlus, CalendarDays, GraduationCap } from 'lucide-react';
import { formatNumber } from '../../utils/formatters.js';

const metrics = [
  { key: 'total', label: 'Total pendaftar', icon: Users, color: 'yellow' },
  { key: 'today', label: 'Pendaftar hari ini', icon: UserPlus, color: 'lime' },
  { key: 'lastSevenDays', label: '7 hari terakhir', icon: CalendarDays, color: 'blue' },
  { key: 'programCount', label: 'Program studi', icon: GraduationCap, color: 'pink' },
];

export default function StatisticsCards({ statistics }) {
  return (
    <section className="stats-grid" aria-label="Statistik pendaftaran">
      {metrics.map(({ key, label, icon: Icon, color }) => (
        <article className="panel stat-card" key={key}>
          <div className="stat-card-heading">
            <h3>{label}</h3>
            <span className={`stat-icon stat-icon--${color}`}><Icon size={23} strokeWidth={2.15} aria-hidden="true" /></span>
          </div>
          <strong className="stat-value">{formatNumber(statistics[key])}</strong>
        </article>
      ))}
    </section>
  );
}
