// The history is one DOM for both layouts (as `SyncRunsTable`). Its body is a
// size container: from 940 px, the sum of the column minimums, the rows are a
// grid of eight columns; below that each row is a card.
export const columnTracks =
  "@min-[940px]:grid-cols-[minmax(108px,.9fr)_minmax(116px,1.3fr)_minmax(99px,.9fr)_minmax(118px,1fr)_minmax(93px,.8fr)_minmax(116px,1fr)_minmax(149px,1.2fr)_minmax(141px,1.2fr)]";

// A table cell centers what it holds on both axes.
export const tableCell =
  "@min-[940px]:col-auto @min-[940px]:row-auto @min-[940px]:flex @min-[940px]:flex-col @min-[940px]:items-center @min-[940px]:justify-center @min-[940px]:border-t-0 @min-[940px]:px-4 @min-[940px]:py-[18px] @min-[940px]:text-center";

// The rule on the left of every column but the first.
export const leftRule = "@min-[940px]:border-l";
