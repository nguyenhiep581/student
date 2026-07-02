import { Badge } from '@/components/ui/badge';
import type { StudentStatus } from '@sms/shared';

const VARIANT: Record<StudentStatus, 'success' | 'secondary' | 'warning' | 'destructive'> = {
  ACTIVE: 'success',
  INACTIVE: 'secondary',
  GRADUATED: 'warning',
  SUSPENDED: 'destructive',
};

export function StatusBadge({ status }: { status: StudentStatus }) {
  return (
    <Badge variant={VARIANT[status]} className="capitalize">
      {status.toLowerCase()}
    </Badge>
  );
}
