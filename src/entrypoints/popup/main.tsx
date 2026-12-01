import { openScreenTimeDatabase } from '@/storage/database';
import { PopupPage } from '@/ui/features/popup/PopupPage';
import { mountPage } from '@/ui/mount';

mountPage(<PopupPage database={openScreenTimeDatabase()} />);
