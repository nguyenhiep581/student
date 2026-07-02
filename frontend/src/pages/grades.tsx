import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createGradeSchema, computeGrade } from '@sms/shared';
import type { z } from 'zod';
import { gradeApi, enrollmentApi } from '@/api';
import type { ListResponse } from '@/api';
import type { Grade } from '@/types';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/data-table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { MoreHorizontal, Plus, Pencil, Trash2 } from 'lucide-react';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/lib/api-client';
import { toQuery } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';

type FormValues = z.infer<typeof createGradeSchema>;

const LETTER_VARIANT: Record<string, 'success' | 'secondary' | 'warning' | 'destructive'> = {
  A: 'success', B: 'success', C: 'secondary', D: 'warning', F: 'destructive',
};

export function GradesPage() {
  const queryClient = useQueryClient();
  const { hasRole } = useAuth();
  const isAdmin = hasRole('ADMIN');

  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Grade | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const queryKey = useMemo(() => ['grades', page, limit], [page, limit]);
  const { data, isLoading } = useQuery<ListResponse<Grade>>({
    queryKey,
    queryFn: () => gradeApi.list(toQuery({ page, limit, sort: '-createdAt' })),
  });
  const { data: enrollments } = useQuery({
    queryKey: ['enrollments-for-grade'],
    queryFn: () => enrollmentApi.list('?limit=200').then((r) => r.rows),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['grades'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-charts'] });
  };
  const createM = useMutation({
    mutationFn: (v: Record<string, unknown>) => gradeApi.create(v),
    onSuccess: () => { toast.success('Grade saved'); invalidate(); setDialogOpen(false); },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });
  const updateM = useMutation({
    mutationFn: ({ id, v }: { id: number; v: Record<string, unknown> }) => gradeApi.update(id, v),
    onSuccess: () => { toast.success('Grade updated'); invalidate(); setDialogOpen(false); },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });
  const deleteM = useMutation({
    mutationFn: (id: number) => gradeApi.remove(id),
    onSuccess: () => { toast.success('Grade deleted'); invalidate(); },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const columns: Column<Grade>[] = [
    { key: 'student', header: 'Student', cell: (g) => <span className="font-medium">{g.studentName}</span> },
    { key: 'course', header: 'Course', cell: (g) => `${g.courseCode} · ${g.courseName}` },
    { key: 'midterm', header: 'Mid', cell: (g) => g.midterm },
    { key: 'final', header: 'Final', cell: (g) => g.final },
    { key: 'assignment', header: 'Assignment', cell: (g) => g.assignment },
    { key: 'average', header: 'Average', cell: (g) => <span className="font-semibold">{g.average.toFixed(1)}</span> },
    { key: 'letter', header: 'Grade', cell: (g) => <Badge variant={LETTER_VARIANT[g.letterGrade] ?? 'secondary'}>{g.letterGrade}</Badge> },
    {
      key: 'actions', header: '', className: 'w-10',
      cell: (g) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => { setEditing(g); setDialogOpen(true); }}>
              <Pencil className="mr-2 h-4 w-4" /> Edit
            </DropdownMenuItem>
            {isAdmin && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive" onClick={() => setDeleteId(g.id)}>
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
        title="Grades"
        description="Enter and review student grades (average & letter computed automatically)"
        actions={
          <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" /> Enter Grade
          </Button>
        }
      />
      <Card><DataTable
        columns={columns}
        rows={data?.rows ?? []}
        pagination={data?.pagination}
        loading={isLoading}
        onPageChange={setPage}
        rowKey={(g) => g.id}
        getRowId={(g) => g.id}
      /></Card>

      <GradeFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        grade={editing}
        enrollments={enrollments ?? []}
        onSubmit={(v) => editing ? updateM.mutate({ id: editing.id, v }) : createM.mutate(v)}
      />
      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(o) => !o && setDeleteId(null)}
        title="Delete grade?"
        onConfirm={() => { if (deleteId !== null) deleteM.mutate(deleteId); }}
      />
    </div>
  );
}

function GradeFormDialog({
  open, onOpenChange, grade, enrollments, onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  grade?: Grade | null;
  enrollments: Array<{ id: number; studentName?: string; courseName?: string; studentCode?: string; courseCode?: string }>;
  onSubmit: (v: FormValues) => void | Promise<void>;
}) {
  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(createGradeSchema) as never,
    defaultValues: { enrollmentId: 0, midterm: 0, final: 0, assignment: 0 },
  });

  useEffect(() => {
    if (open) {
      reset(
        grade
          ? { enrollmentId: grade.enrollmentId, midterm: grade.midterm, final: grade.final, assignment: grade.assignment }
          : { enrollmentId: enrollments[0]?.id ?? 0, midterm: 0, final: 0, assignment: 0 },
      );
    }
  }, [open, grade, enrollments, reset]);

  // Live preview using shared computation
  const preview = computeGrade({
    midterm: Number(watch('midterm')) || 0,
    final: Number(watch('final')) || 0,
    assignment: Number(watch('assignment')) || 0,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{grade ? 'Edit Grade' : 'Enter Grade'}</DialogTitle>
          <DialogDescription>Average and letter grade are computed automatically</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit((v) => onSubmit(v))} className="space-y-4">
          <div className="space-y-2">
            <Label>Enrollment *</Label>
            <Select value={String(watch('enrollmentId'))} onValueChange={(v) => setValue('enrollmentId', Number(v))} disabled={!!grade}>
              <SelectTrigger><SelectValue placeholder="Select enrollment" /></SelectTrigger>
              <SelectContent>
                {enrollments.map((e) => (
                  <SelectItem key={e.id} value={String(e.id)}>
                    {e.studentName ?? e.studentCode} — {e.courseName ?? e.courseCode}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.enrollmentId && <p className="text-xs text-destructive">{errors.enrollmentId.message}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>Midterm (30%)</Label>
              <Input type="number" min={0} max={100} {...register('midterm', { valueAsNumber: true })} />
            </div>
            <div className="space-y-2">
              <Label>Final (50%)</Label>
              <Input type="number" min={0} max={100} {...register('final', { valueAsNumber: true })} />
            </div>
            <div className="space-y-2">
              <Label>Assignment (20%)</Label>
              <Input type="number" min={0} max={100} {...register('assignment', { valueAsNumber: true })} />
            </div>
          </div>
          <CardContent className="flex items-center justify-between rounded-lg bg-muted p-4">
            <div>
              <p className="text-xs text-muted-foreground">Computed</p>
              <p className="text-lg font-bold">{preview.average} <span className="text-muted-foreground">·</span> GPA {preview.gpa}</p>
            </div>
            <Badge variant={LETTER_VARIANT[preview.letter] ?? 'secondary'} className="text-lg">{preview.letter}</Badge>
          </CardContent>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">{grade ? 'Save' : 'Save grade'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
