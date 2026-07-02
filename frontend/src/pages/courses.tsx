import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createCourseSchema } from '@sms/shared';
import type { z } from 'zod';
import { useDebounce } from '@/hooks/use-debounce';
import { courseApi, departmentApi, teacherApi } from '@/api';
import type { ListResponse } from '@/api';
import type { Course, Department, Teacher } from '@/types';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/data-table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ConfirmDialog } from '@/components/confirm-dialog';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Plus, Pencil, Trash2, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/lib/api-client';
import { toQuery } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';

type FormValues = z.infer<typeof createCourseSchema>;

export function CoursesPage() {
  const queryClient = useQueryClient();
  const { hasRole } = useAuth();
  const canManage = hasRole('ADMIN');

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState('-createdAt');
  const [limit] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [assignOpen, setAssignOpen] = useState<Course | null>(null);
  const debouncedSearch = useDebounce(search, 400);

  const queryKey = useMemo(() => ['courses', debouncedSearch, page, sort, limit], [debouncedSearch, page, sort, limit]);
  const { data, isLoading } = useQuery<ListResponse<Course>>({
    queryKey,
    queryFn: () => courseApi.list(toQuery({ page, limit, search: debouncedSearch, sort })),
  });
  const { data: departments } = useQuery<Department[]>({ queryKey: ['departments-all'], queryFn: departmentApi.all });
  const { data: teachers } = useQuery<Teacher[]>({ queryKey: ['teachers-all'], queryFn: teacherApi.all });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['courses'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
  };

  const createM = useMutation({
    mutationFn: (v: Record<string, unknown>) => courseApi.create(v),
    onSuccess: () => { toast.success('Course created'); invalidate(); setDialogOpen(false); },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });
  const updateM = useMutation({
    mutationFn: ({ id, v }: { id: number; v: Record<string, unknown> }) => courseApi.update(id, v),
    onSuccess: () => { toast.success('Course updated'); invalidate(); setDialogOpen(false); },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });
  const deleteM = useMutation({
    mutationFn: (id: number) => courseApi.remove(id),
    onSuccess: () => { toast.success('Course deleted'); invalidate(); },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });
  const assignM = useMutation({
    mutationFn: ({ id, teacherId }: { id: number; teacherId: number | null }) => courseApi.assignTeacher(id, teacherId),
    onSuccess: () => { toast.success('Teacher assigned'); invalidate(); setAssignOpen(null); },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const columns: Column<Course>[] = [
    { key: 'courseCode', header: 'Code', sortable: true, cell: (c) => <span className="font-medium">{c.courseCode}</span> },
    { key: 'name', header: 'Name', sortable: true, cell: (c) => c.name },
    { key: 'credit', header: 'Credits', sortable: true, cell: (c) => c.credit },
    { key: 'department', header: 'Department', cell: (c) => c.departmentName ?? '—' },
    { key: 'teacher', header: 'Teacher', cell: (c) => c.teacherName ?? <span className="text-muted-foreground">Unassigned</span> },
    {
      key: 'actions', header: '', className: 'w-10',
      cell: (c) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            {canManage && (
              <>
                <DropdownMenuItem onClick={() => { setEditing(c); setDialogOpen(true); }}>
                  <Pencil className="mr-2 h-4 w-4" /> Edit
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setAssignOpen(c)}>
                  <UserCheck className="mr-2 h-4 w-4" /> Assign teacher
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive" onClick={() => setDeleteId(c.id)}>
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
        title="Courses"
        description="Manage course catalog"
        actions={canManage && (
          <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" /> New Course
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
        rowKey={(c) => c.id}
        getRowId={(c) => c.id}
      /></Card>

      <CourseFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        course={editing}
        departments={departments ?? []}
        teachers={teachers ?? []}
        onSubmit={(v) => editing ? updateM.mutate({ id: editing.id, v }) : createM.mutate(v)}
      />
      <AssignTeacherDialog
        course={assignOpen}
        teachers={teachers ?? []}
        onOpenChange={(o) => !o && setAssignOpen(null)}
        onAssign={(teacherId) => { if (assignOpen) assignM.mutate({ id: assignOpen.id, teacherId }); }}
      />
      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title="Delete course?"
        onConfirm={() => { if (deleteId !== null) deleteM.mutate(deleteId); }}
      />
    </div>
  );
}

function CourseFormDialog({
  open, onOpenChange, course, departments, teachers, onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  course?: Course | null;
  departments: Department[];
  teachers: Teacher[];
  onSubmit: (v: FormValues) => void | Promise<void>;
}) {
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(createCourseSchema) as never,
    defaultValues: { courseCode: '', name: '', credit: 3, departmentId: 0, teacherId: null },
  });

  useEffect(() => {
    if (open) {
      reset(
        course
          ? { courseCode: course.courseCode, name: course.name, credit: course.credit, departmentId: course.departmentId, teacherId: course.teacherId }
          : { courseCode: '', name: '', credit: 3, departmentId: departments[0]?.id ?? 0, teacherId: null },
      );
    }
  }, [open, course, departments, reset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{course ? 'Edit Course' : 'New Course'}</DialogTitle>
          <DialogDescription>{course ? 'Update course record' : 'Create a new course'}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit((v) => onSubmit(v))} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Course Code *</Label>
              <Input {...register('courseCode')} />
              {errors.courseCode && <p className="text-xs text-destructive">{errors.courseCode.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Credits *</Label>
              <Input type="number" step="0.5" {...register('credit', { valueAsNumber: true })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Name *</Label>
            <Input {...register('name')} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Department *</Label>
              <Select value={String(watch('departmentId'))} onValueChange={(v) => setValue('departmentId', Number(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {departments.map((d) => <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Teacher</Label>
              <Select value={String(watch('teacherId') ?? 'none')} onValueChange={(v) => setValue('teacherId', v === 'none' ? null : Number(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Unassigned</SelectItem>
                  {teachers.map((t) => <SelectItem key={t.id} value={String(t.id)}>{t.firstName} {t.lastName}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">{course ? 'Save' : 'Create'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AssignTeacherDialog({
  course, teachers, onOpenChange, onAssign,
}: {
  course: Course | null;
  teachers: Teacher[];
  onOpenChange: (o: boolean) => void;
  onAssign: (teacherId: number | null) => void;
}) {
  const [selected, setSelected] = useState<string>('none');
  useEffect(() => {
    setSelected(course?.teacherId ? String(course.teacherId) : 'none');
  }, [course]);

  return (
    <Dialog open={!!course} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Assign Teacher</DialogTitle>
          <DialogDescription>{course?.name} ({course?.courseCode})</DialogDescription>
        </DialogHeader>
        <Select value={selected} onValueChange={setSelected}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Unassigned</SelectItem>
            {teachers.map((t) => <SelectItem key={t.id} value={String(t.id)}>{t.firstName} {t.lastName}</SelectItem>)}
          </SelectContent>
        </Select>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => onAssign(selected === 'none' ? null : Number(selected))}>Assign</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
