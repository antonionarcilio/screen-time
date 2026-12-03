// Colors offered when creating or editing a category (the prototype's swatches). The first one is
// the default for a new category. The stored color stays any 6-digit hex, so older picks still work.
export const DIALOG_CATEGORY_COLORS = [
  '#16724e',
  '#d67606',
  '#4fb6f0',
  '#ed4f8c',
  '#4e8a04',
  '#8055e2',
  '#fe77a5',
  '#0f5132',
] as const;

// The inline "new category" card has room for fewer swatches than the dialogs.
export const INLINE_CATEGORY_COLORS = [
  '#16724e',
  '#0f5132',
  '#ed4f8c',
  '#d67606',
  '#586361',
] as const;

export const DEFAULT_CATEGORY_COLOR = DIALOG_CATEGORY_COLORS[0];
