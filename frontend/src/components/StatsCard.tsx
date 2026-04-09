import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatsCardProps {
  Icon: LucideIcon;
  label: string;
  value: string | number;
  sub?: string;
  iconBg?: string;
  iconColor?: string;
}

const StatsCard: React.FC<StatsCardProps> = ({
  Icon,
  label,
  value,
  sub,
  iconBg = '#EBF0FF',
  iconColor = '#3370FF',
}) => (
  <div className="stats-card">
    <div className="stats-card__icon" style={{ background: iconBg }}>
      <Icon size={20} color={iconColor} strokeWidth={2} />
    </div>
    <div>
      <div className="stats-card__label">{label}</div>
      <div className="stats-card__value">{value}</div>
      {sub && <div className="stats-card__sub">{sub}</div>}
    </div>
  </div>
);

export default StatsCard;
