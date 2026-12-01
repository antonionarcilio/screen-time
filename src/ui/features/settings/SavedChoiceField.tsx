import { ChoiceSettingField, type Choice } from './ChoiceSettingField';
import { useSettingSaver } from './use-setting-saver';

interface SavedChoiceFieldProps {
  settingName: string;
  label: string;
  help?: string;
  value: string;
  choices: Choice[];
}

/** A choice field that saves `settingName` the moment the user picks a value. */
export function SavedChoiceField({ settingName, ...field }: SavedChoiceFieldProps) {
  const { save, errorMessage } = useSettingSaver();
  return (
    <ChoiceSettingField
      {...field}
      errorMessage={errorMessage}
      onChange={(value) => void save({ [settingName]: value })}
    />
  );
}
