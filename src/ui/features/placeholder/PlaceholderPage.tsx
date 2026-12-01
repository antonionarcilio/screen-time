import { Card, CardContent, CardHeader, CardTitle } from '@/ui/components/ui/card';
import { translate } from '@/platform/translate';

interface PlaceholderPageProps {
  titleMessageName: string;
  bodyMessageName: string;
}

/** Temporary screen shared by the popup and the options page until the real features land. */
export function PlaceholderPage({ titleMessageName, bodyMessageName }: PlaceholderPageProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{translate(titleMessageName)}</CardTitle>
      </CardHeader>
      <CardContent className="text-muted-foreground text-sm">
        {translate(bodyMessageName)}
      </CardContent>
    </Card>
  );
}
