import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { ConfirmDialog } from './confirm-dialog';
import { renderWithProviders } from '@/test/utils';

describe('ConfirmDialog', () => {
  it('renders title and description when open', async () => {
    renderWithProviders(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Delete student?"
        description="This cannot be undone."
        onConfirm={() => {}}
      />,
    );
    expect(await screen.findByText('Delete student?')).toBeInTheDocument();
    expect(screen.getByText('This cannot be undone.')).toBeInTheDocument();
  });

  it('calls onConfirm when the confirm button is clicked', async () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    renderWithProviders(
      <ConfirmDialog open onOpenChange={onOpenChange} onConfirm={onConfirm} confirmLabel="Delete" />,
    );

    const confirmBtn = await screen.findByText('Delete');
    fireEvent.click(confirmBtn);

    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('calls onOpenChange(false) when cancel is clicked without confirming', async () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    renderWithProviders(
      <ConfirmDialog open onOpenChange={onOpenChange} onConfirm={onConfirm} />,
    );

    const cancelBtn = await screen.findByText('Cancel');
    fireEvent.click(cancelBtn);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('supports async onConfirm', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    renderWithProviders(
      <ConfirmDialog open onOpenChange={() => {}} onConfirm={onConfirm} />,
    );
    const btn = await screen.findByText('Confirm');
    fireEvent.click(btn);
    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1));
  });
});
