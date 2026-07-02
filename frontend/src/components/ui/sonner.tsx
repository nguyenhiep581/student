import { Toaster as Sonner } from 'sonner';
import { useTheme } from '@/components/theme-provider';

/** App-wide toast renderer (powered by sonner). */
export function Toaster() {
  const { theme } = useTheme();
  return (
    <Sonner
      theme={theme as 'light' | 'dark' | 'system'}
      position="top-right"
      richColors
      closeButton
    />
  );
}
