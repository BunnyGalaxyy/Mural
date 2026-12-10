import { describe, expect, it } from 'vitest';
import { escapeHtml, plainTextToHtml } from './richText';

describe('rich text helpers', () => {
  it('escapes markup found in legacy plain text', () => {
    expect(escapeHtml('<b>"x" & y</b>')).toBe('&lt;b&gt;&quot;x&quot; &amp; y&lt;/b&gt;');
  });

  it('converts line breaks into br tags', () => {
    expect(plainTextToHtml('a\nb\r\nc')).toBe('a<br>b<br>c');
  });
});
