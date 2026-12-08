import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, PackageOpen, Plus, Search, SlidersHorizontal } from 'lucide-react';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';
import ParcelCard from '../components/ParcelCard';
import Loading from '../components/Loading';

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState('all');
  const [notice, setNotice] = useState('');

  const loadParcels = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const response = await apiRequest('/parcels/my', { token });
      setParcels(response.data);
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => { loadParcels(); }, [loadParcels]);

  const filteredParcels = useMemo(
    () => filter === 'all' ? parcels : parcels.filter((parcel) => parcel.status === filter),
    [parcels, filter]
  );

  async function cancelParcel(trackingId) {
    const parcel = parcels.find((item) => item.trackingId === trackingId);
    if (!parcel) return;
    setNotice('');
    try {
      const response = await apiRequest(`/parcels/${parcel._id}/cancel`, { method: 'PATCH', token });
      setParcels((current) => current.map((item) => item._id === parcel._id ? response.data : item));
      setNotice(`Booking ${trackingId} cancelled.`);
    } catch (requestError) {
      if (requestError.status === 401) {
        logout();
        navigate('/');
      } else setNotice(requestError.message || 'Could not cancel this parcel.');
    }
  }

  return (
    <main className="app-shell parcels-page">
      <div className="page-heading parcels-heading">
        <div><div className="eyebrow accent-eyebrow"><span className="live-dot" /> YOUR DELIVERY DESK</div><h1>In good <em>motion.</em></h1><p>Every parcel, every update — all in one place.</p></div>
        <button className="primary-button" onClick={() => navigate('/book')}><Plus size={17} /> Send a parcel</button>
      </div>
      <section className="parcel-section">
        <div className="section-toolbar">
          <div className="section-title"><h2>Your parcels</h2><span className="count-badge">{parcels.length}</span></div>
          <label className="filter-control"><SlidersHorizontal size={15} /><span className="filter-label">FILTER</span><select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter parcels by status">
            <option value="all">All statuses</option>
            <option value="booked">Booked</option>
            <option value="in-transit">In transit</option>
            <option value="out-for-delivery">Out for delivery</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select></label>
        </div>
        {notice && <div className="inline-notice" role="status">{notice}</div>}
        {loading ? <Loading /> : error ? (
          <div className="error-state"><div className="empty-icon"><Search size={22} /></div><h3>We couldn’t find your parcels.</h3><p>Unable to load your parcels. Please try again.</p><button className="secondary-button" onClick={loadParcels}>Try again <ArrowRight size={15} /></button></div>
        ) : filteredParcels.length ? (
          <div className="parcel-grid">{filteredParcels.map((parcel) => <ParcelCard key={parcel._id} {...parcel} onCancel={cancelParcel} />)}</div>
        ) : (
          <div className="empty-state"><div className="empty-icon"><PackageOpen size={23} /></div><h3>{parcels.length ? 'Nothing in this view.' : 'A little room for something.'}</h3><p>{parcels.length ? 'Try another status filter to see your parcels.' : 'Your next delivery journey starts with a booking.'}</p>{!parcels.length && <button className="secondary-button" onClick={() => navigate('/book')}>Book your first parcel <ArrowRight size={15} /></button>}</div>
        )}
      </section>
      <div className="page-footnote"><span>SWIFTPARCEL / CUSTOMER PORTAL</span><span>DELIVERY, IN MOTION.</span></div>
    </main>
  );
}
