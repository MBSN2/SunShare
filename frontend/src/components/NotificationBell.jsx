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
import { palette } from '../theme';

function BellIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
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
        <IconButton
          onClick={handleOpen}
          aria-label="Notifications"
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
            badgeContent={data.unreadCount}
            color="secondary"
            sx={{ '& .MuiBadge-badge': { fontSize: '0.68rem', height: 16, minWidth: 16 } }}
          >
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
        slotProps={{ paper: { sx: { width: 360, maxHeight: 420 } } }}
      >
        <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="subtitle2">Notifications</Typography>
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
                  backgroundColor: item.read ? 'transparent' : palette.ochreSoft,
                  borderBottom: `1px solid ${palette.border}`,
                  alignItems: 'flex-start',
                }}
              >
                <ListItemText
                  primary={item.message}
                  secondary={new Date(item.createdAt).toLocaleString()}
                  primaryTypographyProps={{
                    variant: 'body2',
                    fontWeight: item.read ? 400 : 550,
                  }}
                  secondaryTypographyProps={{ variant: 'caption' }}
                />
              </ListItemButton>
            ))}
          </List>
        )}
      </Popover>
    </>
  );
}
