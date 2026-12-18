import { Chip } from '@mui/material';
import { palette } from '../theme';

const STATUS_MAP = {
  APPROVED: { label: 'Approved', bg: palette.mossSoft, color: palette.mossDark, border: '#C7D6C8' },
  PUBLISHED: { label: 'Published', bg: palette.mossSoft, color: palette.mossDark, border: '#C7D6C8' },
  PENDING: { label: 'Pending Review', bg: palette.ochreSoft, color: '#7D552E', border: '#E4D2BA' },
  REJECTED: { label: 'Rejected', bg: palette.claySoft, color: '#843F38', border: '#E0C3BF' },
  SUPERSEDED: { label: 'Superseded', bg: palette.surfaceAlt, color: palette.inkMuted, border: palette.border },
  SOLAR: { label: 'Solar PV', bg: palette.ochreSoft, color: '#7D552E', border: '#E4D2BA' },
  CONSUMPTION_METER: { label: 'Consumption Meter', bg: palette.slateSoft, color: '#425963', border: '#C8D6DC' },
  EXCEEDS_CAPACITY: { label: 'Exceeds Capacity', bg: palette.claySoft, color: '#843F38', border: '#E0C3BF' },
  JUMP: { label: 'Value Jump', bg: palette.ochreSoft, color: '#7D552E', border: '#E4D2BA' },
  MISSING_PERIOD: { label: 'Missing Period', bg: palette.slateSoft, color: '#425963', border: '#C8D6DC' },
  PROSUMER: { label: 'Prosumer', bg: palette.mossSoft, color: palette.mossDark, border: '#C7D6C8' },
  MEMBER: { label: 'Member', bg: palette.slateSoft, color: '#425963', border: '#C8D6DC' },
  COORDINATOR: { label: 'Coordinator', bg: palette.ochreSoft, color: '#7D552E', border: '#E4D2BA' },
  MANUAL: { label: 'Manual', bg: palette.surfaceAlt, color: palette.inkMuted, border: palette.border },
  CSV: { label: 'CSV', bg: palette.slateSoft, color: '#425963', border: '#C8D6DC' },
};

export default function StatusChip({ value, size = 'small', variant = 'filled' }) {
  if (!value) {
    return null;
  }
  const cfg = STATUS_MAP[value] || {
    label: String(value),
    bg: palette.surfaceAlt,
    color: palette.inkMuted,
    border: palette.border,
  };

  return (
    <Chip
      size={size}
      variant={variant}
      label={cfg.label}
      sx={{
        backgroundColor: variant === 'outlined' ? 'transparent' : cfg.bg,
        color: cfg.color,
        border: `1px solid ${cfg.border}`,
        fontWeight: 550,
        fontSize: '0.74rem',
        height: size === 'small' ? 24 : 28,
      }}
    />
  );
}
