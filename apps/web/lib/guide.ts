/**
 * The organization admin's guided path, computed from the real state of the election - so
 * the checklist ticks itself and can never drift out of date. Pure logic, no UI.
 */

export type GuideWho = 'owner' | 'auditor' | 'automatic';
export type GuideSection = 'setup' | 'voters' | 'results';

export interface GuideTarget {
  section: GuideSection;
  /** Setup wizard step to open (1 Details, 2 Ballot, 3 Voters, 4 Review & launch). */
  wizardStep?: number;
  /** Start a fresh election instead of continuing one. */
  startNew?: boolean;
}

export interface GuideStep {
  id: string;
  title: string;
  why: string;
  who: GuideWho;
  done: boolean;
  /** Live detail for the current step, such as "1 of 2 auditors have approved". */
  detail?: string;
  target: GuideTarget;
  button: string;
}

export interface GuideInput {
  /** Can configure elections (organization owner). */
  canConfigure: boolean;
  /** Can verify counts and approve sign-offs (auditor). */
  canVerify: boolean;
  hasElections: boolean;
  election: null | {
    state: string;
    name: string;
    positions: number;
    candidates: number;
    hasWindow: boolean;
    votingOpensAt: string | null;
    votingClosesAt: string | null;
    autoOpen: boolean;
    registerTotal: number;
  };
  invited: boolean;
  tallyApprovals: number;
  certifyApprovals: number;
  counted: boolean;
}

export interface Guide {
  steps: GuideStep[];
  doneCount: number;
  /** First step not finished, whoever it belongs to; null once everything is done. */
  current: GuideStep | null;
  /** Whether the current step is the signed-in person's to do. */
  mine: boolean;
  /** Plain sentence for when the current step belongs to someone else. */
  waitingOn: string | null;
}

const RANK: Record<string, number> = {
  DRAFT: 0, CONFIGURED: 1, REGISTRATION: 2, REGISTER_FROZEN: 3, READY: 4,
  OPEN: 5, SUSPENDED: 5, CLOSED: 6, TALLIED: 7, RECOUNT: 7, VERIFIED: 8,
  CERTIFIED: 9, PUBLISHED: 10, ARCHIVED: 11, CANCELLED: -1,
};
const rank = (state: string | undefined) => (state ? (RANK[state] ?? 0) : -1);

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '');

export function buildGuide(input: GuideInput): Guide {
  const e = input.election;
  const r = rank(e?.state);
  const AUDIT_NEEDED = 2;
  const approvedCount = Math.min(input.tallyApprovals, AUDIT_NEEDED);

  const steps: GuideStep[] = [
    {
      id: 'create', who: 'owner',
      title: e ? 'Create the election and set its voting times' : input.hasElections ? 'Choose an election, or create a new one' : 'Create your first election',
      why: 'Give it a name and choose when voting opens and closes.',
      done: !!e && e.hasWindow,
      target: { section: 'setup', wizardStep: 1, startNew: !e && !input.hasElections },
      button: e ? 'Set the voting times' : input.hasElections ? 'Choose or create' : 'Create election',
    },
    {
      id: 'ballot', who: 'owner',
      title: 'Add the positions and candidates',
      why: 'This is what voters will see on their ballot. Photos are optional.',
      done: !!e && e.positions > 0 && e.candidates > 0,
      detail: e && e.positions > 0 && e.candidates === 0 ? 'You have a position but no candidates yet.' : undefined,
      target: { section: 'setup', wizardStep: 2 },
      button: 'Build the ballot',
    },
    {
      id: 'voters', who: 'owner',
      title: 'Add your voters',
      why: 'Import your voter list from a spreadsheet. Voters need an email or phone to receive their code.',
      done: !!e && e.registerTotal > 0,
      target: { section: 'setup', wizardStep: 3 },
      button: 'Import voters',
    },
    {
      id: 'lock', who: 'owner',
      title: 'Lock the voter register',
      why: 'This seals the list and makes the election ready. Voting then opens by itself at the start time.',
      done: r >= RANK.READY,
      target: { section: 'setup', wizardStep: 4 },
      button: 'Review and lock',
    },
    {
      id: 'invite', who: 'owner',
      title: 'Invite your voters',
      why: 'Send each voter their personal link, or share the general voting link with everyone.',
      done: input.invited || r >= RANK.CLOSED,
      target: { section: 'setup', wizardStep: 4 },
      button: 'Send invitations',
    },
    {
      id: 'voting', who: e && !e.autoOpen && r === RANK.READY ? 'owner' : 'automatic',
      title: 'Voting opens and closes',
      why: 'Voting opens at the start time and closes at the end time, by itself.',
      done: r >= RANK.CLOSED,
      detail: !e ? undefined
        : r === RANK.OPEN ? `Voting is open and closes ${when(e.votingClosesAt)}.`
        : r === RANK.READY ? (e.autoOpen ? `Voting opens ${when(e.votingOpensAt)}.` : 'Automatic start is off, so open voting yourself when you are ready.')
        : undefined,
      target: { section: 'setup', wizardStep: 4 },
      button: e && !e.autoOpen && r === RANK.READY ? 'Open voting' : 'See the schedule',
    },
    {
      id: 'approve-count', who: 'auditor',
      title: 'Two auditors approve the count',
      why: 'The count only runs after two auditors have signed off.',
      done: r >= RANK.TALLIED || input.tallyApprovals >= AUDIT_NEEDED,
      detail: r === RANK.CLOSED ? `${approvedCount} of ${AUDIT_NEEDED} auditors have approved.` : undefined,
      target: { section: 'results' },
      button: 'Approve the count',
    },
    {
      id: 'count', who: 'owner',
      title: 'Run the count',
      why: 'Count the votes. The owner runs it once both auditors have approved.',
      done: r >= RANK.TALLIED || input.counted,
      target: { section: 'results' },
      button: 'Run the count',
    },
    {
      id: 'verify', who: 'auditor',
      title: 'An auditor verifies the count',
      why: 'An independent check that the count matches the ballots.',
      done: r >= RANK.VERIFIED,
      target: { section: 'results' },
      button: 'Verify the count',
    },
    {
      id: 'approve-cert', who: 'auditor',
      title: 'An auditor approves certification',
      why: 'Certification needs one auditor sign-off.',
      done: r >= RANK.CERTIFIED || input.certifyApprovals >= 1,
      target: { section: 'results' },
      button: 'Approve certification',
    },
    {
      id: 'certify', who: 'owner',
      title: 'Certify the results',
      why: 'Make the result official once the auditor has signed off.',
      done: r >= RANK.CERTIFIED,
      target: { section: 'results' },
      button: 'Certify results',
    },
    {
      id: 'publish', who: 'owner',
      title: 'Publish the results',
      why: 'Announce the results, and optionally email them to every voter.',
      done: r >= RANK.PUBLISHED,
      target: { section: 'results' },
      button: 'Publish results',
    },
  ];

  const current = steps.find((s) => !s.done) ?? null;
  const mineStep = (s: GuideStep) =>
    s.who === 'automatic' ? false : s.who === 'owner' ? input.canConfigure : input.canVerify;
  const mine = !!current && mineStep(current);

  let waitingOn: string | null = null;
  if (current && !mine) {
    if (current.who === 'automatic') waitingOn = current.detail ?? 'The election runs by itself from here.';
    else if (current.who === 'auditor') waitingOn = `Waiting for the auditors${current.detail ? `: ${current.detail.toLowerCase()}` : '.'}`;
    else waitingOn = 'Waiting for the organization owner.';
  }
  return { steps, doneCount: steps.filter((s) => s.done).length, current, mine, waitingOn };
}
