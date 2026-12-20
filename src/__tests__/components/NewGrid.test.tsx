import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { useState } from 'react';
import { NewGrid } from '../../components/NewGrid';
import { PopularStartersNudge } from '../../components/game/PopularStartersNudge';

vi.mock('../../context/AppContext', () => ({
  useApp: () => ({
    stats: { currentStreak: 7, maxStreak: 14, isFrozen: true },
    triggerToast: vi.fn(),
    date: '2026-12-19',
    profile: { id: 'user-1', username: 'alice' },
  }),
}));

vi.mock('../../hooks/useResponsive', () => ({
  useIsResponsive: () => ({ isDesktop: false, isSuperTiny: false }),
}));

vi.mock('../../services/popularStartersService', () => ({
  getInitialStartersSync: () => ['SLATE', 'CRANE', 'AUDIO'],
  fetchPopularStarters: vi.fn().mockResolvedValue(['SLATE', 'CRANE', 'AUDIO']),
}));

describe('NewGrid unified minimal top toolbar', () => {
  it('renders minimal frozen streak pill, length pill, lookup button, and unified ? popover', () => {
    const onOpenWordLookup = vi.fn();
    const onClearRow = vi.fn();

    render(
      <NewGrid
        wordLength={6}
        maxAttempts={6}
        guesses={[]}
        currentGuess="SL"
        onClearRow={onClearRow}
        onHint={vi.fn()}
        canShowHint={true}
        isHintLocked={true}
        onOpenWordLookup={onOpenWordLookup}
        canShowWordLookup={true}
        shouldGlowLookup={true}
        gameplayType="regular"
      />,
    );

    // Minimal pills (Apple style: number + length only, no verbose text)
    expect(screen.getByLabelText('Frozen streak 7')).toBeInTheDocument();
    expect(screen.getByLabelText('6 letters')).toHaveTextContent('6L');

    // Clear row button appears when currentGuess has characters
    const clearBtn = screen.getByLabelText('Clear row');
    fireEvent.click(clearBtn);
    expect(onClearRow).toHaveBeenCalledTimes(1);

    // Word Lookup button works
    const lookupBtn = screen.getByLabelText('Word Lookup');
    fireEvent.click(lookupBtn);
    expect(onOpenWordLookup).toHaveBeenCalledTimes(1);

    // Unified ? popover combines Quick Rules + 6L+ Editing Controls
    const helpBtn = screen.getByLabelText('Rules & Controls');
    fireEvent.click(helpBtn);
    expect(screen.getByText('How to Play')).toBeInTheDocument();
    expect(screen.getByText('Editing Controls')).toBeInTheDocument();
  });

  it('hides Clear row button when currentGuess is empty', () => {
    render(
      <NewGrid
        wordLength={5}
        maxAttempts={6}
        guesses={[]}
        currentGuess=""
        onClearRow={vi.fn()}
        gameplayType="regular"
      />,
    );

    expect(screen.queryByLabelText('Clear row')).not.toBeInTheDocument();
  });

  it('shows starter nudge by default, allows dismissing via X, and restores via Zap toolbar icon before play starts', () => {
    const onSelectStarter = vi.fn();

    const Harness = () => {
      const [dismissed, setDismissed] = useState(false);
      const visible = !dismissed;
      return (
        <NewGrid
          wordLength={5}
          maxAttempts={6}
          guesses={[]}
          currentGuess=""
          gameplayType="regular"
          canShowStartersToggle={true}
          isStartersVisible={visible}
          onToggleStarters={() => setDismissed((prev) => !prev)}
          emptyGridOverlay={
            <PopularStartersNudge
              wordLength={5}
              date="2026-12-19"
              visible={visible}
              onSelectStarter={onSelectStarter}
              onDismiss={() => setDismissed(true)}
            />
          }
        />
      );
    };

    render(<Harness />);

    // Shown by default
    expect(screen.getByText('Try a starter')).toBeInTheDocument();
    expect(screen.getByText('SLATE')).toBeInTheDocument();
    expect(screen.getByLabelText('Hide starter words')).toHaveAttribute('aria-pressed', 'true');

    // Dismiss via X button
    fireEvent.click(screen.getByLabelText('Dismiss starter words'));
    expect(screen.queryByText('Try a starter')).not.toBeInTheDocument();

    // Bring it back via Zap toolbar button
    const zapBtn = screen.getByLabelText('Show starter words');
    expect(zapBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(zapBtn);
    expect(screen.getByText('Try a starter')).toBeInTheDocument();
    expect(screen.getByText('CRANE')).toBeInTheDocument();
  });

  it('hides Zap starter toggle once player has submitted a guess or started typing', () => {
    const { rerender } = render(
      <NewGrid
        wordLength={5}
        maxAttempts={6}
        guesses={[
          [
            { letter: 'S', status: 'absent' },
            { letter: 'L', status: 'absent' },
            { letter: 'A', status: 'present' },
            { letter: 'T', status: 'absent' },
            { letter: 'E', status: 'correct' },
          ],
        ]}
        currentGuess=""
        gameplayType="regular"
        canShowStartersToggle={true}
        isStartersVisible={false}
        onToggleStarters={vi.fn()}
      />,
    );

    expect(screen.queryByLabelText('Show starter words')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Hide starter words')).not.toBeInTheDocument();

    rerender(
      <NewGrid
        wordLength={5}
        maxAttempts={6}
        guesses={[]}
        currentGuess="S"
        gameplayType="regular"
        canShowStartersToggle={true}
        isStartersVisible={false}
        onToggleStarters={vi.fn()}
      />,
    );

    expect(screen.queryByLabelText('Show starter words')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Hide starter words')).not.toBeInTheDocument();
  });
});
