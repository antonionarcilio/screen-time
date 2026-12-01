/**
 * Hands a text file to the user through the browser's download, entirely in the page: a Blob and
 * a temporary object URL, so no network request and no `downloads` permission are needed.
 *
 * @example downloadTextFile('backup.json', jsonText, 'application/json')
 */
export function downloadTextFile(fileName: string, text: string, mimeType: string): void {
  const objectUrl = URL.createObjectURL(new Blob([text], { type: mimeType }));
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(objectUrl);
}
