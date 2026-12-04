import type { ReferenceData } from '../types';
import { courses, lessonCards, questions, recommendations } from './academy';
import { images, predictions } from './images';
import { people, personas, roster } from './people';
import { defectTypes, factory, lines, operations, rules, styles, zones } from './structure';

export const referenceData: ReferenceData = {
  factory, lines, operations, styles, zones, defectTypes, rules, images, predictions,
  people, roster, personas, courses, lessonCards, questions, recommendations,
};

export { DEMO_WORKER_ID } from './people';
export { FRONT_VIEW_ZONE_TEMPLATE, operationId } from './structure';
export { boxInZone } from './images';
