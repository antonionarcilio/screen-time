import type { PromptBlockBuilder } from '../block-signature';

/**
 * Block 9: the single goal the user picked.
 *
 * @example buildGoalBlock(dataset, { ...options, goal: 'planWeek' }, texts) // 'Goal: plan the next week.'
 */
export const buildGoalBlock: PromptBlockBuilder = (_dataset, options, texts) =>
  texts.goals[options.goal];
