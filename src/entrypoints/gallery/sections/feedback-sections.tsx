import { InfoIcon, TriangleAlertIcon, HourglassIcon, type LucideIcon } from 'lucide-react';
import { Alert, AlertDescription } from '@/ui/components/ui/alert';
import { Badge } from '@/ui/components/ui/badge';
import { Button } from '@/ui/components/ui/button';
import {
  dialogDescriptionClassName,
  dialogFooterClassName,
  dialogHeaderClassName,
  dialogSurfaceClassName,
  dialogTitleClassName,
} from '@/ui/components/ui/dialog';
import { Progress } from '@/ui/components/ui/progress';
import { toastClassNames, toastIcons } from '@/ui/components/ui/sonner';
import { GallerySection } from '../GallerySection';

const BADGE_TONES = ['neutral', 'success', 'danger', 'warning'] as const;
const ALERT_TONES: { tone: 'info' | 'danger' | 'warning'; Icon: LucideIcon }[] = [
  { tone: 'info', Icon: InfoIcon },
  { tone: 'danger', Icon: TriangleAlertIcon },
  { tone: 'warning', Icon: HourglassIcon },
];
const TOAST_TONES = [
  { tone: 'success', icon: toastIcons.success, className: toastClassNames.success },
  { tone: 'error', icon: toastIcons.error, className: toastClassNames.error },
  { tone: 'warning', icon: toastIcons.warning, className: toastClassNames.warning },
] as const;

export function BadgeSection() {
  return (
    <GallerySection identifier="badge" title="Badge">
      {BADGE_TONES.map((tone) => (
        <Badge key={tone} tone={tone}>
          {tone}
        </Badge>
      ))}
    </GallerySection>
  );
}

export function ProgressSection() {
  return (
    <GallerySection identifier="progress" title="Progress">
      <div className="flex w-80 flex-col gap-4">
        <Progress value={0} aria-label="Vazio" />
        <Progress value={50} aria-label="Metade" />
        <Progress value={100} aria-label="Cheio" />
        <Progress value={85} aria-label="Quase esgotado" indicatorClassName="bg-category-amber" />
        <Progress value={100} aria-label="Esgotado" indicatorClassName="bg-destructive" />
      </div>
    </GallerySection>
  );
}

export function AlertSection() {
  return (
    <GallerySection identifier="alert" title="Alert">
      {ALERT_TONES.map(({ tone, Icon }) => (
        <Alert key={tone} tone={tone} className="w-80">
          <Icon />
          <AlertDescription>Mensagem de aviso para o usuário.</AlertDescription>
        </Alert>
      ))}
    </GallerySection>
  );
}

// DialogContent is a fixed portal over a scrim, which would cover the page it is screenshotted on,
// so the section draws the dialog parts in a frame with the same surface classes.
export function DialogSection() {
  return (
    <GallerySection identifier="dialog" title="Dialog (parts)">
      <div className={`${dialogSurfaceClassName} w-[480px]`}>
        <div className={dialogHeaderClassName}>
          <h3 className={dialogTitleClassName}>Remover limite</h3>
          <p className={dialogDescriptionClassName}>O limite deixa de valer imediatamente.</p>
        </div>
        <div className="px-6 py-4 text-[13px]">Conteúdo do corpo do diálogo.</div>
        <div className={dialogFooterClassName}>
          <Button variant="outline">Cancelar</Button>
          <Button variant="destructive">Remover</Button>
        </div>
      </div>
    </GallerySection>
  );
}

// Sonner mounts a fixed viewport, so the section draws each tone with the Toaster's own classes.
export function ToastSection() {
  return (
    <GallerySection identifier="toast" title="Toast (tones)">
      {TOAST_TONES.map(({ tone, icon, className }) => (
        <div key={tone} className={`${toastClassNames.toast} ${className}`}>
          <span data-icon>{icon}</span>
          <div className="flex flex-col gap-0.5">
            <p className={toastClassNames.title}>Título</p>
            <p className={toastClassNames.description}>Mensagem</p>
          </div>
        </div>
      ))}
    </GallerySection>
  );
}
