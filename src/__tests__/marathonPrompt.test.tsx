import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AnnouncementModal } from '../components/AnnouncementModal';
import { NewGrid } from '../components/NewGrid';
import { computeMarathonGamesState } from '../utils/marathon';
import { useChallengeStore } from '../store/useChallengeStore';

vi.mock('../context/AppContext', () => ({
  useApp: () => ({
    stats: { currentStreak: 4, maxStreak: 8, isFrozen: false },
    triggerToast: vi.fn(),
    date: '2026-12-20',
    profile: { id: 'u-1', username: 'alice' },
  }),
}));

vi.mock('../hooks/useResponsive', () => ({
  useIsResponsive: () => ({
    isDesktop: true,
    isDesktopShell: true,
    isWideDesktop: true,
    isSmall: false,
    isSuperTiny: false,
  }),
}));

const sampleChallenge = {
  id: 'marathon-1',
  title: 'Daily Marathon',
  word_length: 1,
  is_bot_marathon: true,
  marathon_force_order: true,
  created_at: '2026-12-20T00:00:00Z',
  expires_at: '2026-12-20T22:59:59Z',
  target_word: JSON.stringify([
    { length: 4, word: 'WORD' },
    { length: 5, word: 'SLATE' },
    { length: 6, word: 'PLANET' },
    { length: 7, word: 'JOURNEY' },
  ]),
  participants: [{ id: 'p-other', user_id: 'u-2', score: 900 }],
};

const sampleParticipation = {
  id: 'p-1',
  challenge_id: 'marathon-1',
  user_id: 'u-1',
  status: 'playing',
  score: 850,
  marathon_progress: [
    { game_index: 0, word_length: 4, status: 'completed', attempts: 3, score: 850 },
  ],
};

describe('Interactive non-blocking Marathon prompt & direct launch', () => {
  beforeEach(() => {
    useChallengeStore.getState().returnToHomeLobby();
  });

  it('renders non-blocking Join Now card when unjoined and morphs into Next Games grid after joining', () => {
    const onJoinChallenge = vi.fn().mockResolvedValue(sampleParticipation);
    const onLaunchMarathonGame = vi.fn();

    const { rerender } = render(
      <AnnouncementModal
        isOpen={true}
        onClose={vi.fn()}
        announcement={null}
        activePoll={null}
        marathonChallenge={{ ...sampleChallenge, challenge: sampleChallenge }}
        hasJoinedChallenge={false}
        onJoinChallenge={onJoinChallenge}
        onLaunchMarathonGame={onLaunchMarathonGame}
      />,
    );

    // Non-blocking: no modal dialog backdrop
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Daily Marathon quick play' })).toBeInTheDocument();

    // Click Join Now inline
    fireEvent.click(screen.getByRole('button', { name: /join now/i }));
    expect(onJoinChallenge).toHaveBeenCalledTimes(1);

    // Morph to joined Next Games grid
    rerender(
      <AnnouncementModal
        isOpen={true}
        onClose={vi.fn()}
        announcement={null}
        activePoll={null}
        marathonChallenge={{ ...sampleChallenge, challenge: sampleChallenge }}
        marathonParticipation={sampleParticipation}
        hasJoinedChallenge={true}
        onJoinChallenge={onJoinChallenge}
        onLaunchMarathonGame={onLaunchMarathonGame}
      />,
    );

    // Game 1 (4L) is completed, Game 2 (5L) is Next & playable, Game 3 (6L) is locked by force_order
    expect(screen.getByLabelText('Game 1 completed')).toBeDisabled();
    const game2Btn = screen.getByLabelText('Play Game 2 (5 letters)');
    expect(game2Btn).not.toBeDisabled();
    expect(screen.getByLabelText('Game 3 locked')).toBeDisabled();

    // Clicking Game 2 immediately invokes direct launch with exact index 1
    fireEvent.click(game2Btn);
    expect(onLaunchMarathonGame).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'marathon-1' }),
      sampleParticipation,
      1,
    );
  });

  it('supports minimizing to a slim pill and expanding back without dismissing', () => {
    render(
      <AnnouncementModal
        isOpen={true}
        onClose={vi.fn()}
        announcement={null}
        activePoll={null}
        marathonChallenge={{ ...sampleChallenge, challenge: sampleChallenge }}
        marathonParticipation={sampleParticipation}
        hasJoinedChallenge={true}
      />,
    );

    fireEvent.click(screen.getByLabelText('Minimize marathon prompt'));
    expect(screen.getByLabelText('Expand Daily Marathon')).toBeInTheDocument();
    expect(screen.queryByLabelText('Play Game 2 (5 letters)')).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Expand Daily Marathon'));
    expect(screen.getByLabelText('Play Game 2 (5 letters)')).toBeInTheDocument();
  });

  it('computeMarathonGamesState reports hasUnlockedUnplayed=false when all unlocked games are done', () => {
    const state = computeMarathonGamesState(
      sampleChallenge,
      [
        { game_index: 0, status: 'completed', attempts: 3 },
        { game_index: 1, status: 'completed', attempts: 4 },
        { game_index: 2, status: 'completed', attempts: 5 },
        { game_index: 3, status: 'timed_out', attempts: 6 },
      ],
      '2026-12-20',
    );

    expect(state.hasUnlockedUnplayed).toBe(false);
    expect(state.globalNextUp).toBeNull();
  });

  it('useChallengeStore.launchMarathonGame seeds challenge, participation, isPlaying, and pendingMarathonGameIndex', () => {
    useChallengeStore.getState().launchMarathonGame({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      challenge: sampleChallenge as any,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      participation: sampleParticipation as any,
      gameIndex: 1,
    });

    const store = useChallengeStore.getState();
    expect(store.selectedChallenge?.id).toBe('marathon-1');
    expect(store.myParticipation?.id).toBe('p-1');
    expect(store.isPlaying).toBe(true);
    expect(store.pendingMarathonGameIndex).toBe(1);
  });

  it('NewGrid in 5L Challenge mode renders ? rules button, respects Word Lookup toggle, and supports Zap starters', () => {
    const onToggleStarters = vi.fn();
    const { rerender } = render(
      <NewGrid
        wordLength={5}
        maxAttempts={6}
        guesses={[]}
        currentGuess=""
        gameplayType="challenge"
        canShowWordLookup={true}
        onOpenWordLookup={vi.fn()}
        canShowStartersToggle={true}
        isStartersVisible={true}
        onToggleStarters={onToggleStarters}
      />,
    );

    expect(screen.getByLabelText('Rules & Controls')).toBeInTheDocument();
    expect(screen.getByLabelText('Word Lookup')).toBeInTheDocument();
    expect(screen.getByLabelText('Hide starter words')).toBeInTheDocument();

    // Respects disable_word_lookup (canShowWordLookup = false)
    rerender(
      <NewGrid
        wordLength={5}
        maxAttempts={6}
        guesses={[]}
        currentGuess=""
        gameplayType="challenge"
        canShowWordLookup={false}
        onOpenWordLookup={vi.fn()}
      />,
    );

    expect(screen.getByLabelText('Rules & Controls')).toBeInTheDocument();
    expect(screen.queryByLabelText('Word Lookup')).not.toBeInTheDocument();
  });
});
