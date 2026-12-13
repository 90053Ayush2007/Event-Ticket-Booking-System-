import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthPage } from '../pages/AuthPage';

describe('Component: AuthPage', () => {
  it('submits login credentials and toggles password visibility accessibly', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn().mockResolvedValue(undefined);
    const onRegister = vi.fn().mockResolvedValue(undefined);

    render(<AuthPage onLogin={onLogin} onRegister={onRegister} />);

    const emailInput = screen.getByLabelText(/email address/i);
    const passwordInput = screen.getByLabelText(/^password/i);
    const toggleBtn = screen.getByRole('button', { name: /show password/i });

    expect(passwordInput).toHaveAttribute('type', 'password');
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(toggleBtn);
    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');

    await user.type(emailInput, 'user@eventhub.local');
    await user.type(passwordInput, 'User@123');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(onLogin).toHaveBeenCalledWith({
      email: 'user@eventhub.local',
      password: 'User@123'
    });
  });

  it('switches to registration mode and validates matching inputs', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn().mockResolvedValue(undefined);
    const onRegister = vi.fn().mockResolvedValue(undefined);

    render(<AuthPage onLogin={onLogin} onRegister={onRegister} />);

    await user.click(screen.getByRole('tab', { name: /create account/i }));

    await user.type(screen.getByLabelText(/full name/i), 'Ayush Singh');
    await user.type(screen.getByLabelText(/email address/i), 'ayush@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'Password123');
    await user.click(screen.getByRole('button', { name: /create free account/i }));

    expect(onRegister).toHaveBeenCalledWith({
      name: 'Ayush Singh',
      email: 'ayush@example.com',
      password: 'Password123'
    });
  });

  it('supports one-click demo user login', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn().mockResolvedValue(undefined);
    const onRegister = vi.fn().mockResolvedValue(undefined);

    render(<AuthPage onLogin={onLogin} onRegister={onRegister} />);

    await user.click(screen.getByRole('button', { name: /demo member/i }));

    expect(onLogin).toHaveBeenCalledWith({
      email: 'user@eventhub.local',
      password: 'User@123'
    });
  });
});
