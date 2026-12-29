// The prepared mornings are campaigns like any other and are known by their seeds. What each of them teaches is in lessons.js; this
// stands by itself so that the rules can ask for it without the lessons.
export const LESSON_SEEDS = Object.freeze([1970197001, 1970197002, 1970197003, 1970197004, 1970197005, 1970197006, 1970197007, 1970197008]);
/** The first days at Cosa, the short story by which the game is learnt (first-days.js). Afterwards it is a campaign like any other. */
export const FIRST_DAYS_SEED = 1970197100;
export const isFirstDays = w => !!w?.constitution && w.options?.scenario === 'cosa-218' && w.seed === FIRST_DAYS_SEED;
/** Whether a campaign is one of them. */
export const isLesson = w => !!w?.constitution && w.options?.scenario === 'cosa-218' && LESSON_SEEDS.includes(w.seed);
