<<<<<<< HEAD
import { useCallback, useEffect, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Divider,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Popover,
  Tooltip,
  Typography,
} from '@mui/material';
import { notificationsApi } from '../api/notifications';

function BellIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

export default function NotificationBell() {
  const [anchorEl, setAnchorEl] = useState(null);
  const [data, setData] = useState({ unreadCount: 0, items: [] });

  const loadNotifications = useCallback(async () => {
    try {
      const res = await notificationsApi.list();
      setData(res);
    } catch {
      // ignore transient polling failure
    }
  }, []);

  useEffect(() => {
    let active = true;
    notificationsApi
      .list()
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {});
    const timer = setInterval(() => {
      notificationsApi
        .list()
        .then((res) => {
          if (active) setData(res);
        })
        .catch(() => {});
    }, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const handleOpen = (event) => {
    setAnchorEl(event.currentTarget);
    loadNotifications();
  };

  const handleClose = () => setAnchorEl(null);

  const handleMarkRead = async (item) => {
    if (item.read) {
      return;
    }
    try {
      await notificationsApi.markRead(item.id);
      await loadNotifications();
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      await loadNotifications();
    } catch {
      // ignore
    }
  };

  const open = Boolean(anchorEl);

  return (
    <>
      <Tooltip title="Notifications">
        <IconButton color="inherit" onClick={handleOpen} aria-label="Notifications">
          <Badge badgeContent={data.unreadCount} color="warning">
            <BellIcon />
          </Badge>
        </IconButton>
      </Tooltip>
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { width: 360, maxHeight: 420, borderRadius: 2.5 } } }}
      >
        <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="subtitle1" fontWeight={700}>
            Notifications
          </Typography>
          {data.unreadCount > 0 && (
            <Button size="small" onClick={handleMarkAllRead}>
              Mark all read
            </Button>
          )}
        </Box>
        <Divider />
        {data.items.length === 0 ? (
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              No notifications yet.
            </Typography>
          </Box>
        ) : (
          <List dense disablePadding sx={{ maxHeight: 340, overflowY: 'auto' }}>
            {data.items.map((item) => (
              <ListItemButton
                key={item.id}
                onClick={() => handleMarkRead(item)}
                sx={{
                  bgcolor: item.read ? 'transparent' : 'action.selected',
                  borderBottom: 1,
                  borderColor: 'divider',
                  alignItems: 'flex-start',
                }}
              >
                <ListItemText
                  primary={item.message}
                  secondary={new Date(item.createdAt).toLocaleString()}
                  primaryTypographyProps={{
                    variant: 'body2',
                    fontWeight: item.read ? 400 : 600,
                  }}
                  secondaryTypographyProps={{ variant: 'caption' }}
                />
              </ListItemButton>
            ))}
          </List>
        )}
      </Popover>
=======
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
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
    </>
  );
}
