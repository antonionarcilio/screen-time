import type { ReactNode } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/ui/components/ui/card';

/** One titled block of the Data tab; the three tools share this frame. */
export function DataCard(props: { title: string; description: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{props.title}</CardTitle>
        <CardDescription>{props.description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">{props.children}</CardContent>
    </Card>
  );
}

/** A result the user should hear about politely (assistive technology announces `status`). */
export function StatusMessage({ text }: { text: string }) {
  return (
    <p role="status" className="text-muted-foreground text-sm">
      {text}
    </p>
  );
}
