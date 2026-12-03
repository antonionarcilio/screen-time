import { findGalleryLeaks, SEEDING_CODE_MARKER } from './gallery-leak-check';

const cleanBuild = {
  outputFiles: ['manifest.json', 'background.js', 'popup.html', 'chunks/popup-AbC123.js'],
  manifestText: '{"name":"__MSG_extensionName__","options_ui":{"page":"options.html"}}',
  fileContents: { 'background.js': 'console.log("hello")' },
};

describe('findGalleryLeaks', () => {
  it('reports nothing for a production build', () => {
    expect(findGalleryLeaks(cleanBuild)).toEqual([]);
  });

  it('reports a planted gallery file, whatever its case or folder', () => {
    const leaks = findGalleryLeaks({
      ...cleanBuild,
      outputFiles: [...cleanBuild.outputFiles, 'chunks/Gallery-x1.js', 'gallery.html'],
    });
    expect(leaks).toEqual([
      'Output file "chunks/Gallery-x1.js" belongs to the gallery, expected no gallery file in a production build',
      'Output file "gallery.html" belongs to the gallery, expected no gallery file in a production build',
    ]);
  });

  it('reports a manifest that mentions the gallery', () => {
    const leaks = findGalleryLeaks({
      ...cleanBuild,
      manifestText: '{"web_accessible_resources":[{"resources":["gallery.html"]}]}',
    });
    expect(leaks).toEqual([
      'The manifest mentions the gallery, expected no gallery reference in a production build',
    ]);
  });

  it('reports seeding code left inside a bundled file', () => {
    const leaks = findGalleryLeaks({
      ...cleanBuild,
      fileContents: { 'chunks/popup-AbC123.js': `var a="${SEEDING_CODE_MARKER}";` },
    });
    expect(leaks).toEqual([
      'Output file "chunks/popup-AbC123.js" contains the visual seeding code, expected none in a production build',
    ]);
  });
});
