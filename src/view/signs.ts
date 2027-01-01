/** In a box of 24. fill: an area, line: drawn with that width. */
export interface Sign { fill?: string; line?: string; width?: number }
/** The signs of the eight places, as old charts have them: sun, moon, Venus, Mars, Jupiter, Saturn, earth and a fixed star */
export const SIGNS: readonly Sign[] = [
  { line: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', fill: 'M12 8.700a3.300 3.300 0 1 0 0 6.600a3.300 3.300 0 1 0 0-6.600z', width: 3 },
  { fill: 'M15.500 1.500A10.700 10.700 0 1 0 15.500 22.500A12.500 12.500 0 0 1 15.500 1.500z' },
  { line: 'M12 2.500a5.300 5.300 0 1 0 0 10.600a5.300 5.300 0 1 0 0-10.600zM12 13.500V22.500M7.500 18H16.500', width: 3 },
  { line: 'M9.500 8.500a6 6 0 1 0 0 12a6 6 0 1 0 0-12zM14 10L21 3M14.500 3H21V9.500', width: 3 },
  { line: 'M4.500 7C5.500 1.500 13 1.800 12.800 7.500C12.600 12 8 14.500 3.500 16.500H21.500M17 9.500V22', width: 3 },
  { line: 'M8 1.800V17.500M3.800 6H13.500M8 12C10 7.800 17.500 8 17.300 13C17.100 17 13.300 17.500 14 20.500C14.400 22.300 17 22 18.300 20.300', width: 3 },
  { line: 'M12 2.500a9.500 9.500 0 1 0 0 19a9.500 9.500 0 1 0 0-19zM12 2.500V21.500M2.500 12H21.500', width: 2.8 },
  { line: 'M12 2V22M3.300 7L20.700 17M3.300 17L20.700 7', width: 3.4 },
];
