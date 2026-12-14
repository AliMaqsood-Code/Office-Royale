export default function CostBadge({ cost, small = false, className = "" }) {
  if (cost == null) return null;
  return (
    <span className={`cost-badge ${small ? "cost-badge-sm" : ""} ${className}`}>
      <b>{cost}</b>
      {!small && <i>Cost</i>}
    </span>
  );
}