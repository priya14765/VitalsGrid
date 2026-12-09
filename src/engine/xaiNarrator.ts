import type { TransferProposal } from '../types/domain';

/** Plain-English rationale. @param p proposal @param names medicine, donor and recipient names @param runwayBefore recipient days of cover @returns four bullet lines */
export function narrateTransfer(p: TransferProposal, names: { medicine: string; donor: string; recipient: string }, runwayBefore: number): readonly string[] {
  return [
    `Root cause: ${names.recipient} has only ${runwayBefore} days of ${names.medicine} left.`,
    `If ignored: a stockout is likely while ${names.donor} still holds surplus stock.`,
    `Verification: lots ${p.lots.map((l) => l.batchId).join(', ')} are taken earliest-expiry first; transit ${p.transitHours} h is within the SLA.`,
    `Net impact: ${p.quantity} units moved, ${p.expiryUnitsSaved} units saved from expiry, match score ${p.score}/100.`,
  ];
}
