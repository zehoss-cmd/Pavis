import Link from '@/components/navigation-link';

export function EmptyState({ title, description, action, secondaryAction }: {
  title: string;
  description: string;
  action?: { href: string; label: string };
  secondaryAction?: { href: string; label: string };
}) {
  return <section className="empty-state" aria-label={title}>
    <span className="empty-state-icon" aria-hidden="true">▤</span>
    <div className="empty-state-content"><h2>{title}</h2><p>{description}</p>
      {(action || secondaryAction) && <div className="patent-actions">
        {[action,secondaryAction].map(item=>item && <Link key={item.href} href={item.href} className="empty-state-action">{item.label}</Link>)}
      </div>}
    </div>
  </section>;
}
