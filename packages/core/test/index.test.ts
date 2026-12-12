import { describe, expect, it } from 'vitest';
import { PACKAGE_NAME } from '../src/index.js';

describe('@skillfa/core placeholder', () => {
  it('exposes the package name', () => {
    expect(PACKAGE_NAME).toBe('@skillfa/core');
  });
});
