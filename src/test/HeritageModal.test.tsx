import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HeritageModal } from '../components/HeritageModal';

describe('HeritageModal', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.style.overflow = '';
    document.documentElement.style.overflow = '';
  });

  it('renders tabs and switches to Suites view when requested', async () => {
    const user = userEvent.setup();
    const onSwitchModal = vi.fn();
    const onClose = vi.fn();

    render(
      <HeritageModal modalType="booking" onSwitchModal={onSwitchModal} onClose={onClose} />
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /check availability/i })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /suites/i }));
    expect(onSwitchModal).toHaveBeenCalledWith('room');
  });

  it('validates check-out date must be after check-in date before calling API', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    render(<HeritageModal modalType="booking" onSwitchModal={vi.fn()} onClose={vi.fn()} />);

    const checkInInput = screen.getByLabelText(/check-in/i);
    const checkOutInput = screen.getByLabelText(/check-out/i);

    await user.clear(checkInInput);
    await user.type(checkInInput, '2026-12-20');
    await user.clear(checkOutInput);
    await user.type(checkOutInput, '2026-12-18');

    await user.click(screen.getByRole('button', { name: /check live availability/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /check-out date after check-in/i
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('submits reservation inquiry to /api/inquiries and shows returned reference ID', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ referenceId: 'TAJ-1903-4242' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    render(<HeritageModal modalType="booking" onSwitchModal={vi.fn()} onClose={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /check live availability/i }));

    await waitFor(() => {
      expect(screen.getByText(/reference taj-1903-4242/i)).toBeInTheDocument();
    });
  });

  it('closes on Escape key press', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(<HeritageModal modalType="room" onSwitchModal={vi.fn()} onClose={onClose} />);
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('opens the 1903 Book Flip chronicle and turns folio pages', async () => {
    const user = userEvent.setup();
    render(<HeritageModal modalType="room" onSwitchModal={vi.fn()} onClose={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /1903 book/i }));
    expect(screen.getByRole('heading', { name: /the 1903 palace chronicle/i })).toBeInTheDocument();
    expect(screen.getByText(/page 1 of 4/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /next folio page/i }));
    expect(screen.getByText(/page 2 of 4/i)).toBeInTheDocument();
  });
});
