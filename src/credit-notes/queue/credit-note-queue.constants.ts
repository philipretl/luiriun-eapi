/** Name of the BullMQ credit-note issuance queue. */
export const CREDIT_NOTE_ISSUE_QUEUE = 'credit-note-issue';

/** Data carried by each issuance job. */
export interface CreditNoteIssueJobData {
  creditNoteId: string;
}
