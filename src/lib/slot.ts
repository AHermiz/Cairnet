import { createContext } from 'react';

/**
 * What a folder needs to know about the carousel slot it sits in.
 *
 * `dormant`: it is off to the side, not the one in the middle. The carousel makes
 * it inert, so only the centred folder can be tabbed into.
 *
 * `summoned`: goes up by one each time this folder is clicked at the side of the
 * row on a computer, which brings it to the middle and opens it in one click.
 * `summonedByKey` says that click came from the keyboard.
 *
 * `hold`: stops the row's glide for good, because the reader has taken over.
 *
 * `compact`: the row is phone width. There a folder does not fan its files out;
 * tapping it opens one reading card with everything in it (A, 2026-11-20),
 * because reading a long folder file by file on a phone took too much swiping.
 *
 * Outside a carousel nothing provides this, so everything defaults to awake and
 * full width.
 */
export const SlotContext = createContext<{ dormant: boolean; compact: boolean; summoned: number; summonedByKey: boolean; hold: () => void }>({
  dormant: false,
  compact: false,
  summoned: 0,
  summonedByKey: false,
  hold: () => {},
});
