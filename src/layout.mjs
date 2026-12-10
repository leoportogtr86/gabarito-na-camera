export const OPTIONS = Object.freeze(['A', 'B', 'C', 'D', 'E']);
export const MIN_COUNT = 10;
export const MAX_COUNT = 100;
export const COUNT = 20;

const base = {
  width: 840, height: 1188, markerSize: 32,
  corners: [[47, 47], [793, 47], [793, 1141], [47, 1141]],
  orientation: [[88, 47], [112, 47]],
  code: [[136, 47], ...Array.from({ length: 7 }, (_, i) => [157 + 20 * i, 47])]
};

export function isQuestionCount(count) {
  return Number.isInteger(count) && count >= MIN_COUNT && count <= MAX_COUNT;
}

export function makeSheet(count = COUNT) {
  if (!isQuestionCount(count)) throw new RangeError('Escolha entre 10 e 100 questões.');
  // Keep the original 20-question grid and orientation marks for existing cards.
  const legacy = count === COUNT;
  const columns = count <= 50 ? 2 : 3;
  const perColumn = Math.ceil(count / columns);
  const compact = columns === 3;
  const radius = legacy ? 14 : compact ? 8.5 : 11;
  const spacingY = legacy ? 68 : Math.min(68, Math.floor(747 / (perColumn - 1)));
  const flags = legacy ? Array(8).fill(false) : [true, ...Array.from({ length: 7 }, (_, i) => Boolean(count & (1 << i)))];
  return {
    ...base, count, radius, flags, version: legacy ? 1 : 2,
    groupStarts: Array.from({ length: columns }, (_, i) => i * perColumn).filter(i => i < count),
    numberOffset: compact ? 43 : 64, labelSize: compact ? 13 : 17,
    bubbles: Array.from({ length: count }, (_, row) => {
      const column = Math.floor(row / perColumn);
      return OPTIONS.map((_, i) => [
        (compact ? 120 : 143) + column * (compact ? 242 : 380) + i * (compact ? 36 : 49),
        (legacy ? 299 : 286) + (row % perColumn) * spacingY
      ]);
    })
  };
}

export const SHEET = makeSheet();
export const EXAMPLE_KEY = 'ABCDEBDAECCDABEBCEAD'.split('');
export const EXAMPLE_ANSWERS = EXAMPLE_KEY.map((letter, i) =>
  i === 4 ? [] : i === 8 ? ['D', 'E'] : i === 12 ? ['B'] : [letter]);

export function exampleFor(count) {
  if (!isQuestionCount(count)) throw new RangeError('Quantidade inválida.');
  if (count === COUNT) return { key: [...EXAMPLE_KEY], answers: EXAMPLE_ANSWERS };
  const key = Array.from({ length: count }, (_, i) => EXAMPLE_KEY[i % EXAMPLE_KEY.length]);
  return { key, answers: key.map((letter, i) => [i % 5 === 4 ? OPTIONS[(OPTIONS.indexOf(letter) + 1) % OPTIONS.length] : letter]) };
}
