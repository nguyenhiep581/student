import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { Breadcrumb } from './breadcrumb';
import { renderWithProviders } from '@/test/utils';

describe('Breadcrumb', () => {
  it('shows only the home link at the root path', () => {
    renderWithProviders(<Breadcrumb />, { withRouter: true, route: '/' });
    // Home link present, no extra segments.
    expect(screen.getByRole('link', { name: '' })).toHaveAttribute('href', '/');
  });

  it('renders segments from the path with labels', () => {
    renderWithProviders(<Breadcrumb />, { withRouter: true, route: '/students/42' });

    // Home + "Students" link + "#42" as the last (non-link) segment.
    expect(screen.getByText('Students')).toBeInTheDocument();
    expect(screen.getByText('#42')).toBeInTheDocument();
  });

  it('capitalizes and hyphen-joins multi-word segments', () => {
    renderWithProviders(<Breadcrumb />, { withRouter: true, route: '/some-thing' });
    expect(screen.getByText('Some thing')).toBeInTheDocument();
  });

  it('links intermediate segments to their accumulated path', () => {
    renderWithProviders(<Breadcrumb />, { withRouter: true, route: '/students/42/grades' });

    const studentsLink = screen.getByText('Students');
    expect(studentsLink).toHaveAttribute('href', '/students');
  });
});
