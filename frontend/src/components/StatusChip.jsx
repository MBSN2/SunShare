import { Chip } from '@mui/material';

const STATUS_MAP = {
  PENDING: { label: 'Pending', color: 'warning' },
  APPROVED: { label: 'Approved', color: 'success' },
  PUBLISHED: { label: 'Published', color: 'success' },
  REJECTED: { label: 'Rejected', color: 'error' },
  SUPERSEDED: { label: 'Superseded', color: 'default' },
  EXCEEDS_CAPACITY: { label: 'Exceeds Capacity', color: 'error' },
  JUMP: { label: 'Value Jump', color: 'warning' },
  MISSING_PERIOD: { label: 'Missing Period', color: 'info' },
  SOLAR: { label: 'Solar PV', color: 'success' },
  CONSUMPTION_METER: { label: 'Consumption Meter', color: 'info' },
  PROSUMER: { label: 'Prosumer', color: 'success' },
  MEMBER: { label: 'Member', color: 'primary' },
  COORDINATOR: { label: 'Coordinator', color: 'secondary' },
  MANUAL: { label: 'Manual', color: 'default' },
  CSV: { label: 'CSV', color: 'info' },
};

export default function StatusChip({ value, size = 'small', variant = 'filled' }) {
  if (!value) {
    return null;
  }
  const meta = STATUS_MAP[value] || { label: String(value), color: 'default' };
  return <Chip label={meta.label} color={meta.color} size={size} variant={variant} />;
}
