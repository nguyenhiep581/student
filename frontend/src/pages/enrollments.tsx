import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createEnrollmentSchema } from '@sms/shared';
import type { z } from 'zod';
import { enrollmentApi, studentApi, courseApi } from '@/api';
import type { ListResponse } from '@/api';
import type { Enrollment, Student, Course } from '@/types';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/data-table';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { MoreHorizontal, Plus, Ban, ArrowRightLeft } from 'lucide-react';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/lib/api-client';
import { toQuery } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';

type FormValues = z.infer<typeof createEnrollmentSchema>;

export function EnrollmentsPage() {
  const queryClient = useQueryClient();
  const { hasRole } = useAuth();
  const canManage = hasRole('ADMIN', 'TEACHER');

  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [transferTarget, setTransferTarget] = useState<Enrollment | null>(null);

  const queryKey = useMemo(() => ['enrollments', page, limit], [page, limit]);
  const { data, isLoading } = useQuery<ListResponse<Enrollment>>({
    queryKey,
    queryFn: () => enrollmentApi.list(toQuery({ page, limit, sort: '-createdAt' })),
  });
  const { data: students } = useQuery<Student[]>({ queryKey: ['students-all'], queryFn: () => studentApi.list('?limit=200').then((r) => r.rows) });
  const { data: courses } = useQuery<Course[]>({ queryKey: ['courses-all'], queryFn: courseApi.all });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['enrollments'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
  };

  const createM = useMutation({
    mutationFn: (v: Record<string, unknown>) => enrollmentApi.create(v),
    onSuccess: () => { toast.success('Student enrolled'); invalidate(); setDialogOpen(false); },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });
  const dropM = useMutation({
    mutationFn: (id: number) => enrollmentApi.drop(id),
    onSuccess: () => { toast.success('Course dropped'); invalidate(); },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });
  const transferM = useMutation({
    mutationFn: ({ id, courseId }: { id: number; courseId: number }) => enrollmentApi.transfer(id, courseId),
    onSuccess: () => { toast.success('Transferred'); invalidate(); setTransferTarget(null); },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const columns: Column<Enrollment>[] = [
    { key: 'student', header: 'Student', cell: (e) => (
      <span className="font-medium">{e.studentName}</span>
    ) },
    { key: 'studentCode', header: 'Code', cell: (e) => <span className="text-muted-foreground">{e.studentCode}</span> },
    { key: 'course', header: 'Course', cell: (e) => `${e.courseCode} · ${e.courseName}` },
    { key: 'term', header: 'Term', cell: (e) => `${e.semester} ${e.schoolYear}` },
    { key: 'status', header: 'Status', cell: (e) => <Badge variant="outline" className="capitalize">{e.status.toLowerCase()}</Badge> },
    { key: 'grade', header: 'Grade', cell: (e) => e.gradeLetter ? `${e.gradeAverage?.toFixed(1)} (${e.gradeLetter})` : '—' },
    {
      key: 'actions', header: '', className: 'w-10',
      cell: (e) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            {canManage && (
              <>
                <DropdownMenuItem onClick={() => setTransferTarget(e)}>
                  <ArrowRightLeft className="mr-2 h-4 w-4" /> Transfer
                </DropdownMenuItem>
                {e.status === 'ENROLLED' && (
                  <DropdownMenuItem className="text-destructive" onClick={() => dropM.mutate(e.id)}>
                    <Ban className="mr-2 h-4 w-4" /> Drop
                  </DropdownMenuItem>
                )}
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
        title="Enrollments"
        description="Manage student course enrollments"
        actions={canManage && (
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" /> Enroll Student
          </Button>
        )}
      />
      <Card><DataTable
        columns={columns}
        rows={data?.rows ?? []}
        pagination={data?.pagination}
        loading={isLoading}
        onPageChange={setPage}
        rowKey={(e) => e.id}
        getRowId={(e) => e.id}
      /></Card>

      <EnrollFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        students={students ?? []}
        courses={courses ?? []}
        onSubmit={(v) => createM.mutate(v)}
      />
      <TransferDialog
        enrollment={transferTarget}
        courses={courses ?? []}
        onOpenChange={(o) => !o && setTransferTarget(null)}
        onTransfer={(courseId) => { if (transferTarget) transferM.mutate({ id: transferTarget.id, courseId }); }}
      />
    </div>
  );
}

function EnrollFormDialog({
  open, onOpenChange, students, courses, onSubmit,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  students: Student[];
  courses: Course[];
  onSubmit: (v: FormValues) => void | Promise<void>;
}) {
  const { handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(createEnrollmentSchema) as never,
    defaultValues: { studentId: 0, courseId: 0, semester: 'FALL', schoolYear: '2024-2025', status: 'ENROLLED' },
  });

  useEffect(() => {
    if (open) reset({ studentId: students[0]?.id ?? 0, courseId: courses[0]?.id ?? 0, semester: 'FALL', schoolYear: '2024-2025', status: 'ENROLLED' });
  }, [open, students, courses, reset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Enroll Student</DialogTitle>
          <DialogDescription>Enroll a student in a course for a term</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit((v) => onSubmit(v))} className="space-y-4">
          <div className="space-y-2">
            <Label>Student *</Label>
            <Select value={String(watch('studentId'))} onValueChange={(v) => setValue('studentId', Number(v))}>
              <SelectTrigger><SelectValue placeholder="Select student" /></SelectTrigger>
              <SelectContent>
                {students.map((s) => <SelectItem key={s.id} value={String(s.id)}>{s.firstName} {s.lastName} ({s.studentCode})</SelectItem>)}
              </SelectContent>
            </Select>
            {errors.studentId && <p className="text-xs text-destructive">{errors.studentId.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>Course *</Label>
            <Select value={String(watch('courseId'))} onValueChange={(v) => setValue('courseId', Number(v))}>
              <SelectTrigger><SelectValue placeholder="Select course" /></SelectTrigger>
              <SelectContent>
                {courses.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.courseCode} · {c.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {errors.courseId && <p className="text-xs text-destructive">{errors.courseId.message}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Semester *</Label>
              <Select value={watch('semester')} onValueChange={(v) => setValue('semester', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="FALL">Fall</SelectItem>
                  <SelectItem value="SPRING">Spring</SelectItem>
                  <SelectItem value="SUMMER">Summer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>School Year *</Label>
              <Select value={watch('schoolYear')} onValueChange={(v) => setValue('schoolYear', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="2024-2025">2024-2025</SelectItem>
                  <SelectItem value="2025-2026">2025-2026</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">Enroll</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function TransferDialog({
  enrollment, courses, onOpenChange, onTransfer,
}: {
  enrollment: Enrollment | null;
  courses: Course[];
  onOpenChange: (o: boolean) => void;
  onTransfer: (courseId: number) => void;
}) {
  const [selected, setSelected] = useState<string>('');
  useEffect(() => {
    setSelected(enrollment ? String(enrollment.courseId) : '');
  }, [enrollment]);

  return (
    <Dialog open={!!enrollment} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Transfer to Another Course</DialogTitle>
          <DialogDescription>{enrollment?.studentName} — {enrollment?.courseName}</DialogDescription>
        </DialogHeader>
        <Select value={selected} onValueChange={setSelected}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {courses.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.courseCode} · {c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => selected && onTransfer(Number(selected))}>Transfer</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
