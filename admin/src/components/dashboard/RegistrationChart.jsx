import { useEffect, useRef } from 'react';
import { Chart, BarController, BarElement, CategoryScale, LinearScale, Tooltip } from 'chart.js';
import { formatChartDate, formatNumber } from '../../utils/formatters.js';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

const countLabels = {
  id: 'registrationCounts',
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    ctx.save();
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = '#000000';
    chart.getDatasetMeta(0).data.forEach((bar, index) => {
      ctx.fillText(formatNumber(chart.data.datasets[0].data[index]), bar.x, bar.y - 4);
    });
    ctx.restore();
  },
};

export default function RegistrationChart({ trend }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const chart = new Chart(canvasRef.current, {
      type: 'bar',
      plugins: [countLabels],
      data: {
        labels: trend.map((row) => formatChartDate(row.date)),
        datasets: [{
          data: trend.map((row) => row.count),
          backgroundColor: trend.map((_, index) => index === trend.length - 1 ? '#B8F500' : '#FFE500'),
          hoverBackgroundColor: '#4D96FF',
          borderColor: '#000000',
          borderWidth: 2,
          borderSkipped: false,
          maxBarThickness: 42,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        layout: { padding: { top: 20, right: 4 } },
        font: { family: 'Space Mono, monospace', size: 11 },
        color: '#000000',
        plugins: {
          tooltip: {
            displayColors: false,
            cornerRadius: 0,
            callbacks: { label: (context) => `${formatNumber(context.parsed.y)} pendaftar` },
          },
        },
        scales: {
          x: { grid: { display: false }, ticks: { autoSkip: false, maxRotation: 0, color: '#333333', font: { size: 10 } }, border: { color: '#000000' } },
          y: { beginAtZero: true, suggestedMax: 1, ticks: { precision: 0, maxTicksLimit: 5, color: '#333333' }, grid: { color: '#DCD9CC' }, border: { display: false } },
        },
      },
    });
    let active = true;
    document.fonts.ready.then(() => { if (active) chart.update('none'); });
    return () => { active = false; chart.destroy(); };
  }, [trend]);

  const summary = trend.map((row) => `${formatChartDate(row.date)}: ${formatNumber(row.count)} pendaftar`).join(', ');

  return (
    <section className="panel chart-panel">
      <div className="panel-heading">
        <div>
          <h2>Tren pendaftaran</h2>
          <p>{formatChartDate(trend[0].date)} – {formatChartDate(trend[trend.length - 1].date)} · WIB</p>
        </div>
      </div>
      <div className="chart-area"><canvas ref={canvasRef} role="img" aria-label={`Tren pendaftaran. ${summary}`} /></div>
    </section>
  );
}
