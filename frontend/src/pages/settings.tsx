import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/page-header';
import { useTheme } from '@/components/theme-provider';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';

export function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Manage your application preferences" />

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="text-lg">Appearance</CardTitle>
          <CardDescription>Customize how the app looks</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Theme</Label>
            <Select value={theme} onValueChange={(v) => setTheme(v as 'light' | 'dark' | 'system')}>
              <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="dark">Dark</SelectItem>
                <SelectItem value="system">System</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="text-lg">Account</CardTitle>
          <CardDescription>Your session details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Email</span><span>{user?.email}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Role</span><span className="capitalize">{user?.role.toLowerCase()}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">User ID</span><span>#{user?.id}</span></div>
          <Button variant="outline" onClick={() => toast.info('Sign out from the user menu')}>Manage account</Button>
        </CardContent>
      </Card>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="text-lg">Keyboard Shortcuts</CardTitle>
          <CardDescription>Available across the app</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm sm:grid-cols-2">
          <Shortcut keys="/" desc="Focus search" />
          <Shortcut keys="g d" desc="Go to dashboard" />
          <Shortcut keys="g s" desc="Go to students" />
          <Shortcut keys="n" desc="New record" />
        </CardContent>
      </Card>
    </div>
  );
}

function Shortcut({ keys, desc }: { keys: string; desc: string }) {
  return (
    <div className="flex items-center justify-between rounded-md border p-2">
      <span className="text-muted-foreground">{desc}</span>
      <kbd className="rounded bg-muted px-2 py-1 text-xs font-mono">{keys}</kbd>
    </div>
  );
}
