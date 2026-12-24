import { TabLinks } from '@/components/ui/tabs';

const TABS = [
  { href: '/plan', label: 'Overview' },
  { href: '/plan/eat', label: 'Eating' },
  { href: '/plan/look', label: 'The look' },
] as const;

export default function PlanLayout({ children }: LayoutProps<'/plan'>) {
  return (
    <div className="space-y-10 pb-16 md:pb-0">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div>
          <p className="text-sm font-medium text-teal">Skinny to muscular track</p>
          <h1 className="mt-1 display text-4xl sm:text-5xl">Your plan</h1>
        </div>
        <TabLinks label="Plan sections" tabs={TABS} className="w-full sm:w-96" />
      </header>
      {children}
    </div>
  );
}
