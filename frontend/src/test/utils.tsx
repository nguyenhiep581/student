import type { ReactElement, ReactNode } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/components/theme-provider';
import { AuthProvider } from '@/hooks/use-auth';

/** Fresh query client per test (no retries, no refetch) to keep tests deterministic. */
function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0, staleTime: 0, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  });
}

interface RenderOptions {
  route?: string;
  withRouter?: boolean;
  withQueryClient?: boolean;
  withTheme?: boolean;
  withAuth?: boolean;
}

/**
 * Render a component wrapped in the providers it needs. Each provider is opt-in
 * so simple unit tests stay lightweight.
 */
export function renderWithProviders(
  ui: ReactElement,
  {
    route = '/',
    withRouter = false,
    withQueryClient = false,
    withTheme = false,
    withAuth = false,
  }: RenderOptions = {},
) {
  let tree: ReactNode = ui;

  if (withTheme) tree = <ThemeProvider defaultTheme="light">{tree}</ThemeProvider>;
  if (withQueryClient) tree = <QueryClientProvider client={makeQueryClient()}>{tree}</QueryClientProvider>;
  if (withAuth) tree = <AuthProvider>{tree}</AuthProvider>;
  if (withRouter) tree = <MemoryRouter initialEntries={[route]}>{tree}</MemoryRouter>;

  return render(tree);
}

export { makeQueryClient };
