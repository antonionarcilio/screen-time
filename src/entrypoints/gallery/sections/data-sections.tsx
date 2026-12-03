import { Bar, BarChart, CartesianGrid, XAxis } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/ui/components/ui/chart';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/ui/components/ui/table';
import { GallerySection } from '../GallerySection';

const CHART_CONFIG = {
  minutes: { label: 'Minutos', color: 'var(--chart-1)' },
  other: { label: 'Outros', color: 'var(--chart-2)' },
} satisfies ChartConfig;

const CHART_ROWS = [
  { day: 'Seg', minutes: 42, other: 18 },
  { day: 'Ter', minutes: 65, other: 30 },
  { day: 'Qua', minutes: 38, other: 22 },
  { day: 'Qui', minutes: 80, other: 12 },
  { day: 'Sex', minutes: 55, other: 40 },
];

const TABLE_ROWS = [
  { site: 'Instagram', category: 'Redes sociais', minutes: '23 min' },
  { site: 'YouTube', category: 'Vídeo', minutes: '36 min' },
  { site: 'GitHub', category: 'Trabalho', minutes: '12 min' },
];

export function ChartSection() {
  return (
    <GallerySection identifier="chart" title="Chart">
      <ChartContainer config={CHART_CONFIG} className="h-48 w-[640px]">
        <BarChart data={CHART_ROWS} accessibilityLayer>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="day" tickLine={false} axisLine={false} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar
            dataKey="minutes"
            stackId="time"
            fill="var(--color-minutes)"
            isAnimationActive={false}
          />
          <Bar dataKey="other" stackId="time" fill="var(--color-other)" isAnimationActive={false} />
        </BarChart>
      </ChartContainer>
    </GallerySection>
  );
}

export function TableSection() {
  return (
    <GallerySection identifier="table" title="Table">
      <Table className="w-[640px]">
        <TableCaption>Tempo de hoje</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Site</TableHead>
            <TableHead>Categoria</TableHead>
            <TableHead className="text-right">Tempo</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {TABLE_ROWS.map((row) => (
            <TableRow key={row.site}>
              <TableCell>{row.site}</TableCell>
              <TableCell>{row.category}</TableCell>
              <TableCell className="text-right">{row.minutes}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={2}>Total</TableCell>
            <TableCell className="text-right">71 min</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </GallerySection>
  );
}
