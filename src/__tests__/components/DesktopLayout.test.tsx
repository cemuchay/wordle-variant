import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRef } from 'react';
import { DesktopSidebar } from '../../components/layout/DesktopSidebar';
import { DesktopSidePanel } from '../../components/layout/game/DesktopSidePanel';
import { DesktopGameLayout } from '../../components/layout/game/DesktopGameLayout';

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'u-1', email: 'alice@example.com', user_metadata: { username: 'alice' } },
    signOut: vi.fn(),
  }),
}));

vi.mock('../../context/AppContext', () => ({
  useApp: () => ({
    stats: { currentStreak: 9, maxStreak: 15, gamesPlayed: 20, gamesWon: 18, isFrozen: false },
    onlineUsers: [
      { id: 'u-1', username: 'alice', avatar_url: '' },
      { id: 'u-2', username: 'bob', avatar_url: '' },
    ],
    profile: { id: 'u-1', username: 'alice' },
    date: '2026-12-20',
    triggerToast: vi.fn(),
  }),
}));

vi.mock('../../hooks/useResponsive', () => ({
  useIsResponsive: () => ({
    isDesktop: true,
    isDesktopShell: true,
    isWideDesktop: true,
    isSmall: false,
    isSuperTiny: false,
  }),
}));

vi.mock('../../services/popularStartersService', () => ({
  getInitialStartersSync: () => ['ROADIE', 'SLATER', 'PRAISE'],
  fetchPopularStarters: vi.fn().mockResolvedValue(['ROADIE', 'SLATER', 'PRAISE']),
}));

vi.mock('../../data/words', () => ({
  loadWordLists: vi.fn().mockResolvedValue({
    official: ['SLATER', 'SLATED', 'SLATES', 'PLANET', 'PRAISE', 'ROADIE'],
    valid: new Set(['SLATER', 'SLATED', 'SLATES', 'PLANET', 'PRAISE', 'ROADIE']),
  }),
}));

vi.mock('../../components/postgame/MiniLeaderboardSnapshot', () => ({
  MiniLeaderboardSnapshot: () => <div data-testid="mini-leaderboard">Leaderboard Snapshot</div>,
}));

describe('Desktop redesign components', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('DesktopSidebar renders primary nav, badges, modes, tools, and online count', () => {
    const queryClient = new QueryClient();
    const onNavigate = vi.fn();

    render(
      <QueryClientProvider client={queryClient}>
        <DesktopSidebar
          activeItem="play"
          onNavigate={onNavigate}
          challengeUnreadCount={2}
          chatUnreadCount={6}
          wordupUnreadCount={1}
          userId="u-1"
          collapsed={false}
        />
      </QueryClientProvider>,
    );

    expect(screen.getByText('Play')).toBeInTheDocument();
    expect(screen.getByText('Chat')).toBeInTheDocument();
    expect(screen.getByText('6')).toBeInTheDocument();
    expect(screen.getByText('Archive')).toBeInTheDocument();
    expect(screen.getByText('Daily Event')).toBeInTheDocument();
    expect(screen.getByText('Guest Daily')).toBeInTheDocument();
    expect(screen.getByText('Previous Words')).toBeInTheDocument();
    expect(screen.getByText('1 online')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Leaderboard'));
    expect(onNavigate).toHaveBeenCalledWith('leaderboard');
  });

  it('DesktopSidePanel keeps Word Lookup collapsed by default, expands on click, and switches to Live tab', async () => {
    const onSelectWord = vi.fn();
    const onSetLookupExpanded = vi.fn();
    const onChangeTab = vi.fn();
    const onCollapsePanel = vi.fn();

    const { rerender } = render(
      <DesktopSidePanel
        wordLength={6}
        maxAttempts={6}
        guesses={[]}
        currentGuess=""
        hintRecord={null}
        date="2026-12-20"
        isGameOver={false}
        canShowWordLookup={true}
        shouldGlowLookup={false}
        isLookupExpanded={false}
        onSetLookupExpanded={onSetLookupExpanded}
        onSelectWord={onSelectWord}
        showStarterCard={true}
        canRestoreStarters={false}
        onDismissStarters={vi.fn()}
        onRestoreStarters={vi.fn()}
        onCollapsePanel={onCollapsePanel}
        activeTab="tools"
        onChangeTab={onChangeTab}
      />,
    );

    // Docked starters visible; lookup collapsed by default
    expect(screen.getByText('Try a starter')).toBeInTheDocument();
    expect(screen.getByText('ROADIE')).toBeInTheDocument();
    expect(screen.getByText('Browse matching words A–Z')).toBeInTheDocument();
    expect(screen.queryByLabelText('Filter matching words')).not.toBeInTheDocument();

    // Expand lookup
    fireEvent.click(screen.getByText('Browse matching words A–Z'));
    expect(onSetLookupExpanded).toHaveBeenCalledWith(true);

    rerender(
      <DesktopSidePanel
        wordLength={6}
        maxAttempts={6}
        guesses={[]}
        currentGuess=""
        hintRecord={null}
        date="2026-12-20"
        isGameOver={false}
        canShowWordLookup={true}
        shouldGlowLookup={false}
        isLookupExpanded={true}
        onSetLookupExpanded={onSetLookupExpanded}
        onSelectWord={onSelectWord}
        showStarterCard={false}
        canRestoreStarters={false}
        onDismissStarters={vi.fn()}
        onRestoreStarters={vi.fn()}
        onCollapsePanel={onCollapsePanel}
        activeTab="tools"
        onChangeTab={onChangeTab}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('PLANET')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('PLANET'));
    expect(onSelectWord).toHaveBeenCalledWith('PLANET');

    // Focus mode collapse
    fireEvent.click(screen.getByLabelText('Hide side panel'));
    expect(onCollapsePanel).toHaveBeenCalledTimes(1);

    // Live tab
    fireEvent.click(screen.getByRole('tab', { name: /live/i }));
    expect(onChangeTab).toHaveBeenCalledWith('live');
  });

  it('DesktopGameLayout collapses QWERTY keyboard to compact A-Z letter bar and restores it', () => {
    const onChar = vi.fn();

    render(
      <DesktopGameLayout
        wordLength={6}
        maxAttempts={6}
        guesses={[]}
        currentGuess=""
        letterStatuses={{ A: 'correct', Z: 'absent' }}
        keyboardStatuses={{ A: 'correct', Z: 'absent' }}
        hintRecord={null}
        isGameOver={false}
        gameplayType="regular"
        hideKeyboard={false}
        isBoardCollapsed={false}
        gridDimensions={{ maxWidth: 600, maxHeight: 520 }}
        showHelp={false}
        date="2026-12-20"
        onChar={onChar}
        onDelete={vi.fn()}
        onEnter={vi.fn()}
        onToggleRules={vi.fn()}
        onToggleBoardCollapse={vi.fn()}
        isInspectorOpen={false}
        onSetInspectorOpen={vi.fn()}
        containerRef={createRef()}
        keyboardRef={createRef()}
      />,
    );

    // Collapse to compact letter strip
    fireEvent.click(screen.getByLabelText('Collapse on-screen keyboard to compact letter bar'));
    expect(screen.getByLabelText('Show on-screen keyboard')).toBeInTheDocument();

    // Clicking a letter chip still fires onChar
    fireEvent.click(screen.getByRole('button', { name: 'A' }));
    expect(onChar).toHaveBeenCalledWith('A');

    // Focus Mode Panel reopen button is present when inspector is closed
    expect(screen.getByLabelText('Show side panel')).toBeInTheDocument();

    // Expand back to full QWERTY
    fireEvent.click(screen.getByLabelText('Show on-screen keyboard'));
    expect(screen.getByLabelText('Collapse on-screen keyboard to compact letter bar')).toBeInTheDocument();
  });
});
