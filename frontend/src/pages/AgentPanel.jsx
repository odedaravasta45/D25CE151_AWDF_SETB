import { useEffect, useState } from 'react';
import { Activity, ArrowRight, RefreshCw, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';
import Loading from '../components/Loading';

const nextStatuses = ['in-transit', 'out-for-delivery', 'delivered'];

export default function AgentPanel() {
  const { token, logout } = useAuth();
  const [hubs, setHubs] = useState([]);
  const [hubLoading, setHubLoading] = useState(true);
  const [parcelId, setParcelId] = useState('');
  const [status, setStatus] = useState('in-transit');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function loadHubs() {
    setHubLoading(true);
    try {
      const response = await apiRequest('/hubs');
      setHubs(response.data);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setHubLoading(false);
    }
  }

  useEffect(() => { loadHubs(); }, []);

  async function updateStatus(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const response = await apiRequest(`/parcels/${parcelId.trim()}/status`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status })
      });
      setMessage(`Parcel ${response.data.trackingId} advanced to ${response.data.status}.`);
      setParcelId('');
    } catch (error) {
      if (error.status === 401) logout();
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleHub(hub) {
    setMessage('');
    try {
      await apiRequest(`/hubs/${hub._id}`, { method: 'PATCH', token });
      await loadHubs();
      setMessage(`${hub.name} operation status updated.`);
    } catch (error) {
      if (error.status === 401) logout();
      setMessage(error.message);
    }
  }

  return (
    <main className="app-shell agent-page">
      <div className="page-heading">
        <div><div className="eyebrow accent-eyebrow"><Activity size={13} /> OPERATIONS / AGENT VIEW</div><h1>Keep things <em>moving.</em></h1><p>Update a parcel’s next step and manage hub availability.</p></div>
        <span className="agent-access"><ShieldCheck size={16} /> AGENT ACCESS</span>
      </div>
      {message && <div className="inline-notice" role="status">{message}</div>}
      <div className="agent-grid">
        <section className="booking-card agent-card">
          <div className="card-heading"><span className="step-count"><Activity size={16} /></span><div><h2>Parcel status updates</h2><p>Move a delivery forward by one status at a time.</p></div></div>
          <form onSubmit={updateStatus} className="agent-form">
            <label>Parcel tracking ID<input value={parcelId} onChange={(event) => setParcelId(event.target.value)} placeholder="Enter the tracking ID (starts with SP)" required /></label>
            <label>Next status<select value={status} onChange={(event) => setStatus(event.target.value)}>{nextStatuses.map((item) => <option key={item} value={item}>{item.replaceAll('-', ' ')}</option>)}</select></label>
            <button className="primary-button" disabled={busy}>{busy ? 'Saving…' : 'Apply status update'}<ArrowRight size={16} /></button>
          </form>
          <p className="agent-hint">The API rejects backward or skipped status changes.</p>
        </section>
        <section className="booking-card hub-admin-card">
          <div className="card-heading"><span className="step-count"><RefreshCw size={16} /></span><div><h2>Hub operations</h2><p>Toggle a hub’s availability.</p></div><button className="icon-button hub-refresh" onClick={loadHubs} aria-label="Refresh hubs"><RefreshCw size={15} /></button></div>
          {hubLoading ? <Loading>Loading agent tools…</Loading> : <div className="hub-list">{hubs.map((hub) => <div className="hub-row" key={hub._id}><span className={`hub-state ${hub.isOperational ? 'is-open' : 'is-closed'}`} /><div><strong>{hub.name}</strong><small>{hub.city} · {hub.pincode}</small></div><button className={`toggle-button ${hub.isOperational ? 'toggle-on' : ''}`} onClick={() => toggleHub(hub)}>{hub.isOperational ? 'Operational' : 'Closed'}</button></div>)}</div>}
        </section>
      </div>
    </main>
  );
}
