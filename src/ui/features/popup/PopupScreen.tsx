import type { PopupSnapshot } from '@/ui/hooks/use-popup-snapshot';
import { translate } from '@/platform/translate';
import { Button } from '@/ui/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/ui/tabs';
import type { PopupActions } from './popup-actions';
import { LimitsTab } from './LimitsTab';
import { PopupHeader } from './PopupHeader';
import { SiteCard } from './SiteCard';
import { TodayTab } from './TodayTab';

export type PopupTab = 'today' | 'limits';

interface PopupScreenProps {
  snapshot: PopupSnapshot;
  tab: PopupTab;
  onTabChange: (tab: PopupTab) => void;
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
  actions: PopupActions;
  /** The message of the last failed action, or null. */
  failure: string | null;
}

const TAB_TRIGGER_CLASS =
  'text-muted-foreground data-[state=active]:text-foreground h-auto flex-none rounded-none px-0 pt-0 pb-1.5 text-xs leading-tight font-medium after:bg-primary after:bottom-0';

function TabTriggers() {
  return (
    <TabsList
      variant="line"
      aria-label={translate('popupTabsLabel')}
      className="group-data-[orientation=horizontal]/tabs:h-auto w-full justify-start gap-5 p-0"
    >
      <TabsTrigger value="today" className={TAB_TRIGGER_CLASS}>
        {translate('popupTabToday')}
      </TabsTrigger>
      <TabsTrigger value="limits" className={TAB_TRIGGER_CLASS}>
        {translate('popupTabLimits')}
      </TabsTrigger>
    </TabsList>
  );
}

function PopupTabs(props: PopupScreenProps) {
  const { snapshot, tab, editing, onTabChange } = props;
  return (
    <Tabs value={tab} onValueChange={(next) => onTabChange(next as PopupTab)} className="gap-3.5">
      <TabTriggers />
      <TabsContent value="today">
        <TodayTab overview={snapshot.overview} showChart={!editing} />
      </TabsContent>
      <TabsContent value="limits">
        <LimitsTab
          limits={snapshot.limitsOfTheDay}
          currentLimitId={snapshot.site?.limit?.limitId}
        />
      </TabsContent>
    </Tabs>
  );
}

function ActiveSiteSection(props: PopupScreenProps) {
  const { site, rules } = props.snapshot;
  if (site === null) return null;
  const { actions, editing, onEditingChange } = props;
  return <SiteCard site={site} rules={rules} {...{ actions, editing, onEditingChange }} />;
}

function FailureMessage({ failure }: { failure: string | null }) {
  if (failure === null) return null;
  return (
    <p role="alert" className="text-destructive text-xs leading-tight">
      {failure}
    </p>
  );
}

/**
 * The popup drawn from props: header, the Active site card, the Today and Limits tabs and the
 * footer. The container (`PopupPage`) feeds it from storage; the gallery feeds it fixtures.
 */
export function PopupScreen(props: PopupScreenProps) {
  const openOptions = () => void props.actions.openOptions();
  return (
    <main className="bg-background text-foreground flex w-[360px] flex-col gap-4 p-3.5">
      <PopupHeader onOpenSettings={openOptions} />
      <ActiveSiteSection {...props} />
      <PopupTabs {...props} />
      <FailureMessage failure={props.failure} />
      <Button className="h-[34px]" onClick={openOptions}>
        {translate('popupOpenPanel')}
      </Button>
    </main>
  );
}
