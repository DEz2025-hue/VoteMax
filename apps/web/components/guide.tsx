'use client';

import { Button } from './ui';
import type { Guide, GuideSection, GuideStep, GuideTarget, GuideWho } from '../lib/guide';
import './guide.css';

const WHO_LABEL: Record<GuideWho, string> = { owner: 'Owner', auditor: 'Auditors', automatic: 'Automatic' };

/** The full checklist for the Overview page. It ticks itself from the real election state. */
export function GetStartedCard({ guide, electionName, onGo }: {
  guide: Guide;
  electionName?: string;
  onGo: (target: GuideTarget) => void;
}) {
  const total = guide.steps.length;
  const pct = Math.round((guide.doneCount / total) * 100);
  const finished = guide.current === null;

  return (
    <section className="guide" aria-label="Get started">
      <header className="guide-head">
        <div>
          <h2>{finished ? 'All done' : 'Get started'}</h2>
          <p className="muted small">
            {finished
              ? `${electionName ?? 'This election'} is finished and its results are published.`
              : `${electionName ? `${electionName}: ` : ''}${guide.doneCount} of ${total} steps done. Each step ticks itself when it is finished.`}
          </p>
        </div>
        <div className="guide-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Progress">
          <span style={{ width: `${pct}%` }} />
        </div>
      </header>
      <ol className="guide-steps">
        {guide.steps.map((s, i) => (
          <GuideRow key={s.id} step={s} index={i + 1} isCurrent={guide.current?.id === s.id} mine={guide.mine} waitingOn={guide.waitingOn} onGo={onGo} />
        ))}
      </ol>
    </section>
  );
}

function GuideRow({ step, index, isCurrent, mine, waitingOn, onGo }: {
  step: GuideStep; index: number; isCurrent: boolean; mine: boolean; waitingOn: string | null; onGo: (t: GuideTarget) => void;
}) {
  const state = step.done ? 'done' : isCurrent ? 'current' : 'later';
  return (
    <li className={`guide-step ${state}`} aria-current={isCurrent ? 'step' : undefined}>
      <span className="guide-num" aria-hidden="true">{step.done ? 'Done' : index}</span>
      <div className="guide-body">
        <div className="guide-title">
          <strong>{step.title}</strong>
          <span className="guide-who">{WHO_LABEL[step.who]}</span>
        </div>
        {isCurrent && (
          <>
            <p className="guide-why">{step.why}</p>
            {step.detail && <p className="guide-detail">{step.detail}</p>}
            {mine
              ? <Button size="sm" onClick={() => onGo(step.target)}>{step.button}</Button>
              : <p className="guide-wait">{waitingOn}</p>}
          </>
        )}
      </div>
    </li>
  );
}

/** A slim "what to do next" strip shown at the top of the election sections. */
export function NextStepStrip({ guide, section, onGo }: {
  guide: Guide;
  section: GuideSection;
  onGo: (target: GuideTarget) => void;
}) {
  const s = guide.current;
  if (!s) return null;
  const here = s.target.section === section;
  return (
    <div className="guide-strip" role="note">
      <div className="guide-strip-text">
        <span className="guide-strip-label">Next step</span>
        <strong>{s.title}</strong>
        <span className="muted">
          {guide.mine ? (s.detail ?? s.why) : (guide.waitingOn ?? '')}
        </span>
      </div>
      {guide.mine && !here && <Button size="sm" variant="secondary" onClick={() => onGo(s.target)}>{s.button}</Button>}
      {guide.mine && here && <span className="small muted">You are in the right place.</span>}
    </div>
  );
}
