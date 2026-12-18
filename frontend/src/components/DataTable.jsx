import {
  Box,
  CircularProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { palette } from '../theme';

export default function DataTable({
  columns,
  rows = [],
  loading = false,
  emptyMessage = 'No records match the current filters.',
  rowKey = (row) => row.id,
  onRowClick,
  pagination,
  initialRowsPerPage = 10,
}) {
  const [localPage, setLocalPage] = useState(0);
  const [localRowsPerPage, setLocalRowsPerPage] = useState(initialRowsPerPage);

  const isServerPaginated = Boolean(pagination);
  const safeLocalPage = localPage * localRowsPerPage >= rows.length ? 0 : localPage;
  const visibleRows = isServerPaginated
    ? rows
    : rows.slice(safeLocalPage * localRowsPerPage, safeLocalPage * localRowsPerPage + localRowsPerPage);

  return (
    <Paper sx={{ overflow: 'hidden' }}>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              {columns.map((col) => (
                <TableCell key={col.key} align={col.align || 'left'} sx={{ whiteSpace: 'nowrap', py: 1.4 }}>
                  {col.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={columns.length} align="center" sx={{ py: 5 }}>
                  <CircularProgress size={26} />
                </TableCell>
              </TableRow>
            ) : visibleRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} align="center" sx={{ py: 5 }}>
                  <Typography variant="body2" color="text.secondary">
                    {emptyMessage}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              visibleRows.map((row) => (
                <TableRow
                  key={rowKey(row)}
                  hover={Boolean(onRowClick)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  sx={{
                    cursor: onRowClick ? 'pointer' : 'default',
                    '&:last-child td': { borderBottom: 0 },
                  }}
                >
                  {columns.map((col) => (
                    <TableCell key={col.key} align={col.align || 'left'} sx={{ py: 1.3 }}>
                      {col.render ? col.render(row) : row[col.key]}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {isServerPaginated ? (
        <Box sx={{ borderTop: `1px solid ${palette.border}` }}>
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
      ) : (
        rows.length > localRowsPerPage && (
          <Box sx={{ borderTop: `1px solid ${palette.border}` }}>
            <TablePagination
              component="div"
              count={rows.length}
              page={safeLocalPage}
              onPageChange={(_, nextPage) => setLocalPage(nextPage)}
              rowsPerPage={localRowsPerPage}
              onRowsPerPageChange={(e) => {
                setLocalRowsPerPage(parseInt(e.target.value, 10));
                setLocalPage(0);
              }}
              rowsPerPageOptions={[5, 10, 25]}
            />
          </Box>
        )
      )}
    </Paper>
  );
}
