import * as React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Search } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import type { PaginationMeta } from '@sms/shared';
import { cn } from '@/lib/utils';

export interface Column<T> {
  key: string;
  header: string;
  sortable?: boolean;
  cell: (row: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  pagination?: PaginationMeta;
  loading?: boolean;
  search?: string;
  onSearchChange?: (value: string) => void;
  sort?: string;
  onSortChange?: (sort: string) => void;
  onPageChange?: (page: number) => void;
  rowKey: (row: T) => string | number;
  selectable?: boolean;
  selectedIds?: Array<string | number>;
  onSelectionChange?: (ids: Array<string | number>) => void;
  getRowId: (row: T) => string | number;
  emptyMessage?: string;
  toolbar?: React.ReactNode;
}

export function DataTable<T>({
  columns,
  rows,
  pagination,
  loading,
  search,
  onSearchChange,
  sort,
  onSortChange,
  onPageChange,
  rowKey,
  selectable,
  selectedIds = [],
  onSelectionChange,
  getRowId,
  emptyMessage = 'No records found.',
  toolbar,
}: DataTableProps<T>) {
  const currentSortKey = sort?.replace(/^-/, '');
  const currentSortDir = sort?.startsWith('-') ? 'desc' : 'asc';

  const allSelected = rows.length > 0 && rows.every((r) => selectedIds.includes(getRowId(r)));
  const someSelected = rows.some((r) => selectedIds.includes(getRowId(r)));

  const toggleAll = () => {
    if (!onSelectionChange) return;
    if (allSelected) {
      onSelectionChange(selectedIds.filter((id) => !rows.some((r) => getRowId(r) === id)));
    } else {
      const ids = rows.map(getRowId);
      onSelectionChange(Array.from(new Set([...selectedIds, ...ids])));
    }
  };

  const toggleRow = (id: string | number) => {
    if (!onSelectionChange) return;
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter((s) => s !== id));
    } else {
      onSelectionChange([...selectedIds, id]);
    }
  };

  const handleSort = (col: Column<T>) => {
    if (!col.sortable || !onSortChange) return;
    if (currentSortKey === col.key) {
      onSortChange(currentSortDir === 'asc' ? `-${col.key}` : col.key);
    } else {
      onSortChange(col.key);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {onSearchChange ? (
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search..."
              value={search ?? ''}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-8"
            />
          </div>
        ) : (
          <div />
        )}
        {toolbar}
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {selectable && (
                <TableHead className="w-12">
                  <Checkbox checked={allSelected || (someSelected && 'indeterminate')} onCheckedChange={toggleAll} />
                </TableHead>
              )}
              {columns.map((col) => (
                <TableHead key={col.key} className={cn(col.className, col.sortable && 'cursor-pointer select-none')} onClick={() => handleSort(col)}>
                  <span className="inline-flex items-center gap-1">
                    {col.header}
                    {col.sortable && currentSortKey === col.key && (
                      <span className="text-xs">{currentSortDir === 'asc' ? '▲' : '▼'}</span>
                    )}
                  </span>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={`skel-${i}`}>
                  {(selectable ? [null, ...columns] : columns).map((_, j) => (
                    <TableCell key={`skel-${i}-${j}`}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length + (selectable ? 1 : 0)} className="h-24 text-center text-muted-foreground">
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => {
                const id = getRowId(row);
                return (
                  <TableRow key={rowKey(row)} data-state={selectedIds.includes(id) ? 'selected' : undefined}>
                    {selectable && (
                      <TableCell>
                        <Checkbox checked={selectedIds.includes(id)} onCheckedChange={() => toggleRow(id)} />
                      </TableCell>
                    )}
                    {columns.map((col) => (
                      <TableCell key={col.key} className={col.className}>
                        {col.cell(row)}
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {pagination && (
        <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            Showing{' '}
            <strong>
              {pagination.totalItems === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1}-
              {Math.min(pagination.page * pagination.limit, pagination.totalItems)}
            </strong>{' '}
            of <strong>{pagination.totalItems}</strong>
          </p>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="icon" disabled={!pagination.hasPrevPage || pagination.page === 1} onClick={() => onPageChange?.(1)}>
                <ChevronsLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" disabled={!pagination.hasPrevPage} onClick={() => onPageChange?.(pagination.page - 1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" disabled={!pagination.hasNextPage} onClick={() => onPageChange?.(pagination.page + 1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" disabled={!pagination.hasNextPage || pagination.page === pagination.totalPages} onClick={() => onPageChange?.(pagination.totalPages)}>
                <ChevronsRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
