export default function Loading({ children = 'Loading your deliveries…' }) {
  return <div className="loading-state"><span className="spinner" />{children}</div>;
}
