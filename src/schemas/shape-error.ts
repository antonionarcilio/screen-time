/**
 * Builds the zod `error` option that names the offending value and the expected shape, the
 * message format the product requires for every rejected external value.
 *
 * @example z.number({ error: shapeError('window id', 'an integer') })
 */
export function shapeError(label: string, expectedShape: string) {
  return (issue: { input?: unknown }) =>
    `Invalid ${label}: got ${JSON.stringify(issue.input)}, expected ${expectedShape}`;
}
