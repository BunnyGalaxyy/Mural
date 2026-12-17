import { describe, expect, it } from 'vitest';
import { imageFilesFromClipboard } from './clipboard';

const fakeFile = (type: string) => ({ type }) as File;

describe('imageFilesFromClipboard', () => {
  it('returns only image files from clipboard files', () => {
    const image = fakeFile('image/png');
    const text = fakeFile('text/plain');
    expect(imageFilesFromClipboard({ files: [text, image] })).toEqual([image]);
  });

  it('falls back to clipboard items when files is empty', () => {
    const image = fakeFile('image/jpeg');
    const files = imageFilesFromClipboard({
      files: [],
      items: [
        { kind: 'string', type: 'text/html', getAsFile: () => null },
        { kind: 'file', type: 'text/plain', getAsFile: () => fakeFile('text/plain') },
        { kind: 'file', type: 'image/jpeg', getAsFile: () => image },
      ],
    });
    expect(files).toEqual([image]);
  });

  it('handles missing clipboard data and non-image payloads', () => {
    expect(imageFilesFromClipboard(null)).toEqual([]);
    expect(imageFilesFromClipboard(undefined)).toEqual([]);
    expect(imageFilesFromClipboard({ files: [fakeFile('application/pdf')] })).toEqual([]);
  });
});
