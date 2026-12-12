/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MarathonGameplay } from '../../components/challenge/MarathonGameplay';

let mockAppDate = '2026-12-03';

vi.mock('../../context/AppContext', () => ({
    useApp: () => ({
        date: mockAppDate,
    }),
}));

vi.mock('../../context/ChallengeContext', () => ({
    useChallengeContext: () => ({
        participants: [],
        setPreviewParticipant: vi.fn(),
        setPreviewMarathonGameIndex: vi.fn(),
    }),
}));

vi.mock('../../components/challenge/RegularGameplay', () => ({
    RegularGameplay: ({ gameIndex, onBack }: { gameIndex: number; onBack: () => void }) => (
        <div data-testid="regular-gameplay">
            <span>Playing Game #{gameIndex + 1}</span>
            <button onClick={onBack}>Back</button>
        </div>
    ),
}));

function makeBotMarathonChallenge(overrides: Record<string, any> = {}) {
    // 3 days x 2 games per day = 6 games total
    // Day 1: idx 0, 1 | Day 2: idx 2, 3 | Day 3: idx 4, 5
    const games = [
        { length: 3, word: 'CAT' },
        { length: 4, word: 'DOGS' },
        { length: 3, word: 'BAT' },
        { length: 4, word: 'FROG' },
        { length: 3, word: 'SUN' },
        { length: 4, word: 'MOON' },
    ];
    return {
        id: 'marathon-1',
        word_length: 1,
        is_bot_marathon: true,
        marathon_force_order: true,
        is_shapeshifter: false,
        is_sentence: false,
        mode: 'ASYNC',
        target_word: JSON.stringify(games),
        salt: '',
        created_at: '2026-12-01T08:00:00Z',
        expires_at: '2026-12-04T22:59:59Z', // 3 calendar days in Africa/Lagos
        ...overrides,
    };
}

function makeParticipation(finishedIndices: number[]) {
    return {
        id: 'part-1',
        user_id: 'user-1',
        score: finishedIndices.length * 100,
        marathon_progress: finishedIndices.map((idx) => ({
            game_index: idx,
            status: 'completed',
            attempts: 3,
        })),
    };
}

describe('MarathonGameplay day progression', () => {
    beforeEach(() => {
        mockAppDate = '2026-12-03'; // Day 3 (Days 1, 2, 3 are all unlocked)
    });

    it('auto-advances from Day 2 to Day 3 when finishing the last game of Day 2 and Day 3 is available', () => {
        const challenge = makeBotMarathonChallenge();
        const triggerToast = vi.fn();
        const submitChallengeResult = vi.fn().mockResolvedValue(true);
        const onFinish = vi.fn();

        // Day 1 (0, 1) done; Day 2 has idx 2 done, idx 3 still unplayed; Day 3 (4, 5) unlocked & unplayed
        const { rerender } = render(
            <MarathonGameplay
                challenge={challenge}
                participation={makeParticipation([0, 1, 2])}
                triggerToast={triggerToast}
                submitChallengeResult={submitChallengeResult}
                onFinish={onFinish}
            />
        );

        // Initially lands on Day 2 with Game #4 as Next Playable Game
        expect(screen.getByText('Next Playable Game')).toBeInTheDocument();
        expect(screen.getByText('Game #4 (4L)')).toBeInTheDocument();

        // Simulate finishing Game #4 (last game of Day 2)
        rerender(
            <MarathonGameplay
                challenge={challenge}
                participation={makeParticipation([0, 1, 2, 3])}
                triggerToast={triggerToast}
                submitChallengeResult={submitChallengeResult}
                onFinish={onFinish}
            />
        );

        // Should automatically move to Day 3 and feature Game #5 as Next Playable Game
        expect(screen.getByText('Next Playable Game')).toBeInTheDocument();
        expect(screen.getByText('Game #5 (3L)')).toBeInTheDocument();
        expect(screen.getByText('Game #6 (4L)')).toBeInTheDocument();
    });

    it('stays on Day 2 when Day 2 finishes and Day 3 is still locked', () => {
        mockAppDate = '2026-12-02'; // Day 2 (Day 3 is locked)
        const challenge = makeBotMarathonChallenge();

        const { rerender } = render(
            <MarathonGameplay
                challenge={challenge}
                participation={makeParticipation([0, 1, 2])}
                triggerToast={vi.fn()}
                submitChallengeResult={vi.fn().mockResolvedValue(true)}
                onFinish={vi.fn()}
            />
        );

        expect(screen.getByText('Game #4 (4L)')).toBeInTheDocument();

        // Finish last game of Day 2 while Day 3 is locked
        rerender(
            <MarathonGameplay
                challenge={challenge}
                participation={makeParticipation([0, 1, 2, 3])}
                triggerToast={vi.fn()}
                submitChallengeResult={vi.fn().mockResolvedValue(true)}
                onFinish={vi.fn()}
            />
        );

        // Should stay on Day 2 (showing Day 2's completed games) and NOT show Next Playable Game
        expect(screen.queryByText(/Next Playable Game/i)).not.toBeInTheDocument();
        expect(screen.getByText('Game #3 (3L)')).toBeInTheDocument();
        expect(screen.getByText('Game #4 (4L)')).toBeInTheDocument();
    });

    it('lets the user manually browse completed Day 2 while still surfacing Next Playable Game for Day 3', () => {
        const challenge = makeBotMarathonChallenge();

        render(
            <MarathonGameplay
                challenge={challenge}
                participation={makeParticipation([0, 1, 2, 3])}
                triggerToast={vi.fn()}
                submitChallengeResult={vi.fn().mockResolvedValue(true)}
                onFinish={vi.fn()}
            />
        );

        // Initially on Day 3
        expect(screen.getByText('Game #5 (3L)')).toBeInTheDocument();

        // Manually click Day 2 tab to view past results
        fireEvent.click(screen.getByRole('button', { name: /Day 2/i }));

        // Should remain on Day 2 showing Day 2's completed games
        expect(screen.getByText('Game #3 (3L)')).toBeInTheDocument();
        expect(screen.getByText('Game #4 (4L)')).toBeInTheDocument();
        // And surface the Day 3 Next Playable Game banner so the user can jump straight to Day 3
        expect(screen.getByText('Next Playable Game • Day 3')).toBeInTheDocument();
        expect(screen.getByText('Day 3 • Game #5 (3L)')).toBeInTheDocument();

        // Clicking Play on the cross-day Next Playable Game launches Game #5 and switches tab to Day 3
        fireEvent.click(screen.getByRole('button', { name: /^Play$/i }));
        expect(screen.getByTestId('regular-gameplay')).toHaveTextContent('Playing Game #5');

        // Returning back lands on Day 3
        fireEvent.click(screen.getByRole('button', { name: 'Back' }));
        expect(screen.getByText('Next Playable Game')).toBeInTheDocument();
        expect(screen.getByText('Game #5 (3L)')).toBeInTheDocument();
    });

    it('auto-advances from completed Day 2 to Day 3 when Day 3 unlocks on date rollover', () => {
        mockAppDate = '2026-12-02'; // Day 2
        const challenge = makeBotMarathonChallenge();
        const participation = makeParticipation([0, 1, 2, 3]); // Days 1 & 2 finished

        const { rerender } = render(
            <MarathonGameplay
                challenge={challenge}
                participation={participation}
                triggerToast={vi.fn()}
                submitChallengeResult={vi.fn().mockResolvedValue(true)}
                onFinish={vi.fn()}
            />
        );

        expect(screen.queryByText(/Next Playable Game/i)).not.toBeInTheDocument();

        // Midnight rollover -> Day 3 unlocks
        mockAppDate = '2026-12-03';
        rerender(
            <MarathonGameplay
                challenge={challenge}
                participation={participation}
                triggerToast={vi.fn()}
                submitChallengeResult={vi.fn().mockResolvedValue(true)}
                onFinish={vi.fn()}
            />
        );

        expect(screen.getByText('Next Playable Game')).toBeInTheDocument();
        expect(screen.getByText('Game #5 (3L)')).toBeInTheDocument();
    });
});
