type RecordInput = {
  legal_status: string;
  filing_date: string | null;
  application_number: string | null;
  publication_number: string | null;
  registration_number: string | null;
};

export function patentLegalPath(asset: RecordInput) {
  const state = asset.legal_status;
  const known = (value: string | null) => Boolean(value?.trim());
  const closed = ({ rejected: '거절', withdrawn: '취하', expired: '만료', lapsed: '소멸', revoked: '무효' } as Record<string, string>)[state];
  const stage = closed ? 'closed' : state === 'granted' ? 'registered'
    : state === 'pending' ? (known(asset.publication_number) ? 'publication' : 'filed') : null;

  // Milestone styling reflects fields actually recorded, not the supposed sequence of prior events.
  const steps = [
    { id: 'filed', label: '출원', recorded: known(asset.filing_date) || known(asset.application_number) },
    { id: 'publication', label: '공개', recorded: known(asset.publication_number) },
    { id: 'registered', label: '등록', recorded: known(asset.registration_number) },
    ...(closed ? [{ id: 'closed', label: closed, recorded: false }] : []),
  ];
  return { stage, steps };
}
