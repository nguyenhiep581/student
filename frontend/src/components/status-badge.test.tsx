import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { StatusBadge } from './status-badge';
import { renderWithProviders } from '@/test/utils';

describe('StatusBadge', () => {
  it('renders the status text lowercased', () => {
    renderWithProviders(<StatusBadge status="ACTIVE" />);
    expect(screen.getByText('active')).toBeInTheDocument();
  });

  it('applies the success variant for ACTIVE', () => {
    const { container } = renderWithProviders(<StatusBadge status="ACTIVE" />);
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toContain('bg-emerald-500');
  });

  it('applies the destructive variant for SUSPENDED', () => {
    const { container } = renderWithProviders(<StatusBadge status="SUSPENDED" />);
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toContain('bg-destructive');
  });

  it('applies the warning variant for GRADUATED', () => {
    const { container } = renderWithProviders(<StatusBadge status="GRADUATED" />);
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toContain('bg-amber-500');
  });

  it('applies the secondary variant for INACTIVE', () => {
    const { container } = renderWithProviders(<StatusBadge status="INACTIVE" />);
    const badge = container.firstChild as HTMLElement;
    expect(badge.className).toContain('bg-secondary');
  });
});
