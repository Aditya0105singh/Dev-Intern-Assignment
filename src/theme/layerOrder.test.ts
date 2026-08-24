import { describe, expect, it } from 'vitest';
import { buildSemanticTokens } from '../tokens/brand';
import type { BrandDefinition } from '../tokens/brand';
import { emitLayer, mergeEmitted } from '../tokens/emit';
import { GLOBAL_TOKENS } from '../tokens/global';

/**
 * Regression for the "gray tint has no visible effect" bug: GLOBAL_TOKENS
 * and the semantic (brand) layer both emit a `gray.*` scale under the same
 * --ev-gray-* var names. mergeEmitted lets later layers win, so the layer
 * array passed to it must put the brand-tinted semantic layer AFTER the
 * fixed global primitives — matching the component → brand → primitive
 * override direction used everywhere else (see css-contract.test.ts).
 */
describe('theme layer merge order', () => {
  const BASE: BrandDefinition = {
    name: 'Volt',
    accentHex: '#00c16a',
    grayTint: 'sand',
    radius: 'large',
    scaling: 1,
    fontFamily: 'system-ui, sans-serif',
    panelStyle: 'translucent',
  };

  it('lets the brand-tinted gray scale win over the fixed global gray scale', () => {
    const semantic = buildSemanticTokens(BASE);
    const emitted = mergeEmitted(
      emitLayer(GLOBAL_TOKENS),
      emitLayer(semantic),
    );
    const expected = semantic.tokens.find((t) => t.path === 'gray.1')!.modes!
      .light;
    expect(emitted.light['--ev-gray-1']).toBe(String(expected));
  });

  it('produces a different --ev-gray-1 for a different gray tint', () => {
    const sand = mergeEmitted(
      emitLayer(GLOBAL_TOKENS),
      emitLayer(buildSemanticTokens({ ...BASE, grayTint: 'sand' })),
    );
    const slate = mergeEmitted(
      emitLayer(GLOBAL_TOKENS),
      emitLayer(buildSemanticTokens({ ...BASE, grayTint: 'slate' })),
    );
    expect(sand.light['--ev-gray-1']).not.toBe(slate.light['--ev-gray-1']);
  });
});
