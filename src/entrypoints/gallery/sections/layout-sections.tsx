import { Button } from '@/ui/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/ui/components/ui/card';
import { Separator } from '@/ui/components/ui/separator';
import { Skeleton } from '@/ui/components/ui/skeleton';
import { SheetFooter, SheetHeader } from '@/ui/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/ui/tabs';
import { GallerySection } from '../GallerySection';

export function CardSection() {
  return (
    <GallerySection identifier="card" title="Card">
      <Card className="w-80">
        <CardHeader>
          <CardTitle>Hoje</CardTitle>
          <CardDescription>Tempo nos sites monitorados</CardDescription>
          <CardAction>
            <Button size="sm" variant="outline">
              Abrir
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>1 h 24 min</CardContent>
        <CardFooter>Atualizado agora</CardFooter>
      </Card>
    </GallerySection>
  );
}

export function SeparatorSection() {
  return (
    <GallerySection identifier="separator" title="Separator">
      <div className="flex w-80 flex-col gap-3">
        <span>Acima</span>
        <Separator />
        <div className="flex h-5 items-center gap-3">
          <span>Esquerda</span>
          <Separator orientation="vertical" />
          <span>Direita</span>
        </div>
      </div>
    </GallerySection>
  );
}

export function SkeletonSection() {
  return (
    <GallerySection identifier="skeleton" title="Skeleton">
      <div className="flex w-80 flex-col gap-3">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    </GallerySection>
  );
}

export function TabsSection() {
  return (
    <GallerySection identifier="tabs" title="Tabs">
      <Tabs defaultValue="first" className="w-80">
        <TabsList>
          <TabsTrigger value="first">Primeira</TabsTrigger>
          <TabsTrigger value="second">Segunda</TabsTrigger>
        </TabsList>
        <TabsContent value="first">Conteúdo da primeira aba</TabsContent>
        <TabsContent value="second">Conteúdo da segunda aba</TabsContent>
      </Tabs>
      <Tabs defaultValue="first" className="w-80">
        <TabsList variant="line">
          <TabsTrigger value="first">Linha</TabsTrigger>
          <TabsTrigger value="second">Outra</TabsTrigger>
        </TabsList>
      </Tabs>
    </GallerySection>
  );
}

// SheetContent is a fixed full-screen portal, which would cover the page it is screenshotted on, so
// the section shows its header and footer parts in a frame instead.
export function SheetSection() {
  return (
    <GallerySection identifier="sheet" title="Sheet (parts)">
      <div className="bg-background flex w-80 flex-col gap-4 rounded-md border shadow-lg">
        <SheetHeader>
          <p className="text-foreground font-semibold">Editar limite</p>
          <p className="text-muted-foreground text-sm">Ajuste o tempo diário.</p>
        </SheetHeader>
        <SheetFooter>
          <Button>Salvar</Button>
          <Button variant="outline">Cancelar</Button>
        </SheetFooter>
      </div>
    </GallerySection>
  );
}
