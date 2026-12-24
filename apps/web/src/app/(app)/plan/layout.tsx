import { TabLinks } from '@/components/ui/tabs';

const TABS = [
  { href: '/plan', label: 'Overview' },
  { href: '/plan/eat', label: 'Eating' },
  { href: '/plan/look', label: 'The look' },
] as const;

export default function PlanLayout({ children }: LayoutProps<'/plan'>) {
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <header className="space-y-5">
        <div>
          <p className="text-sm font-medium text-accent-ink">Skinny to muscular</p>
          <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight">Your plan</h1>
        </div>
        <TabLinks label="Plan sections" tabs={TABS} />
      </header>
      {children}
    </div>
  );
}
