import { chooseSiteCardView, type SiteCardView } from '@/core/active-site/site-card-view';
import type { ActiveSiteDescription } from '@/core/active-site/describe-active-site';
import type { ActiveSiteLimit } from '@/core/active-site/active-site-limit';
import { translate } from '@/platform/translate';
import type { MonitoringRule } from '@/schemas/monitoring-rule';
import { Button } from '@/ui/components/ui/button';
import { AddCurrentSite } from './AddCurrentSite';
import { ExhaustedActions } from './ExhaustedActions';
import { LimitCounter, LimitStats, PlainSiteFigures } from './LimitFigures';
import { LimitEditor } from './LimitEditor';
import type { PopupActions } from './popup-actions';
import { SiteCardFooter } from './SiteCardFooter';
import { SiteCardHeader } from './SiteCardHeader';

interface SiteCardProps {
  site: ActiveSiteDescription;
  rules: readonly MonitoringRule[];
  actions: PopupActions;
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
}

interface ViewProps extends SiteCardProps {
  view: SiteCardView;
}

function LimitBody({ props, limit }: { props: ViewProps; limit: ActiveSiteLimit }) {
  const { site, actions, view, onEditingChange } = props;
  const editFromHere = () =>
    site.limit?.kind === 'rule' ? onEditingChange(true) : void actions.openOptions();
  return (
    <>
      <LimitCounter limit={limit} />
      <LimitStats site={site} limit={limit} />
      {view === 'exhausted-soft' ? (
        <ExhaustedActions limit={limit} actions={actions} />
      ) : (
        <SiteCardFooter limit={limit} onEdit={editFromHere} />
      )}
    </>
  );
}

function UnmonitoredBody({ site, rules }: Pick<ViewProps, 'site' | 'rules'>) {
  return (
    <>
      <p className="text-muted-foreground text-xs leading-tight">
        {translate('popupUnmonitoredNotice')}
      </p>
      <AddCurrentSite hostname={site.hostname} rules={rules} />
    </>
  );
}

function NoLimitBody({ site, onEditingChange }: Pick<ViewProps, 'site' | 'onEditingChange'>) {
  return (
    <>
      <PlainSiteFigures site={site} />
      <Button variant="outline" className="h-[34px]" onClick={() => onEditingChange(true)}>
        {translate('popupSetDailyLimit')}
      </Button>
    </>
  );
}

function CardBody(props: ViewProps) {
  const { site, view, actions, onEditingChange } = props;
  if (view === 'editing') {
    return <LimitEditor site={site} actions={actions} onClose={() => onEditingChange(false)} />;
  }
  if (view === 'unmonitored') return <UnmonitoredBody site={site} rules={props.rules} />;
  if (site.limit === null) return <NoLimitBody site={site} onEditingChange={onEditingChange} />;
  return <LimitBody props={props} limit={site.limit} />;
}

/**
 * The popup's Active site card: the focused tab's site in one of its views (no limit, within the
 * limit, near it, exhausted soft or hard, unmonitored, or editing the minutes). The view is
 * chosen by `chooseSiteCardView`; this component only draws it.
 *
 * @example <SiteCard site={site} rules={rules} actions={actions} editing={editing} onEditingChange={setEditing} />
 */
export function SiteCard(props: SiteCardProps) {
  const view = chooseSiteCardView(props.site, props.editing);
  return (
    <section
      data-slot="site-card"
      data-view={view}
      className="bg-muted flex flex-col gap-3 rounded-lg p-3.5"
    >
      <SiteCardHeader site={props.site} view={view} />
      <CardBody {...props} view={view} />
    </section>
  );
}
