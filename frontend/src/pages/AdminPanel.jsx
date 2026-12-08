import { useCallback, useEffect, useState } from 'react';
import { Activity, Boxes, PackageCheck, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';
import Loading from '../components/Loading';

const STATUS_LABELS = [
  ['booked', 'Booked'],
  ['in-transit', 'In transit'],
  ['out-for-delivery', 'Out for delivery'],
  ['delivered', 'Delivered'],
  ['cancelled', 'Cancelled']
];

export default function AdminPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyHub, setBusyHub] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [summaryResponse, hubsResponse] = await Promise.all([
        apiRequest('/admin/summary', { token }),
        apiRequest('/hubs')
      ]);
      setSummary(summaryResponse.data);
      setHubs(hubsResponse.data);
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(requestError.message || 'Unable to load the admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  async function toggleHub(hub) {
    setBusyHub(hub._id);
    setNotice('');
    try {
      await apiRequest(`/hubs/${hub._id}`, { method: 'PATCH', token });
      setNotice(`${hub.name} operation status updated.`);
      await loadDashboard();
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/');
      } else {
        setError(requestError.message || 'Unable to update hub operations.');
      }
    } finally {
      setBusyHub('');
    }
  }

  const metrics = summary ? [
    { label: 'Total parcels', value: summary.totalParcels, icon: PackageCheck },
    { label: 'Registered customers', value: summary.customerCount, icon: Users },
    { label: 'Operational hubs', value: summary.operationalHubs, icon: Activity },
    { label: 'Closed hubs', value: summary.closedHubs, icon: Boxes }
  ] : [];

  return (
    <main className="app-shell agent-page admin-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow accent-eyebrow"><ShieldCheck size={13} /> SWIFTPARCEL / ADMIN</div>
          <h1>Operations, <em>in view.</em></h1>
          <p>Monitor parcel activity and manage hub availability.</p>
        </div>
        <button className="secondary-button" onClick={loadDashboard} disabled={loading}>
          <RefreshCw size={15} /> Refresh dashboard
        </button>
      </div>

      {notice && <div className="inline-notice" role="status">{notice}</div>}
      {error && <div className="form-alert" role="alert">{error}</div>}

      {loading && !summary ? <Loading>Loading admin dashboard…</Loading> : (
        <>
          <section className="admin-stat-grid" aria-label="SwiftParcel overview">
            {metrics.map(({ label, value, icon: Icon }) => (
              <article className="booking-card admin-stat-card" key={label}>
                <span className="step-count"><Icon size={17} /></span>
                <span className="eyebrow">{label}</span>
                <strong>{value ?? 0}</strong>
              </article>
            ))}
          </section>

          <div className="admin-content-grid">
            <section className="booking-card admin-card">
              <div className="card-heading">
                <span className="step-count"><PackageCheck size={16} /></span>
                <div><h2>Parcel status overview</h2><p>Current totals from the parcel collection.</p></div>
              </div>
              <div className="admin-status-list">
                {STATUS_LABELS.map(([status, label]) => (
                  <div className="admin-status-row" key={status}>
                    <span>{label}</span>
                    <strong>{summary?.statusCounts?.[status] || 0}</strong>
                  </div>
                ))}
              </div>
            </section>

            <section className="booking-card admin-card">
              <div className="card-heading">
                <span className="step-count"><Boxes size={16} /></span>
                <div><h2>Hub operations</h2><p>Toggle availability; changes invalidate the hub cache.</p></div>
              </div>
              {loading && !hubs.length ? <Loading>Loading hubs…</Loading> : (
                <div className="hub-list">
                  {hubs.map((hub) => (
                    <div className="hub-row" key={hub._id}>
                      <span className={`hub-state ${hub.isOperational ? 'is-open' : 'is-closed'}`} />
                      <div><strong>{hub.name}</strong><small>{hub.city} · {hub.pincode}</small></div>
                      <button
                        className={`toggle-button ${hub.isOperational ? 'toggle-on' : ''}`}
                        onClick={() => toggleHub(hub)}
                        disabled={busyHub === hub._id}
                      >
                        {busyHub === hub._id ? 'Saving…' : hub.isOperational ? 'Operational' : 'Closed'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </main>
  );
}
