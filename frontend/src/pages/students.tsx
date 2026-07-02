import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDebounce } from '@/hooks/use-debounce';
import { studentApi, departmentApi } from '@/api';
import type { ListResponse } from '@/api';
import type { Student, Department } from '@/types';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/data-table';
import { StatusBadge } from '@/components/status-badge';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { StudentFormDialog } from './student-form-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MoreHorizontal, Plus, Download, Upload, Trash2, Pencil, Eye, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/lib/api-client';
import { formatDate, toQuery } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';

export function StudentsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const canManage = hasRole('ADMIN', 'TEACHER');

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState('-createdAt');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [deptFilter, setDeptFilter] = useState<string>('ALL');
  const [limit] = useState(10);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [selected, setSelected] = useState<Array<string | number>>([]);

  const debouncedSearch = useDebounce(search, 400);

  // Build filter string for backend (?filter=status:X;departmentId:Y)
  const filter = useMemo(() => {
    const parts: string[] = [];
    if (statusFilter !== 'ALL') parts.push(`status:${statusFilter}`);
    if (deptFilter !== 'ALL') parts.push(`departmentId:${deptFilter}`);
    return parts.join(';');
  }, [statusFilter, deptFilter]);

  const queryKey = useMemo(
    () => ['students', { debouncedSearch, page, sort, filter, limit }],
    [debouncedSearch, page, sort, filter, limit],
  );

  const { data, isLoading } = useQuery<ListResponse<Student>>({
    queryKey,
    queryFn: () =>
      studentApi.list(toQuery({ page, limit, search: debouncedSearch, sort, filter })),
  });

  const { data: departments } = useQuery<Department[]>({
    queryKey: ['departments-all'],
    queryFn: departmentApi.all,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['students'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
  };

  const createMutation = useMutation({
    mutationFn: (values: Record<string, unknown>) => studentApi.create(values),
    onSuccess: () => {
      toast.success('Student created');
      invalidate();
      setDialogOpen(false);
    },
    onError: (e) => toast.error(getApiErrorMessage(e, 'Failed to create student')),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: number; values: Record<string, unknown> }) =>
      studentApi.update(id, values),
    onSuccess: () => {
      toast.success('Student updated');
      invalidate();
      setDialogOpen(false);
    },
    onError: (e) => toast.error(getApiErrorMessage(e, 'Failed to update student')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => studentApi.remove(id),
    onSuccess: () => {
      toast.success('Student deleted');
      invalidate();
    },
    onError: (e) => toast.error(getApiErrorMessage(e, 'Failed to delete student')),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: number[]) => studentApi.bulkDelete(ids),
    onSuccess: (data) => {
      toast.success(`${data.count} students deleted`);
      setSelected([]);
      setBulkOpen(false);
      invalidate();
    },
    onError: (e) => toast.error(getApiErrorMessage(e, 'Bulk delete failed')),
  });

  const handleExport = () => {
    const params = toQuery({ search: debouncedSearch, status: statusFilter, departmentId: deptFilter });
    window.open(`/api/students/export${params}`, '_blank');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await studentApi.importCsv(file);
      toast.success(`Imported ${result.created} students (${result.failed} failed)`);
      invalidate();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Import failed'));
    } finally {
      e.target.value = '';
    }
  };

  const columns: Column<Student>[] = [
    {
      key: 'studentCode',
      header: 'Code',
      sortable: true,
      cell: (s) => <span className="font-medium">{s.studentCode}</span>,
    },
    {
      key: 'name',
      header: 'Name',
      cell: (s) => (
        <span
          className="cursor-pointer font-medium hover:underline"
          onClick={() => navigate(`/students/${s.id}`)}
        >
          {s.firstName} {s.lastName}
        </span>
      ),
    },
    { key: 'email', header: 'Email', cell: (s) => <span className="text-muted-foreground">{s.email}</span> },
    {
      key: 'department',
      header: 'Department',
      cell: (s) => s.departmentName ?? '—',
    },
    { key: 'gpa', header: 'GPA', sortable: true, cell: (s) => (s.gpa ? s.gpa.toFixed(2) : '—') },
    { key: 'status', header: 'Status', sortable: true, cell: (s) => <StatusBadge status={s.status} /> },
    {
      key: 'createdAt',
      header: 'Created',
      sortable: true,
      cell: (s) => <span className="text-xs text-muted-foreground">{formatDate(s.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: '',
      className: 'w-10',
      cell: (s) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => navigate(`/students/${s.id}`)}>
              <Eye className="mr-2 h-4 w-4" /> View details
            </DropdownMenuItem>
            {canManage && (
              <DropdownMenuItem
                onClick={() => {
                  setEditing(s);
                  setDialogOpen(true);
                }}
              >
                <Pencil className="mr-2 h-4 w-4" /> Edit
              </DropdownMenuItem>
            )}
            {hasRole('ADMIN') && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive" onClick={() => setDeleteId(s.id)}>
                  <Trash2 className="mr-2 h-4 w-4" /> Delete
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Students"
        description="Manage student records"
        actions={
          <>
            <Button variant="outline" onClick={handleExport}>
              <Download className="mr-2 h-4 w-4" /> Export
            </Button>
            {canManage && (
              <>
                <label>
                  <Button variant="outline" asChild>
                    <span>
                      <Upload className="mr-2 h-4 w-4" /> Import
                    </span>
                  </Button>
                  <input type="file" accept=".csv" className="hidden" onChange={handleImport} />
                </label>
                <Button
                  onClick={() => {
                    setEditing(null);
                    setDialogOpen(true);
                  }}
                >
                  <Plus className="mr-2 h-4 w-4" /> New Student
                </Button>
              </>
            )}
          </>
        }
      />

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Status</label>
            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="INACTIVE">Inactive</SelectItem>
                <SelectItem value="GRADUATED">Graduated</SelectItem>
                <SelectItem value="SUSPENDED">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Department</label>
            <Select value={deptFilter} onValueChange={(v) => { setDeptFilter(v); setPage(1); }}>
              <SelectTrigger className="w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All departments</SelectItem>
                {departments?.map((d) => (
                  <SelectItem key={d.id} value={String(d.id)}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {selected.length > 0 && hasRole('ADMIN') && (
            <Button variant="destructive" className="ml-auto" onClick={() => setBulkOpen(true)}>
              <Trash2 className="mr-2 h-4 w-4" /> Delete {selected.length} selected
            </Button>
          )}
        </div>
      </Card>

      <DataTable
        columns={columns}
        rows={data?.rows ?? []}
        pagination={data?.pagination}
        loading={isLoading}
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        sort={sort}
        onSortChange={setSort}
        onPageChange={setPage}
        rowKey={(s) => s.id}
        getRowId={(s) => s.id}
        selectable={hasRole('ADMIN')}
        selectedIds={selected}
        onSelectionChange={setSelected}
        toolbar={
          <a
            href="/api/docs"
            target="_blank"
            rel="noreferrer"
            className="hidden text-xs text-muted-foreground hover:text-foreground sm:inline"
          >
            <FileText className="mr-1 inline h-3 w-3" /> API docs
          </a>
        }
      />

      <StudentFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        student={editing}
        departments={departments ?? []}
        onSubmit={(values) =>
          editing
            ? updateMutation.mutate({ id: editing.id, values })
            : createMutation.mutate(values)
        }
      />

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title="Delete student?"
        description="This will soft-delete the student. You can restore them later."
        confirmLabel="Delete"
        onConfirm={() => { if (deleteId !== null) deleteMutation.mutate(deleteId); }}
      />

      <ConfirmDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        title={`Delete ${selected.length} students?`}
        description="Selected students will be soft-deleted."
        confirmLabel="Delete all"
        onConfirm={() => bulkDeleteMutation.mutate(selected as number[])}
      />
    </div>
  );
}
