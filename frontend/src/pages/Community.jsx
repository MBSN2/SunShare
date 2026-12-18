import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { getApiErrorMessage } from '../api/client';
import { communityApi } from '../api/community';
import { useAuth } from '../auth/AuthContext';
import StatusChip from '../components/StatusChip';
import { palette } from '../theme';

const CATEGORIES = ['Maintenance', 'Solar Tips', 'Grid Sharing', 'Storage & EV', 'Announcement'];

export default function Community() {
  const { hasRole } = useAuth();
  const isCoordinator = hasRole('COORDINATOR');

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'Solar Tips', description: '' });
  const [saving, setSaving] = useState(false);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (categoryFilter) params.category = categoryFilter;
      if (statusFilter) params.status = statusFilter;
      const data = await communityApi.list(params);
      setPosts(data);
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Failed to load community posts') });
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, statusFilter]);

  useEffect(() => {
    let active = true;
    const params = {};
    if (categoryFilter) params.category = categoryFilter;
    if (statusFilter) params.status = statusFilter;
    communityApi
      .list(params)
      .then((data) => {
        if (active) setPosts(data);
      })
      .catch((err) => {
        if (active) {
          setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Failed to load community posts') });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [categoryFilter, statusFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', message: '' });
    try {
      await communityApi.create(form);
      setDialogOpen(false);
      setForm({ title: '', category: 'Solar Tips', description: '' });
      setFeedback({
        type: 'success',
        message: 'Post submitted! It will become publicly visible once approved by a coordinator.',
      });
      await loadPosts();
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Failed to submit post') });
    } finally {
      setSaving(false);
    }
  };

  const handleModerate = async (postId, status) => {
    setFeedback({ type: '', message: '' });
    try {
      await communityApi.moderate(postId, { status });
      setFeedback({
        type: 'success',
        message: `Post #${postId} marked as ${status}.`,
      });
      await loadPosts();
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Moderation failed') });
    }
  };

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4">Community Opportunity Board</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Share renewable energy tips, maintenance checklists, and neighborhood collaboration ideas.
          </Typography>
        </Box>
        <Button variant="contained" onClick={() => setDialogOpen(true)}>
          New Post
        </Button>
      </Box>

      {feedback.message && <Alert severity={feedback.type || 'info'}>{feedback.message}</Alert>}

      <Paper sx={{ p: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            select
            label="Category"
            size="small"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            sx={{ minWidth: 190 }}
          >
            <MenuItem value="">All categories</MenuItem>
            {CATEGORIES.map((c) => (
              <MenuItem key={c} value={c}>
                {c}
              </MenuItem>
            ))}
          </TextField>
          {isCoordinator && (
            <TextField
              select
              label="Moderation Status"
              size="small"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              sx={{ minWidth: 190 }}
            >
              <MenuItem value="">All statuses</MenuItem>
              <MenuItem value="PENDING">Pending</MenuItem>
              <MenuItem value="PUBLISHED">Published</MenuItem>
              <MenuItem value="REJECTED">Rejected</MenuItem>
            </TextField>
          )}
        </Stack>
      </Paper>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : posts.length === 0 ? (
        <Paper sx={{ p: 5, textAlign: 'center' }}>
          <Typography color="text.secondary">No community posts match your filters yet.</Typography>
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {posts.map((post) => (
            <Grid key={post.id} size={{ xs: 12, md: 6 }}>
              <Paper sx={{ p: 2.5, height: '100%', display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2, flexWrap: 'wrap' }}>
                  <Box>
                    <Typography variant="h6">{post.title}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      By {post.authorName} ({post.authorRole}) · {new Date(post.createdAt).toLocaleString()}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={1}>
                    <Chip
                      label={post.category}
                      size="small"
                      sx={{ backgroundColor: palette.surfaceAlt, color: palette.inkMuted, fontWeight: 550 }}
                    />
                    <StatusChip value={post.status} />
                  </Stack>
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-line', flexGrow: 1 }}>
                  {post.description}
                </Typography>
                {isCoordinator && post.status === 'PENDING' && (
                  <Stack direction="row" spacing={1} justifyContent="flex-end">
                    <Button
                      size="small"
                      color="error"
                      variant="outlined"
                      onClick={() => handleModerate(post.id, 'REJECTED')}
                    >
                      Reject
                    </Button>
                    <Button
                      size="small"
                      color="success"
                      variant="contained"
                      onClick={() => handleModerate(post.id, 'PUBLISHED')}
                    >
                      Publish
                    </Button>
                  </Stack>
                )}
              </Paper>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleCreate}>
          <DialogTitle>Create Community Post</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                label="Title"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                inputProps={{ maxLength: 150 }}
                size="small"
                required
                fullWidth
              />
              <TextField
                select
                label="Category"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                size="small"
                fullWidth
              >
                {CATEGORIES.map((c) => (
                  <MenuItem key={c} value={c}>
                    {c}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="Description"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                multiline
                minRows={4}
                inputProps={{ maxLength: 2000 }}
                size="small"
                required
                fullWidth
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setDialogOpen(false)} color="inherit">
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? 'Submitting...' : 'Submit for Moderation'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  );
}
