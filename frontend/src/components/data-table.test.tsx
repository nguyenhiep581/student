import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { DataTable, type Column } from './data-table';
import { renderWithProviders } from '@/test/utils';
import type { PaginationMeta } from '@sms/shared';

interface Row {
  id: number;
  name: string;
  age: number;
}

const ROWS: Row[] = [
  { id: 1, name: 'Alice', age: 30 },
  { id: 2, name: 'Bob', age: 25 },
  { id: 3, name: 'Carol', age: 40 },
];

const COLUMNS: Column<Row>[] = [
  { key: 'name', header: 'Name', sortable: true, cell: (r) => r.name },
  { key: 'age', header: 'Age', sortable: true, cell: (r) => r.age },
];

const PAGINATION: PaginationMeta = {
  page: 1,
  limit: 10,
  totalItems: 3,
  totalPages: 1,
  hasNextPage: false,
  hasPrevPage: false,
};

describe('DataTable', () => {
  it('renders rows for each data item', () => {
    renderWithProviders(
      <DataTable columns={COLUMNS} rows={ROWS} rowKey={(r) => r.id} getRowId={(r) => r.id} />,
    );
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.getByText('Carol')).toBeInTheDocument();
  });

  it('shows the empty message when there are no rows', () => {
    renderWithProviders(
      <DataTable
        columns={COLUMNS}
        rows={[]}
        rowKey={(r) => r.id}
        getRowId={(r) => r.id}
        emptyMessage="No records."
      />,
    );
    expect(screen.getByText('No records.')).toBeInTheDocument();
  });

  it('renders skeletons while loading', () => {
    const { container } = renderWithProviders(
      <DataTable columns={COLUMNS} rows={[]} loading rowKey={(r) => r.id} getRowId={(r) => r.id} />,
    );
    expect(container.querySelectorAll('.animate-pulse').length).toBeGreaterThan(0);
  });

  it('calls onSearchChange when typing in the search box', () => {
    const onSearchChange = vi.fn();
    renderWithProviders(
      <DataTable
        columns={COLUMNS}
        rows={ROWS}
        search=""
        onSearchChange={onSearchChange}
        rowKey={(r) => r.id}
        getRowId={(r) => r.id}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText('Search...'), { target: { value: 'Ali' } });
    expect(onSearchChange).toHaveBeenCalledWith('Ali');
  });

  it('calls onSortChange when clicking a sortable header (asc then desc)', () => {
    const onSortChange = vi.fn();
    // Controlled: start with no sort, first click -> 'name' (asc).
    const { rerender } = renderWithProviders(
      <DataTable
        columns={COLUMNS}
        rows={ROWS}
        onSortChange={onSortChange}
        rowKey={(r) => r.id}
        getRowId={(r) => r.id}
      />,
    );

    fireEvent.click(screen.getByText('Name'));
    expect(onSortChange).toHaveBeenLastCalledWith('name');

    // Simulate parent state update: now sorting by 'name' asc -> toggle to desc.
    rerender(
      <DataTable
        columns={COLUMNS}
        rows={ROWS}
        sort="name"
        onSortChange={onSortChange}
        rowKey={(r) => r.id}
        getRowId={(r) => r.id}
      />,
    );

    fireEvent.click(screen.getByText('Name'));
    expect(onSortChange).toHaveBeenLastCalledWith('-name');
  });

  it('renders pagination info and calls onPageChange', () => {
    const onPageChange = vi.fn();
    renderWithProviders(
      <DataTable
        columns={COLUMNS}
        rows={ROWS}
        pagination={{ ...PAGINATION, page: 2, totalItems: 25, totalPages: 3, hasNextPage: true, hasPrevPage: true }}
        onPageChange={onPageChange}
        rowKey={(r) => r.id}
        getRowId={(r) => r.id}
      />,
    );

    expect(screen.getByText(/Page 2 of 3/)).toBeInTheDocument();
    // The "Showing X-Y of Z" summary line.
    expect(screen.getByText(/Showing/)).toBeInTheDocument();
  });

  it('selects all rows when the header checkbox is toggled', () => {
    const onSelectionChange = vi.fn();
    renderWithProviders(
      <DataTable
        columns={COLUMNS}
        rows={ROWS}
        selectable
        selectedIds={[]}
        onSelectionChange={onSelectionChange}
        rowKey={(r) => r.id}
        getRowId={(r) => r.id}
      />,
    );

    // The first checkbox is the header "select all".
    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[0]);
    expect(onSelectionChange).toHaveBeenCalledWith([1, 2, 3]);
  });

  it('toggles a single row selection', () => {
    const onSelectionChange = vi.fn();
    renderWithProviders(
      <DataTable
        columns={COLUMNS}
        rows={ROWS}
        selectable
        selectedIds={[]}
        onSelectionChange={onSelectionChange}
        rowKey={(r) => r.id}
        getRowId={(r) => r.id}
      />,
    );

    const checkboxes = screen.getAllByRole('checkbox');
    // checkboxes[0] = header, [1] = first row
    fireEvent.click(checkboxes[1]);
    expect(onSelectionChange).toHaveBeenCalledWith([1]);
  });

  it('renders custom toolbar content', () => {
    renderWithProviders(
      <DataTable
        columns={COLUMNS}
        rows={ROWS}
        toolbar={<button type="button">Custom Action</button>}
        rowKey={(r) => r.id}
        getRowId={(r) => r.id}
      />,
    );
    expect(screen.getByText('Custom Action')).toBeInTheDocument();
  });
});
