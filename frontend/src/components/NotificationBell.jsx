import { Badge, Box, Divider, IconButton, Menu, MenuItem, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { fetchNotifications, markNotificationRead } from '../api/notifications';
import { useAuth } from '../auth/useAuth';
import { palette } from '../theme';

export default function NotificationBell() {
  const { user } = useAuth();
  const [anchorEl, setAnchorEl] = useState(null);
  const [items, setItems] = useState([]);

  useEffect(() => {
    let active = true;
    if (!user) return;
    fetchNotifications(user.id).then(({ data }) => {
      if (active) setItems(data || []);
    });
    return () => {
      active = false;
    };
  }, [user]);

  const unreadCount = items.filter((n) => !n.readAt).length;

  const handleOpen = (e) => {
    setAnchorEl(e.currentTarget);
    if (user) {
      fetchNotifications(user.id).then(({ data }) => setItems(data || []));
    }
  };

  const handleMarkRead = async (id) => {
    await markNotificationRead(id);
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n)));
  };

  return (
    <>
      <IconButton
        aria-label="Notifications"
        onClick={handleOpen}
        size="small"
        sx={{
          border: `1px solid ${palette.border}`,
          backgroundColor: palette.surface,
          color: palette.ink,
          width: 36,
          height: 36,
        }}
      >
        <Badge
          badgeContent={unreadCount}
          color="secondary"
          sx={{ '& .MuiBadge-badge': { fontSize: '0.68rem', height: 16, minWidth: 16 } }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
        </Badge>
      </IconButton>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        slotProps={{
          paper: {
            sx: { width: 340, maxHeight: 380, p: 0.5 },
          },
        }}
      >
        <Box sx={{ px: 1.5, py: 1 }}>
          <Typography variant="subtitle2">Cooperative Alerts</Typography>
          <Typography variant="caption" color="text.secondary">
            Click an unread notice to acknowledge it
          </Typography>
        </Box>
        <Divider />
        {items.length === 0 ? (
          <MenuItem disabled>
            <Typography variant="body2">No alerts yet</Typography>
          </MenuItem>
        ) : (
          items.map((n) => (
            <MenuItem
              key={n.id}
              onClick={() => handleMarkRead(n.id)}
              sx={{
                whiteSpace: 'normal',
                alignItems: 'flex-start',
                py: 1.2,
                backgroundColor: n.readAt ? 'transparent' : palette.ochreSoft,
                borderBottom: `1px solid ${palette.border}`,
              }}
            >
              <Box>
                <Typography variant="body2" sx={{ fontWeight: n.readAt ? 400 : 550, fontSize: '0.82rem' }}>
                  {n.message}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {new Date(n.createdAt).toLocaleDateString()} · {n.readAt ? 'Read' : 'Unread'}
                </Typography>
              </Box>
            </MenuItem>
          ))
        )}
      </Menu>
    </>
  );
}
