import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Song, LRCLine } from '../../types';
import { parseLRC } from '../../utils/lrcParser';
import { ArtistUploadView } from '../ArtistUploadView';

interface PlaysAnalyticsViewProps {
  playsCycle: 'Daily' | 'Weekly' | 'Monthly';
  setPlaysCycle: (cycle: 'Daily' | 'Weekly' | 'Monthly') => void;
}

export const PlaysAnalyticsView: React.FC<PlaysAnalyticsViewProps> = ({ playsCycle, setPlaysCycle }) => {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let chartInstance: any = null;

    const renderChart = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if ((window as any).Chart) {
        const existingChart = (window as any).Chart.getChart(canvas);
        if (existingChart) existingChart.destroy();

        const gradient = ctx.createLinearGradient(0, 0, 0, 450);
        gradient.addColorStop(0, 'rgba(0, 221, 250, 0.15)');
        gradient.addColorStop(1, 'rgba(0, 221, 250, 0)');

        chartInstance = new (window as any).Chart(ctx, {
          type: 'line',
          data: {
            labels: ['Jun 01', 'Jun 05', 'Jun 10', 'Jun 15', 'Jun 20', 'Jun 25', 'Jun 30'],
            datasets: [
              {
                label: 'Current Period',
                data: [12000, 19000, 15000, 28000, 22000, 34000, 42000],
                borderColor: '#00ddfa',
                borderWidth: 3,
                fill: true,
                backgroundColor: gradient,
                tension: 0.45,
                pointRadius: 6,
                pointBackgroundColor: '#00ddfa',
                pointBorderColor: '#131315',
                pointBorderWidth: 2,
                pointHoverRadius: 8,
                pointHoverBackgroundColor: '#aef0ff',
                pointHoverBorderWidth: 3
              },
              {
                label: 'Previous Period',
                data: [10000, 15000, 12000, 21000, 18000, 25000, 31000],
                borderColor: '#3b494c',
                borderWidth: 2,
                borderDash: [8, 8],
                fill: false,
                tension: 0.45,
                pointRadius: 0
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: {
                backgroundColor: '#201f22',
                titleFont: { family: 'Geist, sans-serif', size: 14, weight: '600' },
                bodyFont: { family: 'JetBrains Mono, monospace', size: 12 },
                padding: 12,
                borderColor: '#3b494c',
                borderWidth: 1,
                displayColors: false
              }
            },
            scales: {
              y: {
                grid: {
                  color: 'rgba(59, 73, 76, 0.3)',
                  drawBorder: false
                },
                ticks: {
                  color: '#859397',
                  font: { family: 'JetBrains Mono, monospace', size: 11 },
                  padding: 15,
                  callback: function (value: any) {
                    return value.toLocaleString();
                  }
                }
              },
              x: {
                grid: { display: false },
                ticks: {
                  color: '#859397',
                  font: { family: 'JetBrains Mono, monospace', size: 11 },
                  padding: 15
                }
              }
            }
          }
        });
      }
    };

    if ((window as any).Chart) {
      renderChart();
    } else {
      const scriptId = 'chartjs-script';
      let script = document.getElementById(scriptId) as HTMLScriptElement;
      if (!script) {
        script = document.createElement('script');
        script.id = scriptId;
        script.src = 'https://cdn.jsdelivr.net/npm/chart.js';
        script.onload = () => renderChart();
        document.head.appendChild(script);
      } else {
        script.addEventListener('load', renderChart);
      }
    }

    return () => {
      if (chartInstance) chartInstance.destroy();
    };
  }, [playsCycle]);

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const hours = Array.from({ length: 24 }, (_, i) => i);

  const getHeatmapColor = (dayIdx: number, hour: number) => {
    const pseudoRandom = ((dayIdx * 24 + hour * 13) % 100) / 100;
    let intensity = pseudoRandom * 0.5;
    if (hour >= 18 && hour <= 22) intensity += 0.4;
    if (dayIdx >= 5) intensity += 0.2;

    if (intensity > 0.8) {
      return 'bg-primary-container shadow-[0_0_8px_rgba(0,221,250,0.4)]';
    } else if (intensity > 0.5) {
      return 'bg-primary-container/60';
    } else if (intensity > 0.2) {
      return 'bg-primary-container/20';
    } else {
      return 'bg-surface-container-high';
    }
  };

  return (
    <div className="space-y-12 animate-fadeIn font-body-md">
      {/* Header Section */}
      <header className="mb-16 flex flex-col md:flex-row md:items-end justify-between gap-8 border-b border-outline-variant/30 pb-12">
        <div className="space-y-4">
          <nav className="flex items-center gap-3">
            <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-[0.2em]">Studio Analytics</span>
            <span className="material-symbols-outlined text-on-surface-variant text-[14px]">chevron_right</span>
            <span className="font-label-sm text-label-sm text-primary-container uppercase tracking-[0.2em]">Streaming Pulse</span>
          </nav>
          <div>
            <h1 className="font-display-lg text-display-lg text-on-surface mb-3">Streaming Pulse</h1>
            <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl leading-relaxed">
              Visualizing global velocity and real-time audience engagement. Track peak performance hours and optimize your release cycles.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex bg-surface-container-low rounded-xl p-1 border border-outline-variant">
            {(['Daily', 'Weekly', 'Monthly'] as const).map((cycle) => (
              <button
                key={cycle}
                type="button"
                onClick={() => setPlaysCycle(cycle)}
                className={`px-6 py-2 font-label-sm text-label-sm rounded-lg transition-all cursor-pointer ${
                  playsCycle === cycle
                    ? 'bg-primary-container text-[#001f25] font-semibold shadow-lg shadow-primary-container/20'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {cycle}
              </button>
            ))}
          </div>
          <button type="button" className="flex items-center gap-3 bg-surface-container-high border border-outline-variant px-6 py-3 rounded-xl font-label-sm text-label-sm hover:bg-surface-variant transition-all cursor-pointer">
            <span className="material-symbols-outlined text-[20px]">calendar_today</span>
            Last 30 Days
          </button>
        </div>
      </header>

      {/* Top Grid: Comparison & KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
        {/* Main Comparison Chart */}
        <section className="lg:col-span-9 glass-card rounded-2xl p-8 flex flex-col min-h-[500px]">
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-10">
            <div>
              <h2 className="font-headline-md text-headline-md mb-2">Performance Overview</h2>
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-primary-container"></span>
                  <span className="font-label-sm text-label-sm text-on-surface-variant">Current Cycle</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-outline-variant"></span>
                  <span className="font-label-sm text-label-sm text-on-surface-variant">Benchmark Period</span>
                </div>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <div className="flex items-center sm:justify-end gap-2 text-primary-container">
                <span className="material-symbols-outlined">trending_up</span>
                <span className="font-display-lg text-[32px] font-bold">+12.4%</span>
              </div>
              <div className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Net Growth vs. Previous</div>
            </div>
          </div>
          <div className="flex-grow relative min-h-[364px]">
            <canvas ref={canvasRef} id="performanceChart" className="w-full h-full block" />
          </div>
        </section>

        {/* KPI Vertical Column */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          <div className="glass-card rounded-2xl p-8 border-l-4 border-l-primary-container group">
            <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-widest mb-4">Total Streams</p>
            <h3 className="font-display-lg text-[36px] leading-none mb-3">1,248,302</h3>
            <div className="flex items-center gap-2 text-primary-container/80">
              <span className="font-label-sm text-label-sm">↑ 42.1k active today</span>
            </div>
          </div>
          <div className="glass-card rounded-2xl p-8 border-l-4 border-l-outline-variant group">
            <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-widest mb-4">Unique Listeners</p>
            <h3 className="font-display-lg text-[36px] leading-none mb-3">482,091</h3>
            <div className="flex items-center gap-2 text-primary-container/80">
              <span className="font-label-sm text-label-sm">↑ 8.4% from peak</span>
            </div>
          </div>
          <div className="glass-card rounded-2xl p-8 border-l-4 border-l-outline-variant group">
            <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-widest mb-4">Save Rate</p>
            <h3 className="font-display-lg text-[36px] leading-none mb-3">24.8%</h3>
            <div className="flex items-center gap-2 text-on-surface-variant">
              <span className="font-label-sm text-label-sm">Stable conversion</span>
            </div>
          </div>
        </div>
      </div>

      {/* Heatmap Section */}
      <section className="glass-card rounded-2xl p-8 mb-12 relative overflow-hidden group/heatmap">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary-container/5 rounded-full blur-[100px] -mr-32 -mt-32"></div>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center gap-3 mb-1">
              <h2 className="font-headline-md text-headline-md tracking-tight">Peak Listening Times</h2>
              <span className="px-2 py-0.5 rounded-full bg-primary-container/10 border border-primary-container/20 text-primary-container font-label-sm text-[10px] uppercase tracking-widest animate-pulse">Peak Hour: 21:00 UTC</span>
            </div>
            <p className="font-body-md text-on-surface-variant/80 text-[14px]">Global engagement density mapped across a 168-hour weekly cycle.</p>
          </div>

          <div className="flex items-center gap-6 bg-surface-container-low/50 backdrop-blur-md px-5 py-3 rounded-xl border border-outline-variant/50">
            <div className="flex flex-col">
              <span className="font-label-sm text-[10px] text-on-surface-variant/50 uppercase tracking-widest mb-1">Density Scale</span>
              <div className="flex gap-1">
                <div className="w-8 h-2 bg-surface-container-highest rounded-full"></div>
                <div className="w-8 h-2 bg-primary-container/30 rounded-full"></div>
                <div className="w-8 h-2 bg-primary-container/60 rounded-full"></div>
                <div className="w-8 h-2 bg-primary-container rounded-full shadow-[0_0_10px_rgba(0,221,250,0.4)]"></div>
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto no-scrollbar">
          <div className="min-w-[1000px] p-1">
            <div className="grid grid-cols-[80px_1fr] gap-6">
              <div className="grid grid-rows-7 gap-2 font-label-sm text-on-surface-variant/60 pt-1">
                {days.map((day, idx) => (
                  <div
                    key={day}
                    className={`h-6 flex items-center justify-end pr-4 border-r border-outline-variant/20 ${
                      idx >= 5 ? 'font-semibold text-primary-container/70' : ''
                    }`}
                  >
                    {day}
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-24 gap-2" id="heatmapGrid">
                  {days.map((_, dayIdx) =>
                    hours.map((hour) => (
                      <div
                        key={`${dayIdx}-${hour}`}
                        className={`h-6 rounded-[2px] transition-all cursor-pointer hover:ring-2 hover:ring-primary-container hover:z-10 ${getHeatmapColor(
                          dayIdx,
                          hour
                        )}`}
                        title={`${days[dayIdx]} ${String(hour).padStart(2, '0')}:00 UTC`}
                      />
                    ))
                  )}
                </div>

                <div className="grid grid-cols-24 gap-2 mt-8">
                  <div className="col-span-24 h-px bg-gradient-to-r from-transparent via-outline-variant/30 to-transparent mb-4"></div>
                  <div className="contents font-label-sm text-[11px] text-on-surface-variant/40 text-center">
                    {['00', '02', '04', '06', '08', '10', '12', '14', '16', '18', '20', '22'].map((time) => (
                      <div key={time} className="col-span-2">{time}</div>
                    ))}
                    <div className="col-start-1 col-span-24 flex justify-between px-2 mt-2 text-[10px] uppercase tracking-[0.2em] text-on-surface-variant/30">
                      <span>Midnight</span>
                      <span>Noon</span>
                      <span>Night</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Discovery Sources */}
        <section className="lg:col-span-5 glass-card rounded-2xl p-8">
          <h2 className="font-headline-md text-headline-md mb-8">Discovery Source</h2>
          <div className="space-y-8">
            <div className="group">
              <div className="flex justify-between items-center mb-3">
                <span className="font-body-md text-on-surface group-hover:text-primary-container transition-colors">Algorithmic Playlists</span>
                <span className="font-label-sm text-primary-container font-semibold">42%</span>
              </div>
              <div className="h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                <div className="h-full bg-primary-container w-[42%] rounded-full shadow-[0_0_8px_rgba(0,221,250,0.3)] transition-all duration-1000"></div>
              </div>
            </div>
            <div className="group">
              <div className="flex justify-between items-center mb-3">
                <span className="font-body-md text-on-surface group-hover:text-primary-container transition-colors">User Libraries &amp; Search</span>
                <span className="font-label-sm text-primary-container font-semibold">28%</span>
              </div>
              <div className="h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                <div className="h-full bg-primary-container w-[28%] rounded-full opacity-80 transition-all duration-1000"></div>
              </div>
            </div>
            <div className="group">
              <div className="flex justify-between items-center mb-3">
                <span className="font-body-md text-on-surface group-hover:text-primary-container transition-colors">Artist Profile</span>
                <span className="font-label-sm text-primary-container font-semibold">15%</span>
              </div>
              <div className="h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                <div className="h-full bg-primary-container w-[15%] rounded-full opacity-60 transition-all duration-1000"></div>
              </div>
            </div>
            <div className="group">
              <div className="flex justify-between items-center mb-3">
                <span className="font-body-md text-on-surface group-hover:text-primary-container transition-colors">Editorial Placement</span>
                <span className="font-label-sm text-primary-container font-semibold">10%</span>
              </div>
              <div className="h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                <div className="h-full bg-primary-container w-[10%] rounded-full opacity-40 transition-all duration-1000"></div>
              </div>
            </div>
          </div>
        </section>

        {/* Top Tracks */}
        <section className="lg:col-span-7 glass-card rounded-2xl p-8">
          <div className="flex justify-between items-center mb-8">
            <h2 className="font-headline-md text-headline-md">Top Performing Tracks</h2>
            <a className="font-label-sm text-label-sm text-primary-container hover:text-primary-container/80 transition-colors uppercase tracking-widest border-b border-primary-container/30 pb-0.5" href="#">View All</a>
          </div>
          <div className="space-y-2">
            {/* Track 1 */}
            <div className="flex items-center gap-6 p-4 rounded-xl hover:bg-surface-container-high/50 transition-all group border border-transparent hover:border-outline-variant/30">
              <div className="w-14 h-14 bg-surface-container-highest rounded-lg overflow-hidden flex-shrink-0 shadow-xl">
                <img className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDitJqO7QMOGzXd_LcmYJJC72gDqGvLZT4V3vHwH_kvcnXi1d4ip36EMLh3w7Gw2jLeEmQsBSZtcTopdbHJ0aE8BKvDKDENqW8Ajs7Qu_mi8S0TSG8o_q2iAu-6DElBOPs88gHoESTCexOX9Q_Cnb-nU1Q_VvUvhNXXG2qFk4GValeTd6ojnWM_hnGdb4_c0gtlF8EbZFAOuoxSmmeiy_rYMEPuJRpDJoI4Ww3MuQuCUmIDvJrCcHYG_9jhd9LfjG9fbmOLH5rUL08" alt="Nebula Drift" />
              </div>
              <div className="flex-grow">
                <p className="font-headline-md text-body-md font-semibold text-on-surface mb-1">Nebula Drift</p>
                <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-tight">342,000 Total Streams</p>
              </div>
              <div className="text-right">
                <div className="flex items-center justify-end gap-1 text-primary-container font-semibold font-label-sm">
                  <span className="material-symbols-outlined text-[16px]">arrow_upward</span>
                  8.2%
                </div>
                <div className="text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="material-symbols-outlined text-[18px]">equalizer</span>
                </div>
              </div>
            </div>
            {/* Track 2 */}
            <div className="flex items-center gap-6 p-4 rounded-xl hover:bg-surface-container-high/50 transition-all group border border-transparent hover:border-outline-variant/30">
              <div className="w-14 h-14 bg-surface-container-highest rounded-lg overflow-hidden flex-shrink-0 shadow-xl">
                <img className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCXE7umXsR7PmUSvXN0CDQvuCUxVBBRHcs7Ev44Orx28sfcpSbMbuV092u9XZYL37j1ahvaeUlQ_n-6FEGkNaQZf-v-4x-uI9VcdNuqXPlPYyerlQPmHychb2-3_p8Xva3OuN5mId4B5bBbt60pAjYYtHy8yMkXOXwO3Wezn-P_C-zVtViCdUm02rKLkcqFJ_8aKEmNjnAPimwvqYc50b51g-gYfbkgJhVPiaGF29fk4RhoMMwAWDV46BfWtXEh6-wGk-h7qCmpn58" alt="Signal Fragment" />
              </div>
              <div className="flex-grow">
                <p className="font-headline-md text-body-md font-semibold text-on-surface mb-1">Signal Fragment</p>
                <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-tight">218,500 Total Streams</p>
              </div>
              <div className="text-right">
                <div className="flex items-center justify-end gap-1 text-error font-semibold font-label-sm">
                  <span className="material-symbols-outlined text-[16px]">arrow_downward</span>
                  2.1%
                </div>
                <div className="text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="material-symbols-outlined text-[18px]">equalizer</span>
                </div>
              </div>
            </div>
            {/* Track 3 */}
            <div className="flex items-center gap-6 p-4 rounded-xl hover:bg-surface-container-high/50 transition-all group border border-transparent hover:border-outline-variant/30">
              <div className="w-14 h-14 bg-surface-container-highest rounded-lg overflow-hidden flex-shrink-0 shadow-xl">
                <img className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBsmBI6qGeR3IlWk84FGZMI3XCIh8_mSysu-Au2L-BnwU5wWrIs2tPVMKrmV-wpo6VLWxp1inl2GmbUnjeeOtZVAaJ9U7oPuYrNTJ0OszV7vs88a0FEWzQSMUpMtaImKKxGDxtNGVtAuARnb8lyIS5kfqUwYnK3fbh6qGWEW8Zq9jD37z1xYc-XVeIdE5or4l2glp9dH8AC-A_VE88kANcccVZNwihwpxzFxPiImPMQTwHmi2HNKCS0XDMETh57bIMBED6tY1XLC6w" alt="Void Echo" />
              </div>
              <div className="flex-grow">
                <p className="font-headline-md text-body-md font-semibold text-on-surface mb-1">Void Echo</p>
                <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-tight">194,200 Total Streams</p>
              </div>
              <div className="text-right">
                <div className="flex items-center justify-end gap-1 text-primary-container font-semibold font-label-sm">
                  <span className="material-symbols-outlined text-[16px]">arrow_upward</span>
                  15.4%
                </div>
                <div className="text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="material-symbols-outlined text-[18px]">equalizer</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
