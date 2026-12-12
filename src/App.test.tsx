import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { todayIso } from './lib/dates';
import { STORAGE_KEY } from './lib/storage';

const today = todayIso();

async function renderApp() {
  const view = render(<App />);
  // Let the day-context hooks settle: fetch is stubbed to reject in test setup.
  await act(async () => {});
  return view;
}

async function openEditor(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Add task' }));
  return screen.getByRole('dialog');
}

async function save(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Save' }));
}

function storedTasks(): unknown[] {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  return (JSON.parse(raw) as { tasks: unknown[] }).tasks;
}

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'info').mockImplementation(() => {});
});

describe('Planner main scenario', () => {
  it('starts empty and shows the empty state', async () => {
    await renderApp();
    expect(screen.getByText('Nothing for this day.')).toBeInTheDocument();
    expect(storedTasks()).toHaveLength(0);
  });

  it('creates a single-day task, shows it in the day and keeps it after remount', async () => {
    const user = userEvent.setup();
    const view = await renderApp();

    const dialog = await openEditor(user);
    await user.type(within(dialog).getByLabelText('Title'), 'Dentist');
    fireEvent.change(within(dialog).getByLabelText('Time (optional)'), {
      target: { value: '09:00' },
    });
    await save(user);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const panel = screen.getByRole('region', { name: /Tasks for/ });
    expect(within(panel).getByText('Dentist')).toBeInTheDocument();
    expect(within(panel).getByText('09:00')).toBeInTheDocument();
    expect(within(panel).getByText(/Light day · 1 item · 1 timed/)).toBeInTheDocument();

    const cell = document.querySelector(`[data-day="${today}"]`);
    expect(cell?.getAttribute('aria-label')).toContain('1 item');
    expect(cell?.getAttribute('aria-label')).toContain('light day');

    await user.click(screen.getByRole('checkbox', { name: /Mark "Dentist" as done/ }));
    await waitFor(() =>
      expect(screen.getByRole('checkbox', { name: /Unmark "Dentist" as done/ })).toBeInTheDocument(),
    );
    await waitFor(() => expect(storedTasks()).toHaveLength(1));

    view.unmount();
    await renderApp();
    const reopenedPanel = screen.getByRole('region', { name: /Tasks for/ });
    expect(within(reopenedPanel).getByText('Dentist')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /Unmark "Dentist" as done/ })).toBeInTheDocument();
  });

  it('clears the time so the task becomes all-day again', async () => {
    const user = userEvent.setup();
    await renderApp();

    const dialog = await openEditor(user);
    await user.type(within(dialog).getByLabelText('Title'), 'Dentist');
    fireEvent.change(within(dialog).getByLabelText('Time (optional)'), {
      target: { value: '09:00' },
    });
    await save(user);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'Edit "Dentist"' }));
    const editDialog = screen.getByRole('dialog');
    expect(within(editDialog).getByLabelText('Time (optional)')).toHaveValue('09:00');
    await user.click(within(editDialog).getByRole('button', { name: 'All day' }));
    await save(user);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.queryByText('09:00')).not.toBeInTheDocument();
    const panel = screen.getByRole('region', { name: /Tasks for/ });
    expect(within(panel).getByText(/Light day · 1 item/)).toBeInTheDocument();
    expect(within(panel).queryByText(/1 timed/)).not.toBeInTheDocument();

    await waitFor(() => expect(storedTasks()).toHaveLength(1));
    const [stored] = storedTasks() as Array<Record<string, unknown>>;
    expect(stored).not.toHaveProperty('time');
  });

  it('creates a multi-day task with steps and updates the progress', async () => {
    const user = userEvent.setup();
    await renderApp();

    const dialog = await openEditor(user);
    await user.type(within(dialog).getByLabelText('Title'), 'Birthday prep');
    await user.click(within(dialog).getByRole('radio', { name: 'Multi-day' }));
    await user.type(within(dialog).getByLabelText('Steps, one per line'), 'Book venue\nSend invites');
    await save(user);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const panel = screen.getByRole('region', { name: /Tasks for/ });
    expect(within(panel).getByText('Birthday prep')).toBeInTheDocument();
    expect(within(panel).getByText('0/2')).toBeInTheDocument();
    expect(within(panel).getByText('Book venue')).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: /Mark "Book venue" as done/ }));
    expect(within(panel).getByText('1/2')).toBeInTheDocument();
  });
});

describe('Planner error handling', () => {
  it('blocks saving without a title', async () => {
    const user = userEvent.setup();
    await renderApp();

    const dialog = await openEditor(user);
    await save(user);

    expect(within(dialog).getByText('Add a title.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(storedTasks()).toHaveLength(0);
  });

  it('starts empty instead of crashing on unreadable storage', async () => {
    window.localStorage.setItem(STORAGE_KEY, '{ not json');
    await renderApp();

    expect(screen.getByText('Nothing for this day.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add task' })).toBeInTheDocument();
  });

  it('renders a script-like title as text, not markup', async () => {
    const user = userEvent.setup();
    await renderApp();

    const payload = '<img src=x onerror="window.__xss=1">';
    const dialog = await openEditor(user);
    await user.type(within(dialog).getByLabelText('Title'), payload);
    await save(user);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getAllByText(payload).length).toBeGreaterThan(0);
    expect(document.querySelector('img')).toBeNull();
    expect((window as unknown as { __xss?: number }).__xss).toBeUndefined();
  });
});
