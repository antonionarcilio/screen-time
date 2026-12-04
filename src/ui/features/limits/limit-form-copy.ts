/**
 * Message names of the labels that differ between the inline card and the dialogs: the prototype
 * words the same field differently in each ("Tempo diário (minutos)" against "Limite diário (min)").
 */
export interface LimitFormCopy {
  allowanceLabel: string;
  warningLabel: string;
  modeLabel: string;
  softLabel: string;
  hardLabel: string;
}

export const INLINE_COPY: LimitFormCopy = {
  allowanceLabel: 'limitsAllowanceLabel',
  warningLabel: 'limitsWarningLabel',
  modeLabel: 'limitsModeLabel',
  softLabel: 'limitsModeSoft',
  hardLabel: 'limitsModeHard',
};

export const DIALOG_COPY: LimitFormCopy = {
  allowanceLabel: 'limitsAllowanceDialogLabel',
  warningLabel: 'limitsWarningDialogLabel',
  modeLabel: 'limitsModeDialogLabel',
  softLabel: 'limitsModeSoftDetailed',
  hardLabel: 'limitsModeHardDetailed',
};
