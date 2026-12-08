import { ArrowUpRight, MapPin, Package, Scale, Wallet } from 'lucide-react';

const statusColors = {
  booked: 'blue',
  'in-transit': 'orange',
  'out-for-delivery': 'purple',
  delivered: 'green',
  cancelled: 'grey'
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
  originHubId
}) {
  const displayStatus = status?.replaceAll('-', ' ') || 'booked';
  return (
    <article className="parcel-card">
      <div className="parcel-card-top">
        <div>
          <div className="eyebrow">TRACKING NUMBER</div>
          <div className="tracking-number">{trackingId}</div>
        </div>
        <span className={`status-pill status-${statusColors[status] || 'grey'}`}><span className="status-dot" />{displayStatus}</span>
      </div>
      <div className="route-block">
        <div className="route-icon"><MapPin size={19} /></div>
        <div className="route-copy">
          <span className="eyebrow">DELIVERING TO</span>
          <strong>{destinationCity}</strong>
          {originHubId?.name && <span className="route-origin">From {originHubId.name}{originHubId.city ? `, ${originHubId.city}` : ''}</span>}
        </div>
        {serviceType === 'express' && <span className="express-tag">EXPRESS <ArrowUpRight size={12} /></span>}
      </div>
      <div className="parcel-card-footer">
        <div className="parcel-metric"><Package size={15} /><span>{serviceType}</span></div>
        <div className="parcel-metric"><Scale size={15} /><span>{weightKg} kg</span></div>
        <div className="parcel-metric"><Wallet size={15} /><span>₹{charge}</span></div>
        {status === 'booked' && <button className="text-button cancel-button" onClick={() => onCancel?.(trackingId)}>Cancel booking</button>}
      </div>
    </article>
  );
}
