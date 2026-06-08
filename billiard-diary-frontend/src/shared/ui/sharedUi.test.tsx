import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EmptyState } from './EmptyState';
import { NoticeBanner } from './NoticeBanner';
import { PageTitle } from './PageTitle';

describe('shared UI components', () => {
  it('renders page title with a custom eyebrow', () => {
    render(<PageTitle eyebrow="Coach" title="Calendar" subtitle="Training schedule" />);

    expect(screen.getByText('Coach')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Calendar' })).toBeInTheDocument();
    expect(screen.getByText('Training schedule')).toBeInTheDocument();
  });

  it('renders empty state text', () => {
    render(<EmptyState text="No trainings" />);

    expect(screen.getByText('No trainings')).toHaveClass('empty-state');
  });

  it('closes notice by button click and by timer', () => {
    vi.useFakeTimers();
    const onClose = vi.fn();

    render(<NoticeBanner notice={{ type: 'success', text: 'Saved' }} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button'));
    expect(onClose).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1500);
    expect(onClose).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });
});
