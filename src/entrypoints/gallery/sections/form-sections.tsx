import { Button } from '@/ui/components/ui/button';
import { Input } from '@/ui/components/ui/input';
import { Label } from '@/ui/components/ui/label';
import { NativeSelect } from '@/ui/components/ui/native-select';
import { Switch } from '@/ui/components/ui/switch';
import { GallerySection } from '../GallerySection';

const BUTTON_VARIANTS = [
  'default',
  'secondary',
  'outline',
  'ghost',
  'destructive',
  'link',
] as const;
const BUTTON_SIZES = ['xs', 'sm', 'default', 'lg'] as const;

export function ButtonSection() {
  return (
    <GallerySection identifier="button" title="Button">
      {BUTTON_VARIANTS.map((variant) => (
        <Button key={variant} variant={variant}>
          {variant}
        </Button>
      ))}
      {BUTTON_SIZES.map((size) => (
        <Button key={size} size={size} variant="outline">
          {size}
        </Button>
      ))}
      <Button disabled>disabled</Button>
    </GallerySection>
  );
}

export function InputSection() {
  return (
    <GallerySection identifier="input" title="Input and Label">
      <div className="flex flex-col gap-2">
        <Label htmlFor="gallery-input">Hostname</Label>
        <Input id="gallery-input" placeholder="exemplo.com" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="gallery-input-filled">Filled</Label>
        <Input id="gallery-input-filled" defaultValue="instagram.com" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="gallery-input-invalid">Invalid</Label>
        <Input id="gallery-input-invalid" defaultValue="not a host" aria-invalid />
      </div>
      <Input disabled defaultValue="disabled" className="w-56" />
    </GallerySection>
  );
}

export function NativeSelectSection() {
  return (
    <GallerySection identifier="native-select" title="NativeSelect">
      <NativeSelect aria-label="Categoria" defaultValue="video">
        <option value="social">Redes sociais</option>
        <option value="video">Vídeo</option>
      </NativeSelect>
      <NativeSelect aria-label="Desativado" disabled>
        <option>Desativado</option>
      </NativeSelect>
    </GallerySection>
  );
}

export function SwitchSection() {
  return (
    <GallerySection identifier="switch" title="Switch">
      <Switch aria-label="Ligado" defaultChecked />
      <Switch aria-label="Desligado" />
      <Switch aria-label="Ligado e desativado" defaultChecked disabled />
      <Switch aria-label="Desligado e desativado" disabled />
    </GallerySection>
  );
}
