export const OPTIONS = Object.freeze(['A', 'B', 'C', 'D', 'E']);
export const COUNT = 20;
export const SHEET = Object.freeze({
  width: 840, height: 1188, markerSize: 32, radius: 14,
  corners: [[47, 47], [793, 47], [793, 1141], [47, 1141]],
  orientation: [[88, 47], [112, 47]],
  bubbles: Array.from({ length: COUNT }, (_, row) => {
    const column = Math.floor(row / 10);
    return OPTIONS.map((_, i) => [143 + column * 380 + i * 49, 299 + (row % 10) * 68]);
  })
});
export const EXAMPLE_KEY = 'ABCDEBDAECCDABEBCEAD'.split('');
export const EXAMPLE_ANSWERS = EXAMPLE_KEY.map((letter, i) =>
  i === 4 ? [] : i === 8 ? ['D', 'E'] : i === 12 ? ['B'] : [letter]);
