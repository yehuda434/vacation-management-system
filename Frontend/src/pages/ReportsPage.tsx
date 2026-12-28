import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, Download, Heart, MapPin, TrendingUp } from 'lucide-react';
import { extractErrorMessage } from '../config/api';
import { reportsService } from '../services/reports.service';
import { VacationReportItem } from '../types';

export const ReportsPage: React.FC = () => {
  const [reportData, setReportData] = useState<VacationReportItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    let isMounted = true;
    reportsService
      .getLikesReport()
      .then((items) => {
        if (isMounted) setReportData(items);
      })
      .catch((err) => {
        if (isMounted) {
          setError(extractErrorMessage(err, 'Failed to load likes report.'));
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleDownloadCsv = async () => {
    setIsExporting(true);
    setError('');
    try {
      await reportsService.downloadLikesCsv();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to export CSV file.'));
    } finally {
      setIsExporting(false);
    }
  };

  const totalLikes = reportData.reduce((sum, item) => sum + item.likes, 0);
  const topDestination =
    reportData.length > 0
      ? [...reportData].sort((a, b) => b.likes - a.likes)[0]
      : null;

  return (
    <div className="page-container">
      <div className="page-hero admin-hero">
        <div>
          <h1>Vacations Likes Report</h1>
          <p>
            Real-time breakdown of user Likes per vacation destination, ready
            for Excel CSV export.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={isExporting || isLoading}
          onClick={handleDownloadCsv}
        >
          <Download size={18} aria-hidden="true" />
          <span>{isExporting ? 'Generating CSV...' : 'Export Report to CSV'}</span>
        </button>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <div className="loading-block" role="status" aria-live="polite">
          <div className="spinner" />
          <span>Loading analytics report...</span>
        </div>
      ) : (
        <>
          <div className="stats-summary-grid">
            <div className="stat-card">
              <div className="stat-icon blue" aria-hidden="true">
                <MapPin size={22} />
              </div>
              <div>
                <span className="stat-label">Total Vacations</span>
                <strong className="stat-value">{reportData.length}</strong>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon rose" aria-hidden="true">
                <Heart size={22} />
              </div>
              <div>
                <span className="stat-label">Total Likes</span>
                <strong className="stat-value">{totalLikes}</strong>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon emerald" aria-hidden="true">
                <TrendingUp size={22} />
              </div>
              <div>
                <span className="stat-label">Most Popular Destination</span>
                <strong className="stat-value">
                  {topDestination
                    ? `${topDestination.destination} (${topDestination.likes})`
                    : '—'}
                </strong>
              </div>
            </div>
          </div>

          <div className="chart-card">
            <h2 className="chart-title">Vacations Report</h2>
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height={420}>
                <BarChart
                  data={reportData}
                  margin={{ top: 20, right: 24, left: 10, bottom: 75 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="destination"
                    angle={-32}
                    textAnchor="end"
                    interval={0}
                    height={80}
                    tick={{ fill: '#334155', fontSize: 12 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#334155', fontSize: 12 }}
                    label={{
                      value: 'Likes',
                      angle: -90,
                      position: 'insideLeft',
                      style: { fill: '#475569', fontWeight: 600 },
                    }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(14, 165, 233, 0.08)' }}
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #cbd5e1',
                      boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
                    }}
                  />
                  <Bar
                    dataKey="likes"
                    name="Likes"
                    fill="#0ea5e9"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={54}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
