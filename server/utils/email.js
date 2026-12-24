export function validEmail(email) {
  const [local, domain, ...extra] = email.split('@');
  if (!local || !domain || extra.length || local.length > 64) return false;
  const labels = domain.split('.');
  return /^[a-z0-9_+%'-]+(?:\.[a-z0-9_+%'-]+)*$/i.test(local)
    && labels.length > 1
    && labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label));
}
