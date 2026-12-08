import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, MapPin, Package, Sparkles } from 'lucide-react';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';
import Loading from '../components/Loading';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [hubs, setHubs] = useState([]);
  const [hubLoading, setHubLoading] = useState(true);
  const [form, setForm] = useState({ originHubId: '', destinationCity: '', weightKg: '', serviceType: 'standard' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [trackingId, setTrackingId] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('/hubs')
      .then((response) => { if (active) setHubs(response.data.filter((hub) => hub.isOperational)); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setHubLoading(false); });
    return () => { active = false; };
  }, []);

  const weight = Number(form.weightKg);
  const estimate = weight > 0
    ? Math.round((50 + 20 * weight) * (form.serviceType === 'express' ? 1.5 : 1))
    : 0;

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setTrackingId('');
    try {
      const result = await apiRequest('/parcels', {
        method: 'POST',
        token,
        body: JSON.stringify({ ...form, weightKg: Number(form.weightKg) })
      });
      setTrackingId(result.data.trackingId);
      setForm((current) => ({ ...current, destinationCity: '', weightKg: '' }));
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(requestError.message || 'Unable to book your parcel.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="app-shell">
      <div className="page-heading">
        <div><div className="eyebrow accent-eyebrow"><Sparkles size={13} /> SIMPLE, SECURE, SWIFT</div><h1>Send something<br className="mobile-break" /> <em>somewhere.</em></h1><p>Tell us where it’s going. We’ll take it from here.</p></div>
        <div className="heading-number">01<span> / BOOK A PARCEL</span></div>
      </div>
      {trackingId && <div className="success-banner"><Package size={19} /><div><b>Your parcel is on its way to being booked.</b><span>Tracking ID: <strong>{trackingId}</strong></span></div><button onClick={() => navigate('/my-parcels')}>View parcels <ArrowRight size={15} /></button></div>}
      <div className="booking-layout">
        <form className="booking-card" onSubmit={submit}>
          <div className="card-heading"><span className="step-count">01</span><div><h2>Parcel details</h2><p>Where should we collect and deliver?</p></div></div>
          <div className="form-grid">
            <label className="field-span">Origin hub
              <span className="input-with-icon"><MapPin size={16} /><select name="originHubId" value={form.originHubId} onChange={update} required disabled={hubLoading || !hubs.length}>
                <option value="">{hubLoading ? 'Loading available hubs…' : 'Choose a collection hub'}</option>
                {hubs.map((hub) => <option value={hub._id} key={hub._id}>{hub.name} · {hub.city}</option>)}
              </select></span>
            </label>
            <label className="field-span">Destination city<input name="destinationCity" value={form.destinationCity} onChange={update} placeholder="Where is it headed?" required /></label>
            <label>Weight <span className="field-unit">KG</span><input name="weightKg" type="number" min="0.1" max="30" step="0.1" value={form.weightKg} onChange={update} placeholder="e.g. 2.5" required /></label>
            <label>Service type<span className="select-wrap"><select name="serviceType" value={form.serviceType} onChange={update}><option value="standard">Standard</option><option value="express">Express</option></select></span></label>
          </div>
          {error && <div className="form-alert" role="alert">{error}</div>}
          <div className="booking-bottom"><span><span className="secure-dot" /> Your parcel details stay private</span><button className="primary-button" disabled={submitting || hubLoading || !hubs.length}>{submitting ? 'Booking…' : 'Book this parcel'}<ArrowRight size={17} /></button></div>
        </form>
        <aside className="estimate-card">
          <div className="estimate-top"><span className="estimate-icon"><Package size={20} /></span><span className="eyebrow">YOUR ESTIMATE</span></div>
          <p>Estimated charge</p>
          <div className="estimate-price">₹{estimate}<small>.00</small></div>
          <div className="estimate-rule"><span>Base charge</span><b>₹50</b><span>Weight rate</span><b>₹20 / kg</b><span>Service</span><b>{form.serviceType === 'express' ? 'Express · 1.5×' : 'Standard'}</b></div>
          <div className="estimate-note"><Sparkles size={14} /> Final price confirmed when booked</div>
          <div className="estimate-stroke" />
        </aside>
      </div>
      {hubLoading && <Loading>Finding your nearest hubs…</Loading>}
    </main>
  );
}
