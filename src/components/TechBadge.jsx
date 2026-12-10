import { techIcons } from '../data/techIcons';

export default function TechBadge({ name }) {
  const t = techIcons[name];
  if (!t) return null;
  const { Icon, label, color } = t;
  return (
    <span className="badge">
      <Icon style={{ color }} aria-hidden="true" />
      {label}
    </span>
  );
}
