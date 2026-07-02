import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from 'recharts';
import { Users, GraduationCap, BookOpen, Building2, ClipboardList, TrendingUp } from 'lucide-react';
import { dashboardApi } from '@/api';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { formatDateTime } from '@/lib/utils';
import type { DashboardStats, DashboardCharts, Activity } from '@/types';

const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between p-6">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="text-3xl font-bold">{value.toLocaleString()}</p>
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-6 w-6" />
        </div>
      </CardContent>
    </Card>
  );
}

export function DashboardPage() {
  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ['dashboard-stats'],
    queryFn: dashboardApi.stats,
  });
  const { data: charts, isLoading: chartsLoading } = useQuery<DashboardCharts>({
    queryKey: ['dashboard-charts'],
    queryFn: dashboardApi.charts,
  });
  const { data: activities } = useQuery<Activity[]>({
    queryKey: ['dashboard-activities'],
    queryFn: () => dashboardApi.activities(8),
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" description="Overview of your institution" />

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {statsLoading || !stats ? (
          Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-28" />)
        ) : (
          <>
            <StatCard label="Students" value={stats.totalStudents} icon={Users} />
            <StatCard label="Teachers" value={stats.totalTeachers} icon={GraduationCap} />
            <StatCard label="Courses" value={stats.totalCourses} icon={BookOpen} />
            <StatCard label="Departments" value={stats.totalDepartments} icon={Building2} />
            <StatCard label="Enrollments" value={stats.totalEnrollments} icon={ClipboardList} />
          </>
        )}
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Students by Department</CardTitle>
            <CardDescription>Distribution of students across departments</CardDescription>
          </CardHeader>
          <CardContent>
            {chartsLoading || !charts ? (
              <Skeleton className="h-72" />
            ) : (
              <ResponsiveContainer width="100%" height={288}>
                <BarChart data={charts.studentsByDepartment}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Enrollment Trend</CardTitle>
            <CardDescription>Enrollments per term</CardDescription>
          </CardHeader>
          <CardContent>
            {chartsLoading || !charts ? (
              <Skeleton className="h-72" />
            ) : (
              <ResponsiveContainer width="100%" height={288}>
                <LineChart data={charts.enrollmentTrend}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">GPA Distribution</CardTitle>
            <CardDescription>Students grouped by GPA range</CardDescription>
          </CardHeader>
          <CardContent>
            {chartsLoading || !charts ? (
              <Skeleton className="h-72" />
            ) : (
              <ResponsiveContainer width="100%" height={288}>
                <PieChart>
                  <Pie
                    data={charts.gpaDistribution}
                    dataKey="count"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label={(e) => `${e.label}: ${e.count}`}
                  >
                    {charts.gpaDistribution.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Recent activities */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <TrendingUp className="h-5 w-5" /> Recent Activity
            </CardTitle>
            <CardDescription>Latest actions across the system</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {activities && activities.length > 0 ? (
                activities.map((a) => (
                  <li key={a.id} className="flex items-start gap-3 text-sm">
                    <Badge variant="outline" className="mt-0.5 shrink-0 text-xs">
                      {a.action}
                    </Badge>
                    <div className="min-w-0">
                      <p className="truncate text-foreground">{a.description || a.entity}</p>
                      <p className="text-xs text-muted-foreground">{formatDateTime(a.createdAt)}</p>
                    </div>
                  </li>
                ))
              ) : (
                <li className="text-sm text-muted-foreground">No recent activity.</li>
              )}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
