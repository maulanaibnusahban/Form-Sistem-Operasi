export default function DashboardSkeleton() {
  return (
    <div className="dashboard-stack" role="status" aria-label="Memuat statistik dashboard">
      <div className="stats-grid" aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => (
          <div className="panel stat-card" key={index}><span className="skeleton skeleton-label" /><span className="skeleton skeleton-number" /></div>
        ))}
      </div>
      <div className="dashboard-charts" aria-hidden="true">
        <div className="panel chart-panel"><span className="skeleton skeleton-label" /><span className="skeleton skeleton-chart" /></div>
        <div className="panel chart-panel"><span className="skeleton skeleton-label" /><span className="skeleton skeleton-chart" /></div>
      </div>
      <div className="panel skeleton-recent" aria-hidden="true"><span className="skeleton skeleton-label" /><span className="skeleton skeleton-table" /></div>
    </div>
  );
}
