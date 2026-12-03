import { SectionCard } from '@/ui/components/SectionCard';
import { SettingRow } from '@/ui/components/SettingRow';
import { Stat } from '@/ui/components/Stat';
import { StepProgress } from '@/ui/components/StepProgress';
import { Stepper } from '@/ui/components/Stepper';
import { Checkbox } from '@/ui/components/ui/checkbox';
import { Label } from '@/ui/components/ui/label';
import { Switch } from '@/ui/components/ui/switch';
import { GallerySection } from '../GallerySection';

const noop = () => {};

export function CheckboxSection() {
  return (
    <GallerySection identifier="checkbox" title="Checkbox">
      <Label>
        <Checkbox /> Desmarcada
      </Label>
      <Label>
        <Checkbox defaultChecked /> Marcada
      </Label>
      <Label>
        <Checkbox disabled /> Desativada
      </Label>
      <Label>
        <Checkbox defaultChecked disabled /> Marcada e desativada
      </Label>
    </GallerySection>
  );
}

export function StepperSection() {
  return (
    <GallerySection identifier="stepper" title="Stepper (minus, value, plus)">
      <Stepper value={30} onChange={noop} decrementLabel="Menos" incrementLabel="Mais" />
      <Stepper
        value={1}
        min={1}
        max={9}
        onChange={noop}
        decrementLabel="Menos"
        incrementLabel="Mais"
        formatValue={(value) => `${value} min`}
      />
      <Stepper value={9} max={9} onChange={noop} decrementLabel="Menos" incrementLabel="Mais" />
    </GallerySection>
  );
}

export function StepProgressSection() {
  return (
    <GallerySection identifier="step-progress" title="StepProgress (prumo Stepper)">
      <div className="flex w-[360px] flex-col gap-6">
        {[1, 2, 3, 4].map((current) => (
          <StepProgress key={current} current={current} total={4} label={`Passo ${current} de 4`} />
        ))}
      </div>
    </GallerySection>
  );
}

export function StatSection() {
  return (
    <GallerySection identifier="stat" title="Stat">
      <Stat label="Hoje" value="1 h 24 min" />
      <Stat label="Sites" value="12" />
    </GallerySection>
  );
}

export function SectionCardSection() {
  return (
    <GallerySection identifier="section-card" title="SectionCard and SettingRow">
      <div className="w-full">
        <SectionCard title="Privacidade" description="O que o Prumo registra">
          <SettingRow title="Janelas anônimas" description="Conta o tempo em janelas anônimas">
            <Switch aria-label="Janelas anônimas" />
          </SettingRow>
          <SettingRow title="Limite diário" description="Minutos por dia">
            <Stepper value={30} step={15} onChange={noop} decrementLabel="-" incrementLabel="+" />
          </SettingRow>
          <SettingRow title="Apenas título" />
        </SectionCard>
      </div>
    </GallerySection>
  );
}
