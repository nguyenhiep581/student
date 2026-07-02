import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Upload } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { userApi } from '@/api';
import { useMutation } from '@tanstack/react-query';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/lib/api-client';

const profileSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
});
type ProfileForm = z.infer<typeof profileSchema>;

const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().regex(/^(?=.*[A-Za-z])(?=.*\d).{8,}$/, 'Min 8 chars, a letter and a number'),
});
type PasswordForm = z.infer<typeof passwordSchema>;

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const fileInput = useRef<HTMLInputElement>(null);

  const profileForm = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { firstName: '', lastName: '' },
  });
  const passwordForm = useForm<PasswordForm>({ resolver: zodResolver(passwordSchema) });

  useEffect(() => {
    if (user) profileForm.reset({ firstName: user.firstName ?? '', lastName: user.lastName ?? '' });
  }, [user, profileForm]);

  const profileM = useMutation({
    mutationFn: (v: ProfileForm) => userApi.update(v),
    onSuccess: async () => { toast.success('Profile updated'); await refreshUser(); },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });
  const passwordM = useMutation({
    mutationFn: (v: PasswordForm) => userApi.changePassword(v),
    onSuccess: () => { toast.success('Password changed'); passwordForm.reset(); },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });
  const avatarM = useMutation({
    mutationFn: (file: File) => userApi.uploadAvatar(file),
    onSuccess: async () => { toast.success('Avatar updated'); await refreshUser(); },
    onError: (e) => toast.error(getApiErrorMessage(e)),
  });

  const initials = user
    ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || user.email[0].toUpperCase()
    : '?';

  return (
    <div className="space-y-6">
      <PageHeader title="Profile" description="Manage your personal information" />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardContent className="flex flex-col items-center p-6 text-center">
            <div className="relative mb-4">
              <Avatar className="h-28 w-28">
                {user && 'avatarUrl' in user && (user as { avatarUrl?: string }).avatarUrl ? (
                  <AvatarImage src={(user as { avatarUrl?: string }).avatarUrl!} />
                ) : null}
                <AvatarFallback className="text-2xl">{initials}</AvatarFallback>
              </Avatar>
              <Button
                size="icon" variant="secondary"
                className="absolute bottom-0 right-0 h-8 w-8 rounded-full"
                onClick={() => fileInput.current?.click()}
                disabled={avatarM.isPending}
              >
                {avatarM.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              </Button>
              <input
                ref={fileInput} type="file" accept="image/*" className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) avatarM.mutate(f); e.target.value = ''; }}
              />
            </div>
            <h2 className="text-lg font-semibold">{user ? `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() : ''}</h2>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
            <p className="mt-1 text-xs capitalize">{user?.role.toLowerCase()}</p>
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader><CardTitle className="text-lg">Personal Information</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={profileForm.handleSubmit((v) => profileM.mutate(v))} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>First Name</Label>
                    <Input {...profileForm.register('firstName')} />
                  </div>
                  <div className="space-y-2">
                    <Label>Last Name</Label>
                    <Input {...profileForm.register('lastName')} />
                  </div>
                </div>
                <Button type="submit" disabled={profileM.isPending}>
                  {profileM.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save changes
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-lg">Change Password</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={passwordForm.handleSubmit((v) => passwordM.mutate(v))} className="space-y-4">
                <div className="space-y-2">
                  <Label>Current Password</Label>
                  <Input type="password" {...passwordForm.register('currentPassword')} />
                </div>
                <div className="space-y-2">
                  <Label>New Password</Label>
                  <Input type="password" {...passwordForm.register('newPassword')} />
                  {passwordForm.formState.errors.newPassword && (
                    <p className="text-xs text-destructive">{passwordForm.formState.errors.newPassword.message}</p>
                  )}
                </div>
                <Button type="submit" disabled={passwordM.isPending}>
                  {passwordM.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Change password
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
