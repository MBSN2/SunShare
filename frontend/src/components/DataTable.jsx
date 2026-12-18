import {
  Box,
<<<<<<< HEAD
  CircularProgress,
  Paper,
=======
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
} from '@mui/material';
<<<<<<< HEAD

export default function DataTable({
  columns,
  rows = [],
  loading = false,
  emptyMessage = 'No records found.',
  rowKey = (row) => row.id,
  onRowClick,
  pagination,
}) {
  return (
    <Paper variant="outlined" sx={{ borderRadius: 2.5, overflow: 'hidden' }}>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: 'action.hover' }}>
              {columns.map((col) => (
                <TableCell
                  key={col.key}
                  align={col.align || 'left'}
                  sx={{ fontWeight: 700, whiteSpace: 'nowrap', py: 1.5 }}
                >
=======
import { useState } from 'react';

export default function DataTable({
  columns,
  rows,
  rowKey = (r) => r.id,
  emptyMessage = 'No records match the current filters.',
  onRowClick,
  initialRowsPerPage = 8,
}) {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(initialRowsPerPage);

  const safePage = page * rowsPerPage >= rows.length ? 0 : page;
  const visibleRows = rows.slice(safePage * rowsPerPage, safePage * rowsPerPage + rowsPerPage);

  return (
    <Box>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              {columns.map((col) => (
                <TableCell key={col.key} align={col.align || 'left'} sx={{ whiteSpace: 'nowrap' }}>
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
                  {col.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
<<<<<<< HEAD
            {loading ? (
              <TableRow>
                <TableCell colSpan={columns.length} align="center" sx={{ py: 5 }}>
                  <CircularProgress size={28} />
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} align="center" sx={{ py: 5 }}>
=======
            {visibleRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} align="center" sx={{ py: 4 }}>
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
                  <Typography variant="body2" color="text.secondary">
                    {emptyMessage}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
<<<<<<< HEAD
              rows.map((row) => (
=======
              visibleRows.map((row) => (
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
                <TableRow
                  key={rowKey(row)}
                  hover={Boolean(onRowClick)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
<<<<<<< HEAD
                  sx={{
                    cursor: onRowClick ? 'pointer' : 'default',
                    '&:last-child td': { borderBottom: 0 },
                  }}
                >
                  {columns.map((col) => (
                    <TableCell key={col.key} align={col.align || 'left'} sx={{ py: 1.35 }}>
=======
                  sx={onRowClick ? { cursor: 'pointer' } : undefined}
                >
                  {columns.map((col) => (
                    <TableCell key={col.key} align={col.align || 'left'}>
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
                      {col.render ? col.render(row) : row[col.key]}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
<<<<<<< HEAD
      {pagination && (
        <Box sx={{ borderTop: 1, borderColor: 'divider' }}>
          <TablePagination
            component="div"
            count={pagination.totalElements || 0}
            page={pagination.page || 0}
            rowsPerPage={pagination.size || 10}
            onPageChange={(_, nextPage) => pagination.onPageChange(nextPage)}
            rowsPerPageOptions={[10, 20, 50]}
            onRowsPerPageChange={
              pagination.onSizeChange ? (e) => pagination.onSizeChange(Number(e.target.value)) : undefined
            }
          />
        </Box>
      )}
    </Paper>
=======
      {rows.length > 0 && (
        <TablePagination
          component="div"
          count={rows.length}
          page={safePage}
          onPageChange={(_, nextPage) => setPage(nextPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 8, 15, 25]}
        />
      )}
    </Box>
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
  );
}
