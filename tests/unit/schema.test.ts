import { describe, expect, it } from 'vitest';
import { createBlankDocument } from '../../src/domain/defaults';
import {
  DesignDocumentSchema,
  DesignPackageSchema,
  LayoutDraftSchema,
  normalizeHexColor,
  parseDocument,
  parsePackage,
} from '../../src/domain/schema';

function validDoc() {
  return createBlankDocument({ name: '테스트', width: 1080, height: 1080 });
}

describe('document schema (schemaVersion 1)', () => {
  it('accepts a freshly created document', () => {
    const doc = validDoc();
    const parsed = parseDocument(JSON.parse(JSON.stringify(doc)));
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.artboard).toEqual({ width: 1080, height: 1080, background: '#FAFAFD' });
    expect(parsed.layers.length).toBeGreaterThan(0);
  });

  it('rejects unknown fields (no code/styles can ride along in the document)', () => {
    const doc = validDoc() as unknown as Record<string, unknown>;
    doc.html = '<script>alert(1)</script>';
    expect(() => parseDocument(doc)).toThrow();
    const withScriptLayer = validDoc();
    (withScriptLayer.layers[0] as unknown as Record<string, unknown>).onclick = 'alert(1)';
    expect(() => parseDocument(withScriptLayer)).toThrow();
  });

  it('rejects duplicate layer ids and out-of-range artboards', () => {
    const doc = validDoc();
    doc.layers[1].id = doc.layers[0].id;
    expect(() => parseDocument(doc)).toThrow(/duplicate/);
    const small = validDoc();
    small.artboard.width = 1;
    expect(DesignDocumentSchema.safeParse(small).success).toBe(false);
    const huge = validDoc();
    huge.artboard.height = 99999;
    expect(DesignDocumentSchema.safeParse(huge).success).toBe(false);
  });

  it('rejects invalid colours, fonts and crops', () => {
    const doc = validDoc();
    const text = doc.layers.find((l) => l.type === 'text')!;
    if (text.type === 'text') {
      (text as unknown as Record<string, unknown>).color = 'javascript:alert(1)';
      expect(DesignDocumentSchema.safeParse(doc).success).toBe(false);
      text.color = '#6b4cd6';
      (text as unknown as Record<string, unknown>).fontFamily = 'Comic Sans';
      expect(DesignDocumentSchema.safeParse(doc).success).toBe(false);
      text.fontFamily = 'Noto Sans KR';
    }
    const slot = doc.layers.find((l) => l.type === 'image')!;
    if (slot.type === 'image') {
      slot.crop = { x: 0.8, y: 0, w: 0.5, h: 1 };
      expect(DesignDocumentSchema.safeParse(doc).success).toBe(false);
      slot.crop = { x: 0, y: 0, w: 0.5, h: 0.5 };
      expect(DesignDocumentSchema.safeParse(doc).success).toBe(true);
    }
  });

  it('normalises #RGB to #RRGGBB', () => {
    expect(normalizeHexColor('#abc')).toBe('#AABBCC');
    expect(normalizeHexColor('#6b4cd6')).toBe('#6B4CD6');
    expect(normalizeHexColor('red')).toBeNull();
  });
});

describe('versioned package + layout draft schemas', () => {
  it('rejects a package carrying a non-image data URL', () => {
    const pkg = {
      format: 'hd2lab.design-package',
      version: 1,
      exportedAt: new Date().toISOString(),
      app: 'HD2Lab AI Design Studio',
      project: validDoc(),
      brandKits: [],
      assets: [
        {
          id: 'as_1',
          name: 'x',
          mime: 'image/png',
          dataUrl: 'data:text/html;base64,PHNjcmlwdD4=',
          width: 10,
          height: 10,
          size: 12,
          createdAt: new Date().toISOString(),
        },
      ],
    };
    expect(DesignPackageSchema.safeParse(pkg).success).toBe(false);
    expect(() => parsePackage(pkg)).toThrow();
  });

  it('layout draft requires layers and strict fields', () => {
    expect(LayoutDraftSchema.safeParse({ layers: [] }).success).toBe(false);
    expect(LayoutDraftSchema.safeParse({ layers: [{ type: 'text', text: 'hi', x: 0, y: 0, width: 10, height: 10, fontSize: 20 }] }).success).toBe(true);
    expect(
      LayoutDraftSchema.safeParse({ layers: [{ type: 'text', text: 'hi', x: 0, y: 0, width: 10, height: 10, fontSize: 20, html: '<b>x</b>' }] }).success,
    ).toBe(false);
  });
});
