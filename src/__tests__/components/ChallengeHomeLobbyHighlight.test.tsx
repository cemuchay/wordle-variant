/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ChallengeItem } from '../../components/challenge/ChallengeUIElements';
import { MarathonBanner } from '../../components/common/MarathonBanner';
import { useChallengeStore } from '../../store/useChallengeStore';
import { safeLocalStorage } from '../../utils/storage';

describe('Challenge Home Lobby — Last Visited Highlight & Store Reset', () => {
    beforeEach(() => {
        localStorage.clear();
        useChallengeStore.getState().returnToHomeLobby();
        useChallengeStore.getState().setLastVisitedChallengeId(null);
    });

    it('highlights the last visited ChallengeItem with badge and ring while leaving others unhighlighted', () => {
        const makeItem = (id: string) => ({
            id: `part-${id}`,
            challenge_id: id,
            status: 'playing',
            score: 250,
            attempts: 2,
            challenge: {
                id,
                mode: 'ANYTIME',
                word_length: 5,
                expires_at: '2027-01-01T00:00:00Z',
                created_at: '2026-01-01T00:00:00Z',
                creator: { username: 'alice' },
                participants: [],
            },
        });

        const onSelect = vi.fn();
        render(
            <div>
                <ChallengeItem
                    item={makeItem('c-1')}
                    user={{ id: 'u-1' }}
                    onSelect={onSelect}
                    index={0}
                    isLastVisited={true}
                />
                <ChallengeItem
                    item={makeItem('c-2')}
                    user={{ id: 'u-1' }}
                    onSelect={onSelect}
                    index={1}
                    isLastVisited={false}
                />
            </div>
        );

        const badges = screen.getAllByText('Last Visited');
        expect(badges).toHaveLength(1);

        const buttons = screen.getAllByRole('button');
        expect(buttons[0]).toHaveAttribute('data-last-visited', 'true');
        expect(buttons[1]).not.toHaveAttribute('data-last-visited');

        fireEvent.click(buttons[0]);
        expect(onSelect).toHaveBeenCalledWith('c-1');
    });

    it('highlights the matching Daily Marathon in MarathonBanner when it is the last visited challenge', () => {
        const marathonA = {
            id: 'open-m1',
            challenge_id: 'm-1',
            challenge: {
                id: 'm-1',
                is_bot_marathon: true,
                expires_at: '2027-01-02T00:00:00Z',
                participants: [],
            },
        };
        const marathonB = {
            id: 'open-m2',
            challenge_id: 'm-2',
            challenge: {
                id: 'm-2',
                is_bot_marathon: true,
                expires_at: '2027-01-03T00:00:00Z',
                participants: [],
            },
        };

        render(
            <MarathonBanner
                challenges={[marathonA, marathonB]}
                onClick={vi.fn()}
                lastVisitedChallengeId="m-2"
            />
        );

        expect(screen.getByText('Last Visited')).toBeInTheDocument();
        expect(screen.getByText('2/2')).toBeInTheDocument();
    });

    it('returnToHomeLobby clears selectedChallenge & myParticipation while preserving lastVisitedChallengeId and cache', () => {
        const challenge: any = {
            id: 'chal-99',
            creator_id: 'u-1',
            mode: 'LIVE',
            word_length: 5,
            target_word: 'ABCDE',
            salt: 's',
            max_time: 5,
            expires_at: '2027-01-01T00:00:00Z',
            created_at: '2026-06-01T00:00:00Z',
            participants: [],
        };

        safeLocalStorage.setItem('wordle_challenge_cache_chal-99', JSON.stringify(challenge));
        safeLocalStorage.setItem(
            'wordle_challenge_part_cache_chal-99',
            JSON.stringify({ id: 'p-99', user_id: 'u-1', status: 'playing', score: 100 }),
        );

        useChallengeStore.getState().setSelectedChallenge(challenge);
        useChallengeStore.getState().setIsPlaying(true);
        expect(useChallengeStore.getState().lastVisitedChallengeId).toBe('chal-99');

        useChallengeStore.getState().returnToHomeLobby();

        const state = useChallengeStore.getState();
        expect(state.selectedChallenge).toBeNull();
        expect(state.myParticipation).toBeNull();
        expect(state.isPlaying).toBe(false);
        expect(state.activeTab).toBe('my');
        expect(state.lastVisitedChallengeId).toBe('chal-99');
        // Challenge & participation caches remain warm for 0ms instant open on click
        expect(safeLocalStorage.getItem('wordle_challenge_cache_chal-99')).toBeTruthy();
        expect(safeLocalStorage.getItem('wordle_challenge_part_cache_chal-99')).toBeTruthy();
    });
});
