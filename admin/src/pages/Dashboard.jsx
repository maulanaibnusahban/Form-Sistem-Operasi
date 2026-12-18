import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import useAdminQuery from '../hooks/useAdminQuery.js';
import { formatToday } from '../utils/formatters.js';
import StatisticsCards from '../components/dashboard/StatisticsCards.jsx';
import RegistrationChart from '../components/dashboard/RegistrationChart.jsx';
import ProgramDistribution from '../components/dashboard/ProgramDistribution.jsx';
import RecentRegistrations from '../components/dashboard/RecentRegistrations.jsx';
import DashboardSkeleton from '../components/dashboard/DashboardSkeleton.jsx';
import Button from '../components/ui/Button.jsx';
import { ErrorState } from '../components/ui/StatePanel.jsx';

export default function Dashboard() {
  const [revision, setRevision] = useState(0);
  const { loading, response, error } = useAdminQuery('/dashboard', revision);
  const refresh = () => setRevision((previous) => previous + 1);
  const data = response?.data;

  return (
    <div className="dashboard-stack">
      <div className="page-intro">
        <div><h2>Ringkasan pendaftaran</h2><p>{formatToday()} · WIB</p></div>
        <Button icon={RefreshCw} onClick={refresh} loading={loading}>Perbarui</Button>
      </div>
      {loading && <DashboardSkeleton />}
      {error && <section className="panel"><ErrorState message={error.message} onRetry={refresh} /></section>}
      {data && (
        <>
          <StatisticsCards statistics={data.statistics} />
          <div className="dashboard-charts">
            <RegistrationChart trend={data.trend} />
            <ProgramDistribution programs={data.programDistribution} />
          </div>
          <RecentRegistrations registrations={data.recentRegistrations} />
        </>
      )}
    </div>
  );
}
