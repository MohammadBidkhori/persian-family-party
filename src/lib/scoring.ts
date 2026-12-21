import type { Family, FamilyStanding, Player, PlayerStanding } from '../types/game';

export function computeFamilyStandings(families: Family[], players: Player[]): FamilyStanding[] {
  return families
    .map((family) => {
      const members = players.filter((p) => p.family_id === family.id);
      const memberCount = members.length;
      const totalScore = members.reduce((sum, p) => sum + (p.score ?? 0), 0);
      const averageScore = memberCount > 0 ? Math.round((totalScore / memberCount) * 10) / 10 : 0;
      return { family, memberCount, totalScore, averageScore };
    })
    .sort((a, b) => {
      if (b.averageScore !== a.averageScore) return b.averageScore - a.averageScore;
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      return a.family.sort_order - b.family.sort_order;
    });
}

export function computePlayerStandings(players: Player[], families: Family[]): PlayerStanding[] {
  const famMap = new Map(families.map((f) => [f.id, f]));
  const sorted = [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.name.localeCompare(b.name, 'fa');
  });

  let lastScore: number | null = null;
  let lastRank = 0;

  return sorted.map((player, index) => {
    const rank = lastScore === player.score ? lastRank : index + 1;
    lastScore = player.score;
    lastRank = rank;
    return {
      player,
      family: famMap.get(player.family_id),
      rank,
    };
  });
}
