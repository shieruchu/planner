import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AuthScreen } from './AuthScreen';

const baseProps = {
  configured: true,
  error: null,
  onClose: vi.fn(),
  onGoogle: vi.fn(),
  onEmail: vi.fn(),
};

function setup(overrides: Partial<typeof baseProps> = {}) {
  return render(<AuthScreen {...baseProps} {...overrides} />);
}

describe('AuthScreen', () => {
  it('starts with Google and opens the reviewer demo form', async () => {
    const user = userEvent.setup();
    setup();

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Welcome back')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: /Continue with Google/ }));
    expect(baseProps.onGoogle).toHaveBeenCalledTimes(1);

    await user.click(within(dialog).getByRole('button', { name: /Use a reviewer demo account/ }));
    expect(within(dialog).getByLabelText('Email')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Password')).toBeInTheDocument();
  });

  it('submits demo credentials and shows a generic error on failure', async () => {
    const user = userEvent.setup();
    const onEmail = vi.fn().mockRejectedValue(new Error('bad credentials'));
    setup({ onEmail });

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Use a reviewer demo account/ }));
    await user.type(within(dialog).getByLabelText('Email'), 'demo@example.com');
    await user.type(within(dialog).getByLabelText('Password'), 'secret');
    await user.click(within(dialog).getByRole('button', { name: 'Sign in' }));

    await vi.waitFor(() => expect(onEmail).toHaveBeenCalledWith('demo@example.com', 'secret'));
    expect(within(dialog).getByText('Email or password is incorrect.')).toBeInTheDocument();
  });

  it('validates the email before calling the server', async () => {
    const user = userEvent.setup();
    const onEmail = vi.fn();
    setup({ onEmail });

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Use a reviewer demo account/ }));
    await user.type(within(dialog).getByLabelText('Email'), 'not-an-email');
    await user.type(within(dialog).getByLabelText('Password'), 'secret');
    await user.click(within(dialog).getByRole('button', { name: 'Sign in' }));

    expect(within(dialog).getByText('Enter a valid email address.')).toBeInTheDocument();
    expect(onEmail).not.toHaveBeenCalled();
  });

  it('explains a build without cloud configuration', () => {
    setup({ configured: false });
    expect(
      screen.getByText(/Cloud sync is not configured on this build/),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Continue with Google/ })).not.toBeInTheDocument();
  });
});
