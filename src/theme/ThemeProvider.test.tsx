// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
import { ThemeProvider } from './ThemeProvider';
import { useTheme } from './useTheme';
import type { BrandDefinition } from '../tokens/brand';
import type { TokenLayerDef } from '../tokens/types';

/**
 * Regression for "theme settings bleed between libraries": switching the
 * active UI library swaps ThemeProvider's storageKey/defaultPreset props,
 * but React only remounts a component when its position AND key change —
 * same type at the same position with new props is just a prop update, so
 * the brand picked for the previous library survived into the new one.
 * The fix keys <ThemeProvider> by library id (see main.tsx / composer/main.tsx).
 */

const EMPTY_LAYER: TokenLayerDef = { layer: 'global', tokens: [] };
const buildSemantic = (brand: BrandDefinition): TokenLayerDef => ({
  layer: 'semantic',
  tokens: [{ path: 'accent.1', type: 'color', value: brand.accentHex }],
});

const VOLT_PRESET: BrandDefinition = {
  name: 'Volt',
  accentHex: '#00c16a',
  grayTint: 'gray',
  radius: 'large',
  scaling: 1,
  fontFamily: 'system-ui',
  panelStyle: 'translucent',
};
const ATLAS_PRESET: BrandDefinition = {
  name: 'Atlas',
  accentHex: '#3b82f6',
  grayTint: 'slate',
  radius: 'medium',
  scaling: 1,
  fontFamily: 'system-ui',
  panelStyle: 'solid',
};

let latestBrand: BrandDefinition | null = null;
let setBrandRef: ((b: BrandDefinition) => void) | null = null;
function Probe() {
  const { brand, setBrand } = useTheme();
  latestBrand = brand;
  setBrandRef = setBrand;
  return null;
}

function Root({ libraryId, preset }: { libraryId: string; preset: BrandDefinition }) {
  return (
    <ThemeProvider
      key={libraryId}
      globalTokens={EMPTY_LAYER}
      buildSemantic={buildSemantic}
      defaultPreset={preset}
      storageKey={`test-theme:${libraryId}`}
    >
      <Probe />
    </ThemeProvider>
  );
}

describe('ThemeProvider keyed by library id', () => {
  it('resets to the new library default instead of carrying over the old brand', () => {
    localStorage.clear();
    const container = document.createElement('div');
    const root = createRoot(container);

    act(() => {
      root.render(<Root libraryId="volt" preset={VOLT_PRESET} />);
    });
    expect(latestBrand?.grayTint).toBe('gray');

    // Customize the Volt theme, mirroring the ThemePanel's patch() call.
    act(() => {
      setBrandRef!({ ...latestBrand!, name: 'Custom', grayTint: 'sand' });
    });
    expect(latestBrand?.grayTint).toBe('sand');

    // Switch libraries, as LibraryProvider.switchLibrary does.
    act(() => {
      root.render(<Root libraryId="atlas-web" preset={ATLAS_PRESET} />);
    });

    expect(latestBrand?.grayTint).toBe('slate');
    expect(latestBrand?.name).toBe('Atlas');

    act(() => root.unmount());
  });
});
