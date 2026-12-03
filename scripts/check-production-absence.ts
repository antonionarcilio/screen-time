import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { findGalleryLeaks } from '../src/testing/gallery-leak-check.ts';

const TEXT_FILE_PATTERN = /\.(js|html|css|json)$/;

function listFiles(folder: string, prefix = ''): string[] {
  return readdirSync(join(folder, prefix), { withFileTypes: true }).flatMap((entry) => {
    const relative = join(prefix, entry.name);
    return entry.isDirectory() ? listFiles(folder, relative) : [relative];
  });
}

function readTextFiles(folder: string, files: string[]): Record<string, string> {
  const textFiles = files.filter((file) => TEXT_FILE_PATTERN.test(file));
  return Object.fromEntries(
    textFiles.map((file) => [file, readFileSync(join(folder, file), 'utf8')]),
  );
}

// Exits with 1 and lists every leak when the production build carries the gallery or its seeding.
function main(): void {
  const outputFolder = process.argv[2] ?? '.output/chrome-mv3';
  const outputFiles = listFiles(outputFolder);
  const leaks = findGalleryLeaks({
    outputFiles,
    manifestText: readFileSync(join(outputFolder, 'manifest.json'), 'utf8'),
    fileContents: readTextFiles(outputFolder, outputFiles),
  });
  if (leaks.length > 0) {
    console.error(`Gallery leaked into ${outputFolder}:\n- ${leaks.join('\n- ')}`);
    process.exit(1);
  }
  console.log(`No gallery file, manifest reference or seeding code in ${outputFolder}.`);
}

main();
