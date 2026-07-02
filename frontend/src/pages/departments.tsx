import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createDepartmentSchema } from '@sms/shared';
import type { z } from 'zod';
import { departmentApi } from '@/api';
import type { ListResponse } from '@/api';
import type { Department } from '@/types';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/data-table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDialog } from '@/components/confirm-dialog';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Plus, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/lib/api-client';
import { toQuery } from '@/lib/utils';

type FormValues = z.infer<typeof createDepartmentSchema>;

export function DepartmentsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState('-createdAt');
  const [limit] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const queryKey = useMemo(() => ['departments', search, page, sort, limit], [search, page, sort, limit]);
  const { data, isLoading } = useQuery<ListResponse<Department>>({
    queryKey,
    queryFn: () => departmentApi.list(toQuery({ page, limit, search, sort })),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['departments'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
  };
  const createM = useMutation({
    mutationFn: (v: Record<string, unknown>) => departmentApi.create(v),
    onSuccess: () => { toast.success('Department created'); invalidate(); setDialogOpen(false); },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });
  const updateM = useMutation({
    mutationFn: ({ id, v }: { id: number; v: Record<string, unknown> }) => departmentApi.update(id, v),
    onSuccess: () => { toast.success('Department updated'); invalidate(); setDialogOpen(false); },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });
  const deleteM = useMutation({
    mutationFn: (id: number) => departmentApi.remove(id),
    onSuccess: () => { toast.success('Department deleted'); invalidate(); },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const columns: Column<Department>[] = [
    { key: 'name', header: 'Name', sortable: true, cell: (d) => <span className="font-medium">{d.name}</span> },
    { key: 'description', header: 'Description', cell: (d) => <span className="text-muted-foreground">{d.description || '—'}</span> },
    {
      key: 'actions', header: '', className: 'w-10',
      cell: (d) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => { setEditing(d); setDialogOpen(true); }}>
              <Pencil className="mr-2 h-4 w-4" /> Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive" onClick={() => setDeleteId(d.id)}>
              <Trash2 className="mr-2 h-4 w-4" /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Departments"
        description="Manage academic departments"
        actions={
          <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" /> New Department
          </Button>
        }
      />
      <Card><DataTable
        columns={columns}
        rows={data?.rows ?? []}
        pagination={data?.pagination}
        loading={isLoading}
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        sort={sort}
        onSortChange={setSort}
        onPageChange={setPage}
        rowKey={(d) => d.id}
        getRowId={(d) => d.id}
      /></Card>

      <DepartmentFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        department={editing}
        onSubmit={(v) => editing ? updateM.mutate({ id: editing.id, v }) : createM.mutate(v)}
      />
      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title="Delete department?"
        onConfirm={() => { if (deleteId !== null) deleteM.mutate(deleteId); }}
      />
    </div>
  );
}

function DepartmentFormDialog({
  open, onOpenChange, department, onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  department?: Department | null;
  onSubmit: (v: FormValues) => void | Promise<void>;
}) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(createDepartmentSchema) as never,
    defaultValues: { name: '', description: '' },
  });

  useEffect(() => {
    if (open) reset(department ? { name: department.name, description: department.description } : { name: '', description: '' });
  }, [open, department, reset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{department ? 'Edit Department' : 'New Department'}</DialogTitle>
          <DialogDescription>{department ? 'Update department' : 'Create a new department'}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit((v) => onSubmit(v))} className="space-y-4">
          <div className="space-y-2">
            <Label>Name *</Label>
            <Input {...register('name')} />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea rows={3} {...register('description')} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">{department ? 'Save' : 'Create'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
