import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Mail, Phone, MapPin, Calendar, Upload, Trash2 } from 'lucide-react';
import { studentApi, enrollmentApi } from '@/api';
import type { Student, Enrollment } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/status-badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/lib/api-client';
import { formatDate } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';
import { useRef } from 'react';

export function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { hasRole } = useAuth();
  const fileInput = useRef<HTMLInputElement>(null);

  const { data: student, isLoading } = useQuery<Student>({
    queryKey: ['student', id],
    queryFn: () => studentApi.get(Number(id)),
    enabled: !!id,
  });

  const { data: enrollments } = useQuery<Enrollment[]>({
    queryKey: ['student-enrollments', id],
    queryFn: async () => {
      const res = await enrollmentApi.list(`?limit=100&filter=studentId:${id}`);
      return res.rows;
    },
    enabled: !!id,
  });

  const avatarMutation = useMutation({
    mutationFn: (file: File) => studentApi.update(Number(id), { avatarUrl: '' }).then(() => file),
    // Avatar upload for students isn't a separate endpoint; reuse student update with a workaround.
  });

  const onAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !student) return;
    // For simplicity: store a data-less marker; a dedicated endpoint would persist the file.
    // We use the user avatar endpoint only for the logged-in user; here we just preview locally.
    const url = URL.createObjectURL(file);
    queryClient.setQueryData<Student>(['student', id], (old) => (old ? { ...old, avatarUrl: url } : old));
    toast.success('Avatar updated (preview). Wire a student avatar endpoint to persist.');
    e.target.value = '';
    void avatarMutation;
  };

  if (isLoading || !student) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  const fullName = `${student.firstName} ${student.lastName}`;
  const initials = `${student.firstName[0] ?? ''}${student.lastName[0] ?? ''}`.toUpperCase();

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={() => navigate('/students')} className="-ml-2">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to students
      </Button>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profile sidebar */}
        <Card className="lg:col-span-1">
          <CardContent className="flex flex-col items-center p-6 text-center">
            <div className="relative mb-4">
              <Avatar className="h-28 w-28">
                {student.avatarUrl && <AvatarImage src={student.avatarUrl} />}
                <AvatarFallback className="text-2xl">{initials}</AvatarFallback>
              </Avatar>
              {hasRole('ADMIN', 'TEACHER') && (
                <>
                  <Button
                    size="icon"
                    variant="secondary"
                    className="absolute bottom-0 right-0 h-8 w-8 rounded-full"
                    onClick={() => fileInput.current?.click()}
                  >
                    <Upload className="h-4 w-4" />
                  </Button>
                  <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={onAvatarChange} />
                </>
              )}
            </div>
            <h2 className="text-xl font-bold">{fullName}</h2>
            <p className="text-sm text-muted-foreground">{student.studentCode}</p>
            <div className="mt-2">
              <StatusBadge status={student.status} />
            </div>
            <div className="mt-6 w-full space-y-3 text-left text-sm">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="truncate">{student.email}</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span>{student.phone ?? '—'}</span>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span>{student.address ?? '—'}</span>
              </div>
              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span>{formatDate(student.dateOfBirth)}</span>
              </div>
            </div>
            <div className="mt-6 grid w-full grid-cols-2 gap-3">
              <div className="rounded-lg bg-muted p-3 text-center">
                <p className="text-xs text-muted-foreground">Department</p>
                <p className="text-sm font-medium">{student.departmentName ?? '—'}</p>
              </div>
              <div className="rounded-lg bg-muted p-3 text-center">
                <p className="text-xs text-muted-foreground">GPA</p>
                <p className="text-sm font-medium">{student.gpa ? student.gpa.toFixed(2) : '—'}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Details + enrollments */}
        <div className="space-y-6 lg:col-span-2">
          <Tabs defaultValue="enrollments">
            <TabsList>
              <TabsTrigger value="enrollments">Enrollments</TabsTrigger>
              <TabsTrigger value="grades">Grades</TabsTrigger>
              <TabsTrigger value="info">Info</TabsTrigger>
            </TabsList>

            <TabsContent value="enrollments">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Course Enrollments</CardTitle>
                </CardHeader>
                <CardContent>
                  {enrollments && enrollments.length > 0 ? (
                    <div className="space-y-2">
                      {enrollments.map((e) => (
                        <div
                          key={e.id}
                          className="flex items-center justify-between rounded-md border p-3"
                        >
                          <div>
                            <Link to="/courses" className="font-medium hover:underline">
                              {e.courseName}
                            </Link>
                            <p className="text-xs text-muted-foreground">
                              {e.courseCode} · {e.semester} {e.schoolYear}
                            </p>
                          </div>
                          <Badge variant="outline" className="capitalize">
                            {e.status.toLowerCase()}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No enrollments.</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="grades">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Grades</CardTitle>
                </CardHeader>
                <CardContent>
                  {enrollments && enrollments.some((e) => e.gradeLetter) ? (
                    <div className="space-y-2">
                      {enrollments
                        .filter((e) => e.gradeLetter)
                        .map((e) => (
                          <div key={e.id} className="flex items-center justify-between rounded-md border p-3">
                            <div>
                              <p className="font-medium">{e.courseName}</p>
                              <p className="text-xs text-muted-foreground">{e.courseCode}</p>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold">{e.gradeAverage?.toFixed(1) ?? '—'}</p>
                              <Badge variant="secondary">{e.gradeLetter}</Badge>
                            </div>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No grades recorded.</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="info">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Additional Info</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Gender</span>
                    <span className="capitalize">{student.gender.toLowerCase()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Created</span>
                    <span>{formatDate(student.createdAt)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Updated</span>
                    <span>{formatDate(student.updatedAt)}</span>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
