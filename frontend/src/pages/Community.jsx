import {
  Box,
  Button,
  Chip,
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
  };

  return (
    <Stack spacing={3}>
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
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            select
            label="Category"
            size="small"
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
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                label="Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                size="small"
                required
              />
              <TextField
                select
                label="Category"
                value={form.category}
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
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  );
}
