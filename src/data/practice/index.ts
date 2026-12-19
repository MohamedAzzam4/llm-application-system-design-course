import type { PracticeDrill } from '../../engine/types';
import { INCIDENT_DRILLS } from './incidents';
import { MATH_DRILLS } from './mathDrills';
import { QUICK_CHECK_DRILLS } from './quizzes';
import { WEAK_POINT_DRILLS } from './weakPoints';

export const ALL_PRACTICE: PracticeDrill[] = [
  ...INCIDENT_DRILLS,
  ...WEAK_POINT_DRILLS,
  ...MATH_DRILLS,
  ...QUICK_CHECK_DRILLS,
];
