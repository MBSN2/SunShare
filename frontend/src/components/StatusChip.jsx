import { Chip } from '@mui/material';
import { palette } from '../theme';

const STATUS_MAP = {
  APPROVED: { label: 'Approved', bg: palette.mossSoft, color: palette.mossDark, border: '#C7D6C8' },
  PUBLISHED: { label: 'Published', bg: palette.mossSoft, color: palette.mossDark, border: '#C7D6C8' },
  PENDING: { label: 'Pending Review', bg: palette.ochreSoft, color: '#7D552E', border: '#E4D2BA' },
  REJECTED: { label: 'Rejected', bg: palette.claySoft, color: '#843F38', border: '#E0C3BF' },
  SUPERSEDED: { label: 'Superseded', bg: palette.surfaceAlt, color: palette.inkMuted, border: palette.border },
  SOLAR: { label: 'Solar Array', bg: palette.ochreSoft, color: '#7D552E', border: '#E4D2BA' },
  CONSUMPTION_METER: { label: 'Consumption Meter', bg: palette.slateSoft, color: '#425963', border: '#C8D6DC' },
  EXCEEDS_CAPACITY: { label: 'Capacity Alert', bg: palette.claySoft, color: '#843F38', border: '#E0C3BF' },
  JUMP: { label: 'Unusual Jump', bg: palette.ochreSoft, color: '#7D552E', border: '#E4D2BA' },
  MISSING_PERIOD: { label: 'Missing Prior Period', bg: palette.slateSoft, color: '#425963', border: '#C8D6DC' },
  NONE: { label: 'Clean', bg: palette.mossSoft, color: palette.mossDark, border: '#C7D6C8' },
};

export default function StatusChip({ value, size = 'small' }) {
  const cfg = STATUS_MAP[value] || {
    label: value || 'Unknown',
    bg: palette.surfaceAlt,
    color: palette.inkMuted,
    border: palette.border,
  };

  return (
    <Chip
      size={size}
      label={cfg.label}
      sx={{
        backgroundColor: cfg.bg,
        color: cfg.color,
        border: `1px solid ${cfg.border}`,
        fontWeight: 550,
        fontSize: '0.74rem',
        height: size === 'small' ? 24 : 28,
      }}
    />
  );
}
