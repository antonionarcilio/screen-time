import { OptionsPage } from '@/ui/features/options-navigation/OptionsPage';
import { mountPage } from '@/ui/mount';

// Reports and Monitored sites exist so far; Categories, Settings and Data arrive as more tabs of
// OptionsPage with their own issues of #1.
mountPage(<OptionsPage />);
