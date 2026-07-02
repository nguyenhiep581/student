import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import {
  createStudentSchema,
  updateStudentSchema,
  type CreateStudentInput,
} from '@sms/shared';
import type { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Department, Student } from '@/types';

type FormValues = z.infer<typeof createStudentSchema>;

interface StudentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student?: Student | null;
  departments: Department[];
  onSubmit: (values: FormValues) => void | Promise<void>;
}

const GENDERS: Array<{ value: 'MALE' | 'FEMALE' | 'OTHER'; label: string }> = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
];

const STATUSES: Array<{ value: CreateStudentInput['status']; label: string }> = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'GRADUATED', label: 'Graduated' },
  { value: 'SUSPENDED', label: 'Suspended' },
];

export function StudentFormDialog({
  open,
  onOpenChange,
  student,
  departments,
  onSubmit,
}: StudentFormDialogProps) {
  const isEdit = !!student;

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(isEdit ? (updateStudentSchema as never) : createStudentSchema) as never,
    defaultValues: {
      studentCode: '',
      firstName: '',
      lastName: '',
      gender: 'MALE',
      dateOfBirth: '',
      email: '',
      phone: '',
      address: '',
      status: 'ACTIVE',
      departmentId: departments[0]?.id ?? 0,
    },
  });

  useEffect(() => {
    if (open) {
      reset(
        student
          ? {
              studentCode: student.studentCode,
              firstName: student.firstName,
              lastName: student.lastName,
              gender: student.gender,
              dateOfBirth: student.dateOfBirth.split('T')[0],
              email: student.email,
              phone: student.phone ?? '',
              address: student.address ?? '',
              status: student.status,
              departmentId: student.departmentId,
            }
          : {
              studentCode: '',
              firstName: '',
              lastName: '',
              gender: 'MALE',
              dateOfBirth: '',
              email: '',
              phone: '',
              address: '',
              status: 'ACTIVE',
              departmentId: departments[0]?.id ?? 0,
            },
      );
    }
  }, [open, student, departments, reset]);

  const gender = watch('gender');
  const status = watch('status');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Student' : 'New Student'}</DialogTitle>
          <DialogDescription>
            {isEdit ? 'Update the student record below.' : 'Fill in the form to create a new student.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit((v) => onSubmit(v))} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="studentCode">Student Code *</Label>
              <Input id="studentCode" {...register('studentCode')} placeholder="S-2024001" />
              {errors.studentCode && <p className="text-xs text-destructive">{errors.studentCode.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input id="email" type="email" {...register('email')} placeholder="name@student.edu" />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name *</Label>
              <Input id="firstName" {...register('firstName')} />
              {errors.firstName && <p className="text-xs text-destructive">{errors.firstName.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name *</Label>
              <Input id="lastName" {...register('lastName')} />
              {errors.lastName && <p className="text-xs text-destructive">{errors.lastName.message}</p>}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Gender *</Label>
              <Select value={gender} onValueChange={(v) => setValue('gender', v as FormValues['gender'])}>
                <SelectTrigger>
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  {GENDERS.map((g) => (
                    <SelectItem key={g.value} value={g.value}>
                      {g.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.gender && <p className="text-xs text-destructive">{errors.gender.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="dateOfBirth">Date of Birth *</Label>
              <Input id="dateOfBirth" type="date" {...register('dateOfBirth')} />
              {errors.dateOfBirth && <p className="text-xs text-destructive">{errors.dateOfBirth.message}</p>}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" {...register('phone')} placeholder="+1 555 000 0000" />
              {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setValue('status', v as FormValues['status'])}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <Input id="address" {...register('address')} />
          </div>

          <div className="space-y-2">
            <Label>Department *</Label>
            <Select
              value={String(watch('departmentId'))}
              onValueChange={(v) => setValue('departmentId', Number(v))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select department" />
              </SelectTrigger>
              <SelectContent>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={String(d.id)}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.departmentId && <p className="text-xs text-destructive">{errors.departmentId.message}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? 'Save changes' : 'Create student'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
