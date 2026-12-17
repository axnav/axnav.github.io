import type { Project } from '../data/resume';

/** Chooses the projects shown on the home page, in display order. */
export function pickFeatured(projects: Project[]): Project[] {
  // TODO(human): choose which projects the home page shows, and in what order.
  // Until you change it, the first three are shown.
  return projects.slice(0, 3);
}
