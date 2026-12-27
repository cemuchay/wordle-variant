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
  getCachedStartersSync: () => ['SLATE', 'CRANE', 'AUDIO'],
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

  it('uses split left/right side rails on very short mobile viewports (e.g. iPhone 4 320x480) for 5L words', () => {
    const onOpenWordLookup = vi.fn();
    const onHint = vi.fn();

    render(
      <NewGrid
        wordLength={5}
        maxAttempts={6}
        guesses={[]}
        currentGuess=""
        maxGridWidth={290}
        maxGridHeight={185}
        onHint={onHint}
        canShowHint={true}
        isHintLocked={false}
        onOpenWordLookup={onOpenWordLookup}
        canShowWordLookup={true}
        canShowStartersToggle={true}
        isStartersVisible={false}
        onToggleStarters={vi.fn()}
        onToggleRules={vi.fn()}
        gameplayType="regular"
      />,
    );

    const leftRail = screen.getByTestId('grid-toolbar-left-rail');
    const rightRail = screen.getByTestId('grid-toolbar-right-rail');
    expect(leftRail).toBeInTheDocument();
    expect(rightRail).toBeInTheDocument();

    // Left rail has Streak, 5L badge, and Help
    expect(leftRail).toContainElement(screen.getByLabelText('Frozen streak 7'));
    expect(leftRail).toContainElement(screen.getByLabelText('5 letters'));
    expect(leftRail).toContainElement(screen.getByLabelText('Rules & Controls'));

    // Right rail has Zap, Hint, Word Lookup, Previous Words
    expect(rightRail).toContainElement(screen.getByLabelText('Show starter words'));
    expect(rightRail).toContainElement(screen.getByLabelText('Hint'));
    expect(rightRail).toContainElement(screen.getByLabelText('Word Lookup'));
    expect(rightRail).toContainElement(screen.getByLabelText('Previous Words'));

    fireEvent.click(screen.getByLabelText('Word Lookup'));
    expect(onOpenWordLookup).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByLabelText('Hint'));
    expect(onHint).toHaveBeenCalledTimes(1);
  });

  it('keeps top toolbar on normal mobile heights (e.g. iPhone SE) and falls back to top toolbar for wide 8L words on 320px', () => {
    const { rerender } = render(
      <NewGrid
        wordLength={5}
        maxAttempts={6}
        guesses={[]}
        currentGuess=""
        maxGridWidth={350}
        maxGridHeight={340}
        gameplayType="regular"
      />,
    );

    expect(screen.queryByTestId('grid-toolbar-left-rail')).not.toBeInTheDocument();
    expect(screen.queryByTestId('grid-toolbar-right-rail')).not.toBeInTheDocument();

    // Non-PWA iOS Safari (e.g. iPhone SE with top/bottom bars -> ~265px grid height, 345px width) -> uses side rails
    rerender(
      <NewGrid
        wordLength={5}
        maxAttempts={6}
        guesses={[]}
        currentGuess=""
        maxGridWidth={345}
        maxGridHeight={265}
        gameplayType="regular"
      />,
    );

    expect(screen.getByTestId('grid-toolbar-left-rail')).toBeInTheDocument();
    expect(screen.getByTestId('grid-toolbar-right-rail')).toBeInTheDocument();

    // Very short height, but 8L word needs full width on 320px -> falls back to top bar
    rerender(
      <NewGrid
        wordLength={8}
        maxAttempts={6}
        guesses={[]}
        currentGuess=""
        maxGridWidth={290}
        maxGridHeight={185}
        gameplayType="regular"
      />,
    );

    expect(screen.queryByTestId('grid-toolbar-left-rail')).not.toBeInTheDocument();
    expect(screen.queryByTestId('grid-toolbar-right-rail')).not.toBeInTheDocument();
    expect(screen.getByLabelText('8 letters')).toBeInTheDocument();
  });
});
