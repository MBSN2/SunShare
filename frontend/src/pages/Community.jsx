<<<<<<< HEAD
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
=======
import {
  Box,
  Button,
  Chip,
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
<<<<<<< HEAD
=======
  Grid,
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
<<<<<<< HEAD
import { getApiErrorMessage } from '../api/client';
import { communityApi } from '../api/community';
import { useAuth } from '../auth/AuthContext';
import StatusChip from '../components/StatusChip';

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
=======
import { useCallback, useEffect, useState } from 'react';
import { createCommunityPost, fetchCommunityPosts, moderateCommunityPost } from '../api/community';
import { useAuth } from '../auth/useAuth';
import StatusChip from '../components/StatusChip';
import { palette } from '../theme';

const CATEGORY_LABELS = {
  SHARED_INSTALLATION: 'Shared Installation',
  GROUP_PURCHASING: 'Group Purchasing',
  ENERGY_SAVING: 'Energy Saving',
};

export default function Community() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [category, setCategory] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState(user?.role === 'COORDINATOR' ? 'ALL' : 'PUBLISHED');
  const [openModal, setOpenModal] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: 'SHARED_INSTALLATION',
    description: '',
  });

  const loadPosts = useCallback(() => {
    fetchCommunityPosts({ category, status: statusFilter }).then(({ data }) => setPosts(data || []));
  }, [category, statusFilter]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handleCreate = async (e) => {
    e.preventDefault();
    await createCommunityPost(form, user);
    setOpenModal(false);
    setForm({ title: '', category: 'SHARED_INSTALLATION', description: '' });
    if (user?.role !== 'COORDINATOR') {
      setStatusFilter('ALL');
    }
    loadPosts();
  };

  const handleModerate = async (postId, status) => {
    await moderateCommunityPost(postId, status);
    loadPosts();
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
  };

  return (
    <Stack spacing={3}>
<<<<<<< HEAD
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4">Community Hub</Typography>
          <Typography variant="body2" color="text.secondary">
            Share renewable energy tips, maintenance checklists, and neighborhood collaboration ideas.
          </Typography>
        </Box>
        <Button variant="contained" onClick={() => setDialogOpen(true)}>
          New Post
        </Button>
      </Box>

      {feedback.message && <Alert severity={feedback.type || 'info'}>{feedback.message}</Alert>}

      <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}>
=======
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
        <Box>
          <Typography variant="h4">Community Opportunity Board</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Coordinate shared rooftop arrays, group equipment purchases, and local load-shifting initiatives.
          </Typography>
        </Box>
        <Button variant="contained" onClick={() => setOpenModal(true)}>
          Post Initiative
        </Button>
      </Box>

      <Paper sx={{ p: 2 }}>
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            select
            label="Category"
            size="small"
<<<<<<< HEAD
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            sx={{ minWidth: 180 }}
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
              sx={{ minWidth: 180 }}
            >
              <MenuItem value="">All statuses</MenuItem>
              <MenuItem value="PENDING">Pending Moderation</MenuItem>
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
        <Paper variant="outlined" sx={{ p: 5, textAlign: 'center', borderRadius: 2.5 }}>
          <Typography color="text.secondary">No community posts match your filters yet.</Typography>
        </Paper>
      ) : (
        <Stack spacing={2}>
          {posts.map((post) => (
            <Paper key={post.id} variant="outlined" sx={{ p: 3, borderRadius: 2.5 }}>
              <Stack spacing={1.5}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2, flexWrap: 'wrap' }}>
                  <Box>
                    <Typography variant="h6">{post.title}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      By {post.authorName} ({post.authorRole}) • {new Date(post.createdAt).toLocaleString()}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={1}>
                    <Chip label={post.category} size="small" variant="outlined" />
                    <StatusChip value={post.status} />
                  </Stack>
                </Box>
                <Typography variant="body1" sx={{ whiteSpace: 'pre-line' }}>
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
              </Stack>
            </Paper>
          ))}
        </Stack>
      )}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleCreate}>
          <DialogTitle>Create Community Post</DialogTitle>
=======
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            sx={{ minWidth: 210 }}
          >
            <MenuItem value="ALL">All Categories</MenuItem>
            <MenuItem value="SHARED_INSTALLATION">Shared Installation</MenuItem>
            <MenuItem value="GROUP_PURCHASING">Group Purchasing</MenuItem>
            <MenuItem value="ENERGY_SAVING">Energy Saving</MenuItem>
          </TextField>

          <TextField
            select
            label="Moderation Status"
            size="small"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            sx={{ minWidth: 190 }}
          >
            <MenuItem value="PUBLISHED">Published</MenuItem>
            <MenuItem value="ALL">All (incl. Pending)</MenuItem>
            <MenuItem value="PENDING">Pending Moderation</MenuItem>
            <MenuItem value="REJECTED">Rejected</MenuItem>
          </TextField>
        </Stack>
      </Paper>

      <Grid container spacing={2}>
        {posts.length === 0 ? (
          <Grid size={12}>
            <Paper sx={{ p: 4, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                No community initiatives match these filters.
              </Typography>
            </Paper>
          </Grid>
        ) : (
          posts.map((post) => (
            <Grid key={post.id} size={{ xs: 12, md: 6 }}>
              <Paper sx={{ p: 2.5, height: '100%', display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                  <Chip
                    size="small"
                    label={CATEGORY_LABELS[post.category] || post.category}
                    sx={{ backgroundColor: palette.surfaceAlt, color: palette.inkMuted, fontWeight: 550 }}
                  />
                  <StatusChip value={post.status} />
                </Stack>

                <Typography variant="h6">{post.title}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ flexGrow: 1 }}>
                  {post.description}
                </Typography>

                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ pt: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    Posted by {post.authorName} · {new Date(post.createdAt).toLocaleDateString()}
                  </Typography>

                  {user?.role === 'COORDINATOR' && post.status === 'PENDING' && (
                    <Stack direction="row" spacing={1}>
                      <Button size="small" variant="contained" onClick={() => handleModerate(post.id, 'PUBLISHED')}>
                        Publish
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        onClick={() => handleModerate(post.id, 'REJECTED')}
                      >
                        Reject
                      </Button>
                    </Stack>
                  )}
                </Stack>
              </Paper>
            </Grid>
          ))
        )}
      </Grid>

      <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleCreate}>
          <DialogTitle>Share Cooperative Initiative</DialogTitle>
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                label="Title"
                value={form.title}
<<<<<<< HEAD
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                inputProps={{ maxLength: 150 }}
                required
                fullWidth
=======
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                size="small"
                required
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
              />
              <TextField
                select
                label="Category"
                value={form.category}
<<<<<<< HEAD
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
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
                required
                fullWidth
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? 'Submitting...' : 'Submit for Moderation'}
=======
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                size="small"
              >
                <MenuItem value="SHARED_INSTALLATION">Shared Installation</MenuItem>
                <MenuItem value="GROUP_PURCHASING">Group Purchasing</MenuItem>
                <MenuItem value="ENERGY_SAVING">Energy Saving</MenuItem>
              </TextField>
              <TextField
                label="Description"
                multiline
                minRows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                size="small"
                required
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setOpenModal(false)} color="inherit">
              Cancel
            </Button>
            <Button type="submit" variant="contained">
              Submit Post
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  );
}
