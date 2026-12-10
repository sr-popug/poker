export interface BlindLevel {
  index: number;
  label: string;
  smallBlind: number;
  bigBlind: number;
  ante: number;
  durationMin: number;
  isBreak: boolean;
}

const LEVELS: Array<[small: number, big: number, ante: number]> = [
  [100, 200, 0],
  [200, 400, 0],
  [300, 600, 100],
  [400, 800, 100],
  [500, 1_000, 200],
  [700, 1_400, 200],
  [1_000, 2_000, 300],
  [1_500, 3_000, 400],
  [2_000, 4_000, 500],
  [3_000, 6_000, 500],
  [4_000, 8_000, 1_000],
  [5_000, 10_000, 1_000],
  [7_000, 14_000, 1_500],
  [10_000, 20_000, 2_000],
  [15_000, 30_000, 3_000],
  [20_000, 40_000, 4_000],
  [30_000, 60_000, 5_000],
  [40_000, 80_000, 8_000],
  [50_000, 100_000, 10_000],
  [75_000, 150_000, 15_000],
];

export function buildBlindStructure(levelDurationMin: number): BlindLevel[] {
  const levels: BlindLevel[] = [];

  LEVELS.forEach(([smallBlind, bigBlind, ante], index) => {
    levels.push({
      index,
      label: `Уровень ${index + 1}`,
      smallBlind,
      bigBlind,
      ante,
      durationMin: levelDurationMin,
      isBreak: false,
    });

    if ((index + 1) % 4 === 0) {
      levels.push({
        index: levels.length,
        label: "Перерыв",
        smallBlind: 0,
        bigBlind: 0,
        ante: 0,
        durationMin: 10,
        isBreak: true,
      });
    }
  });

  return levels;
}
