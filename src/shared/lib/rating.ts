/**
 * Спортивные очки клуба. Формула поощряет игру в больших турнирах
 * и высокие места, но не даёт бесконечно копить очки за мелкие события.
 */
export function calculateTournamentPoints(place: number, players: number) {
  if (place < 1 || players < 1) return 0;
  return Math.round((100 * Math.sqrt(players)) / place);
}
