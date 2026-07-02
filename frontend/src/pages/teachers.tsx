import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDebounce } from '@/hooks/use-debounce';
import { teacherApi, departmentApi } from '@/api';
import type { ListResponse } from '@/api';
import type { Teacher, Department } from '@/types';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/data-table';
import { ConfirmDialog } from '@/components/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MoreHorizontal, Plus, Pencil, Trash2 } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createTeacherSchema } from '@sms/shared';
import type { z } from 'zod';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/lib/api-client';
import { toQuery } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';

type FormValues = z.infer<typeof createTeacherSchema>;

function TeacherFormDialog({
  open,
  onOpenChange,
  teacher,
  departments,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  teacher?: Teacher | null;
  departments: Department[];
  onSubmit: (v: FormValues) => void | Promise<void>;
}) {
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(createTeacherSchema) as never,
    defaultValues: {
      teacherCode: '',
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      departmentId: departments[0]?.id ?? 0,
    },
  });

  useEffect(() => {
    if (open) {
      reset(
        teacher
          ? {
              teacherCode: teacher.teacherCode,
              firstName: teacher.firstName,
              lastName: teacher.lastName,
              email: teacher.email,
              phone: teacher.phone ?? '',
              departmentId: teacher.departmentId,
            }
          : {
              teacherCode: '',
              firstName: '',
              lastName: '',
              email: '',
              phone: '',
              departmentId: departments[0]?.id ?? 0,
            },
      );
    }
  }, [open, teacher, departments, reset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{teacher ? 'Edit Teacher' : 'New Teacher'}</DialogTitle>
          <DialogDescription>{teacher ? 'Update teacher record' : 'Create a new teacher'}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit((v) => onSubmit(v))} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Teacher Code *</Label>
              <Input {...register('teacherCode')} />
              {errors.teacherCode && <p className="text-xs text-destructive">{errors.teacherCode.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Email *</Label>
              <Input type="email" {...register('email')} />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>First Name *</Label>
              <Input {...register('firstName')} />
            </div>
            <div className="space-y-2">
              <Label>Last Name *</Label>
              <Input {...register('lastName')} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input {...register('phone')} />
            </div>
            <div className="space-y-2">
              <Label>Department *</Label>
              <Select value={String(watch('departmentId'))} onValueChange={(v) => setValue('departmentId', Number(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {departments.map((d) => (
                    <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">{teacher ? 'Save' : 'Create'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function TeachersPage() {
  const queryClient = useQueryClient();
  const { hasRole } = useAuth();
  const canManage = hasRole('ADMIN');

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState('-createdAt');
  const [limit] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const debouncedSearch = useDebounce(search, 400);

  const queryKey = useMemo(() => ['teachers', debouncedSearch, page, sort, limit], [debouncedSearch, page, sort, limit]);
  const { data, isLoading } = useQuery<ListResponse<Teacher>>({
    queryKey,
    queryFn: () => teacherApi.list(toQuery({ page, limit, search: debouncedSearch, sort })),
  });
  const { data: departments } = useQuery<Department[]>({ queryKey: ['departments-all'], queryFn: departmentApi.all });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['teachers'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
  };

  const createM = useMutation({
    mutationFn: (v: Record<string, unknown>) => teacherApi.create(v),
    onSuccess: () => { toast.success('Teacher created'); invalidate(); setDialogOpen(false); },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });
  const updateM = useMutation({
    mutationFn: ({ id, v }: { id: number; v: Record<string, unknown> }) => teacherApi.update(id, v),
    onSuccess: () => { toast.success('Teacher updated'); invalidate(); setDialogOpen(false); },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });
  const deleteM = useMutation({
    mutationFn: (id: number) => teacherApi.remove(id),
    onSuccess: () => { toast.success('Teacher deleted'); invalidate(); },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const columns: Column<Teacher>[] = [
    { key: 'teacherCode', header: 'Code', sortable: true, cell: (t) => <span className="font-medium">{t.teacherCode}</span> },
    { key: 'name', header: 'Name', cell: (t) => `${t.firstName} ${t.lastName}` },
    { key: 'email', header: 'Email', cell: (t) => <span className="text-muted-foreground">{t.email}</span> },
    { key: 'department', header: 'Department', cell: (t) => t.departmentName ?? '—' },
    {
      key: 'actions', header: '', className: 'w-10',
      cell: (t) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            {canManage && (
              <DropdownMenuItem onClick={() => { setEditing(t); setDialogOpen(true); }}>
                <Pencil className="mr-2 h-4 w-4" /> Edit
              </DropdownMenuItem>
            )}
            {canManage && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive" onClick={() => setDeleteId(t.id)}>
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
        title="Teachers"
        description="Manage teaching staff"
        actions={canManage && (
          <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" /> New Teacher
          </Button>
        )}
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
        rowKey={(t) => t.id}
        getRowId={(t) => t.id}
      /></Card>

      <TeacherFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        teacher={editing}
        departments={departments ?? []}
        onSubmit={(v) => editing ? updateM.mutate({ id: editing.id, v }) : createM.mutate(v)}
      />
      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title="Delete teacher?"
        onConfirm={() => { if (deleteId !== null) deleteM.mutate(deleteId); }}
      />
    </div>
  );
}
