/**
 * Every school the app knows. To add a school: write data/<school>/*.csv and
 * src/schools/<school>/config.ts (copy EBMS's), then add it here. No engine changes.
 */
import { ebms } from './ebms/config';
import type { SchoolConfig } from './types';

export const SCHOOLS: readonly SchoolConfig[] = [ebms];

export function getSchool(id: string): SchoolConfig {
  const school = SCHOOLS.find((s) => s.id === id);
  if (!school) throw new Error(`Unknown school "${id}"`);
  return school;
}
