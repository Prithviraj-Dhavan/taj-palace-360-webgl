import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConciergeDrawer } from '../components/ConciergeDrawer';

describe('ConciergeDrawer (Taj AI Bot)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.style.overflow = '';
  });

  it('auto-scrolls, disables browser input autocomplete history, and keeps chat across close/reopen', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          reply: 'Our fine dining venues include Wasabi by Morimoto and Golden Dragon.',
          source: 'groq',
          action: { type: 'modal', target: 'dining', label: 'Explore Fine Dining' },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const { rerender } = render(
      <ConciergeDrawer isOpen={true} onClose={vi.fn()} onOpenModal={vi.fn()} />
    );

    const input = screen.getByLabelText(/ask taj ai bot/i);
    expect(input).toHaveAttribute('autocomplete', 'off');

    await user.type(input, 'take me to the Dinning page');
    await user.click(screen.getByRole('button', { name: /send message/i }));

    await waitFor(() => {
      expect(screen.getByText(/wasabi by morimoto/i)).toBeInTheDocument();
    });
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();

    // Close and reopen drawer — conversation must still be present
    rerender(<ConciergeDrawer isOpen={false} onClose={vi.fn()} onOpenModal={vi.fn()} />);
    rerender(<ConciergeDrawer isOpen={true} onClose={vi.fn()} onOpenModal={vi.fn()} />);

    expect(screen.getByText('take me to the Dinning page')).toBeInTheDocument();
    expect(screen.getByText(/wasabi by morimoto/i)).toBeInTheDocument();
  });
});
