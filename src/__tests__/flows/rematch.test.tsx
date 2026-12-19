import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { WordUpView } from '../../wordup/WordUpContainer';
import { GameOverView } from '../../wordup/live/components/GameOverView';
import { SubtleTopicNudgePopup } from '../../wordup/unified/components/SubtleTopicNudgePopup';
import { useWordUpStore } from '../../store/useWordUpStore';
import type { TopicCategoryProgress } from '../../wordup/shared/types';
import { seedStore } from '../helpers/seedStore';
import { makeQuestionSet } from '../fixtures/questions';
import { makeLiveMatch } from '../fixtures/matchData';
import { ConfirmationProvider } from '../../context/ConfirmationProvider';

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({ user: { id: 'test-user', user_metadata: { full_name: 'TestPlayer' } } }),
}));

vi.mock('../../context/AppContext', () => ({
  useApp: () => ({
    triggerToast: () => {},
    realtimeStatus: 'connected' as const,
    onlineUsers: [],
    profile: { id: 'test-user', username: 'TestPlayer' },
    allProfiles: [],
  }),
}));

vi.mock('../../wordup/shared/useServerTime', () => ({
  useServerTime: () => ({ getSyncedNow: () => Date.now() }),
}));

vi.mock('../../wordup/shared/useWordUpProfile', () => ({
  useWordUpProfile: () => ({
    userStats: { rating: 600, xp: 0, games_played: 0, games_won: 0, games_lost: 0, games_tied: 0, rank_name: 'Bronze' },
    getRankColor: () => 'text-gray-400',
    updateStats: () => Promise.resolve(),
    fetchUserProfile: () => Promise.resolve(),
  }),
}));

vi.mock('../../wordup/live/hooks/useMatchmaking', () => ({
  useWordUpMatchmaking: () => ({
    startMatchmaking: () => {},
    cancelMatchmaking: () => {},
    countdownSecs: 6,
  }),
}));

vi.mock('../../wordup/live/hooks/useGameEngine.new', () => ({
  useGameEngine: () => {
    const s = useWordUpStore.getState();
    const isGameover = s.view === 'gameover';
    return {
      questions: s.questions,
      currentIdx: s.currentIdx,
      matchData: s.matchData,
      opponentStats: s.opponentStats,
      maxTime: s.maxTime,
      selectedAnswer: s.selectedAnswer,
      revealAnswers: s.revealAnswers,
      handleAnswerSelect: () => {},
      loadAndSubscribeMatch: () => Promise.resolve(),
      startQuestionRound: () => {},
      cleanUpIntervals: () => {},
      state: {
        lastRoundPopup: false,
        phase: 'playing',
        rematchState: isGameover ? 'idle' as const : 'idle' as const,
        rematchCountdown: isGameover ? 5 : 0,
        showRematchButton: isGameover,
      },
      sendRematch: () => {},
      acceptRematch: () => {},
      sendQuickChat: () => {},
      sendSignalUpdate: () => {},
      cleanup: () => {},
      startMatch: () => {},
      matchChannelRef: { current: null },
    };
  },
  getQuestionDuration: () => 10,
}));

beforeEach(() => {
  seedStore();
  localStorage.clear();
  const mock = (globalThis as any).__mockSupabase;
  if (mock) mock.channels.clear();
});

function renderWordUp() {
  return render(
    <ConfirmationProvider>
      <WordUpView />
    </ConfirmationProvider>
  );
}

describe('Rematch flow', () => {
  it('shows rematch button on gameover', () => {
    const match = makeLiveMatch({
      status: 'completed',
      p1_score: 500,
      p2_score: 300,
      p1_answers: [{ question_idx: 0, correct: true, time_taken: 1, points: 100, choice: 'A0' }],
    });
    useWordUpStore.setState({
      view: 'gameover',
      matchId: null,
      role: 'player1',
      matchData: match,
      questions: makeQuestionSet(1),
    });
    renderWordUp();
    expect(screen.getByText('Victory!')).toBeInTheDocument();
  });

  it('shows tie result', () => {
    const match = makeLiveMatch({
      status: 'completed',
      p1_score: 500,
      p2_score: 500,
      p1_answers: [{ question_idx: 0, correct: true, time_taken: 1, points: 100, choice: 'A0' }],
    });
    useWordUpStore.setState({
      view: 'gameover',
      matchId: null,
      role: 'player2',
      matchData: match,
      questions: makeQuestionSet(1),
    });
    renderWordUp();
    expect(screen.getByText('Draw!')).toBeInTheDocument();
  });

  it('shows defeat for player2 when losing', () => {
    const match = makeLiveMatch({
      status: 'completed',
      p1_score: 500,
      p2_score: 200,
      p1_answers: [{ question_idx: 0, correct: true, time_taken: 1, points: 100, choice: 'A0' }],
    });
    useWordUpStore.setState({
      view: 'gameover',
      matchId: null,
      role: 'player2',
      matchData: match,
      questions: makeQuestionSet(1),
    });
    renderWordUp();
    expect(screen.getByText('Defeat')).toBeInTheDocument();
  });

  it('immediately shows loadingRematch screen and blocks clicks when user accepts a rematch', () => {
    const match = makeLiveMatch({
      status: 'completed',
      p1_score: 500,
      p2_score: 300,
    });
    const setView = vi.fn();
    const acceptRematch = vi.fn();

    render(
      <GameOverView
        matchData={match}
        setView={setView}
        role="player1"
        rematchState="received"
        rematchCountdown={8}
        showRematchButton={true}
        sendRematch={vi.fn()}
        acceptRematch={acceptRematch}
      />
    );

    const acceptBtn = screen.getByRole('button', { name: /accept rematch/i });
    fireEvent.click(acceptBtn);

    expect(acceptRematch).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('loading-rematch')).toBeInTheDocument();
    expect(screen.getByText(/starting rematch/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /play again/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /topic lobby/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /home/i })).not.toBeInTheDocument();
  });

  it('immediately shows loadingRematch screen when rematch is accepted by opponent', () => {
    const match = makeLiveMatch({
      status: 'completed',
      p1_score: 500,
      p2_score: 300,
    });

    render(
      <GameOverView
        matchData={match}
        setView={vi.fn()}
        role="player1"
        rematchState="accepted"
        rematchCountdown={0}
        showRematchButton={false}
        sendRematch={vi.fn()}
        acceptRematch={vi.fn()}
      />
    );

    expect(screen.getByTestId('loading-rematch')).toBeInTheDocument();
    expect(screen.getByText(/starting rematch/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /play again/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /home/i })).not.toBeInTheDocument();
  });

  it('renders Rematch and Play Again side-by-side along with top Topic Lobby & Home nav', () => {
    const match = makeLiveMatch({
      status: 'completed',
      category: 'logos',
      p1_score: 112,
      p2_score: 158,
    });
    const sendRematch = vi.fn();
    const setView = vi.fn();

    render(
      <GameOverView
        matchData={match}
        setView={setView}
        role="player1"
        rematchState="idle"
        rematchCountdown={9}
        showRematchButton={true}
        sendRematch={sendRematch}
        acceptRematch={vi.fn()}
      />
    );

    const rematchBtn = screen.getByRole('button', { name: /rematch/i });
    const playAgainBtn = screen.getByRole('button', { name: /play again/i });
    expect(rematchBtn).toBeInTheDocument();
    expect(playAgainBtn).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /topic lobby/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /home/i })).toBeInTheDocument();

    fireEvent.click(rematchBtn);
    expect(sendRematch).toHaveBeenCalledTimes(1);

    fireEvent.click(playAgainBtn);
    expect(setView).toHaveBeenCalledWith('matchmaking');
  });

  it('surfaces a subtle 1-click topic switch on defeat without revealing why', () => {
    const match = makeLiveMatch({
      status: 'completed',
      category: 'chemistry',
      p1_score: 80,
      p2_score: 140,
    });
    const onPlaySuggestedTopic = vi.fn();
    const topicProgressMap: Record<string, TopicCategoryProgress> = {
      flag_bearer: {
        category: 'flag_bearer',
        xp: 1800,
        level: 6,
        monthly_xp: 600,
        monthly_rank: 2,
        games_played: 10,
        games_won: 9,
        games_lost: 1,
        games_tied: 0,
        current_win_streak: 3,
        max_win_streak: 5,
        rating: 1380,
        total_questions: 70,
        correct_questions: 64,
        total_correct_time_ms: 64 * 1900,
      },
    };

    render(
      <GameOverView
        matchData={match}
        setView={vi.fn()}
        role="player1"
        rematchState="idle"
        rematchCountdown={8}
        showRematchButton={true}
        sendRematch={vi.fn()}
        acceptRematch={vi.fn()}
        topicProgressMap={topicProgressMap}
        onPlaySuggestedTopic={onPlaySuggestedTopic}
      />
    );

    const nudgeBtn = screen.getByTestId('gameover-topic-nudge');
    expect(nudgeBtn).toBeInTheDocument();
    expect(nudgeBtn.textContent).toMatch(/flags/i);
    expect(nudgeBtn.textContent).not.toMatch(/%|accuracy|win rate|because/i);

    fireEvent.click(nudgeBtn);
    expect(onPlaySuggestedTopic).toHaveBeenCalledWith('flag_bearer');
  });

  it('renders SubtleTopicNudgePopup after delay and launches match in 1 click', () => {
    vi.useFakeTimers();
    try {
      const onPlayTopic = vi.fn();
      const topicProgressMap: Record<string, TopicCategoryProgress> = {
        logos: {
          category: 'logos',
          xp: 2500,
          level: 8,
          monthly_xp: 900,
          monthly_rank: 1,
          games_played: 12,
          games_won: 10,
          games_lost: 2,
          games_tied: 0,
          current_win_streak: 4,
          max_win_streak: 6,
          rating: 1420,
          total_questions: 84,
          correct_questions: 76,
          total_correct_time_ms: 76 * 1800,
        },
      };

      render(
        <SubtleTopicNudgePopup
          active={true}
          topicProgressMap={topicProgressMap}
          onPlayTopic={onPlayTopic}
          delayMs={500}
          autoHideMs={5000}
        />
      );

      expect(screen.queryByTestId('subtle-topic-nudge-popup')).not.toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(600);
      });

      const popup = screen.getByTestId('subtle-topic-nudge-popup');
      expect(popup).toBeInTheDocument();
      expect(popup.textContent).not.toMatch(/%|accuracy|win rate|because/i);

      const playBtn = screen.getByRole('button', { name: /^play$/i });
      fireEvent.click(playBtn);
      expect(onPlayTopic).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
