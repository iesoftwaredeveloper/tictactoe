import { Calendar, CheckCircle2, Flame } from 'lucide-react';
import type { DailyChallenge } from '../engine/dailyChallenge';

interface DailyChallengeCardProps {
  challenge: DailyChallenge;
  completedToday: boolean;
  streak: number;
  onStartChallenge: () => void;
}

export function DailyChallengeCard({
  challenge,
  completedToday,
  streak,
  onStartChallenge,
}: DailyChallengeCardProps) {
  return (
    <section
      className="panel"
      aria-label="Daily Challenge"
      style={{ padding: '12px 16px' }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={16} color="var(--accent)" />
            <strong style={{ fontSize: '0.92rem' }}>
              Daily Challenge: {challenge.title}
            </strong>
            <span
              style={{
                fontSize: '0.75rem',
                color: 'var(--warning)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                fontWeight: 700,
              }}
            >
              <Flame size={13} /> {streak}d streak
            </span>
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {challenge.description} (+{challenge.xpReward} XP)
          </div>
        </div>

        {completedToday ? (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '0.82rem',
              fontWeight: 700,
              color: 'var(--success)',
            }}
          >
            <CheckCircle2 size={16} /> Completed Today
          </span>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            onClick={onStartChallenge}
          >
            Play Challenge
          </button>
        )}
      </div>
    </section>
  );
}
