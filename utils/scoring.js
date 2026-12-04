/**
 * Validates a single 21-point Table Tennis set with 2-point deuce rules.
 * - Normal win: 21 to 0..19
 * - Deuce win: both >= 20, winner leads by exactly 2 (e.g., 22-20, 25-23)
 *
 * @param {number} p1 - Player 1 points in the set
 * @param {number} p2 - Player 2 points in the set
 * @returns {{ valid: boolean, winner: 1 | 2 | null, error?: string }}
 */
export function validateSetScore(p1, p2) {
  if (!Number.isInteger(p1) || !Number.isInteger(p2) || p1 < 0 || p2 < 0) {
    return { valid: false, winner: null, error: 'Scores must be non-negative integers.' };
  }

  const maxScore = Math.max(p1, p2);
  const minScore = Math.min(p1, p2);
  const diff = maxScore - minScore;

  if (maxScore < 21) {
    return { valid: false, winner: null, error: 'Winning score must be at least 21.' };
  }

  // Standard 21-point finish (opponent has 19 or fewer)
  if (maxScore === 21 && minScore <= 19) {
    return { valid: true, winner: p1 > p2 ? 1 : 2 };
  }

  // Deuce finish (both reached 20+, must win by exactly 2)
  if (minScore >= 20 && diff === 2) {
    return { valid: true, winner: p1 > p2 ? 1 : 2 };
  }

  return {
    valid: false,
    winner: null,
    error: 'Invalid deuce score: past 20-20, a set must be won by a 2-point margin.',
  };
}

/**
 * Validates a complete Best-of-3 match and computes tournament marks.
 * - 2-0 win: Winner gets 3 marks, Loser gets 0 marks
 * - 2-1 win: Winner gets 2 marks, Loser gets 1 mark
 *
 * @param {Array<{ p1: number, p2: number }>} setScores
 * @returns {{
 *   valid: boolean,
 *   error?: string,
 *   player1Sets?: number,
 *   player2Sets?: number,
 *   player1Marks?: number,
 *   player2Marks?: number
 * }}
 */
export function evaluateMatch(setScores) {
  if (!Array.isArray(setScores) || setScores.length < 2 || setScores.length > 3) {
    return { valid: false, error: 'A best-of-3 match must contain 2 or 3 sets.' };
  }

  let player1Sets = 0;
  let player2Sets = 0;

  for (let i = 0; i < setScores.length; i++) {
    // Match must stop immediately once a player reaches 2 sets
    if (player1Sets === 2 || player2Sets === 2) {
      return { valid: false, error: 'Extra set recorded after match was already decided (2 sets won).' };
    }

    const { p1, p2 } = setScores[i];
    const check = validateSetScore(p1, p2);
    if (!check.valid) {
      return { valid: false, error: `Set ${i + 1}: ${check.error}` };
    }

    if (check.winner === 1) player1Sets += 1;
    if (check.winner === 2) player2Sets += 1;
  }

  if (player1Sets !== 2 && player2Sets !== 2) {
    return { valid: false, error: 'Match is incomplete: neither player has won 2 sets.' };
  }

  // Assign marks based on 2-0 (3/0) vs 2-1 (2/1)
  let player1Marks = 0;
  let player2Marks = 0;

  if (player1Sets === 2) {
    player1Marks = player2Sets === 0 ? 3 : 2;
    player2Marks = player2Sets === 0 ? 0 : 1;
  } else {
    player2Marks = player1Sets === 0 ? 3 : 2;
    player1Marks = player1Sets === 0 ? 0 : 1;
  }

  return {
    valid: true,
    player1Sets,
    player2Sets,
    player1Marks,
    player2Marks,
  };
}

/**
 * Computes both Total Marks Leaderboard and Average Marks Leaderboard
 * from tournament participants and raw match rows.
 *
 * @param {Array<{ user_id: string, profiles?: { full_name: string, avatar_url?: string } }>} participants
 * @param {Array<{ player1_id: string, player2_id: string, player1_sets: number, player2_sets: number }>} matches
 * @returns {{
 *   totalLeaderboard: Array<object>,
 *   averageLeaderboard: Array<object>
 * }}
 */
export function computeLeaderboards(participants = [], matches = []) {
  const statsMap = new Map();

  // Initialize every registered participant (even those with 0 matches played)
  for (const p of participants) {
    statsMap.set(p.user_id, {
      userId: p.user_id,
      fullName: p.profiles?.full_name || 'Player',
      avatarUrl: p.profiles?.avatar_url || null,
      matchesPlayed: 0,
      wins: 0,
      losses: 0,
      setsWon: 0,
      setsLost: 0,
      totalMarks: 0,
      averageMarks: 0,
    });
  }

  // Accumulate match results
  for (const m of matches) {
    const p1 = statsMap.get(m.player1_id);
    const p2 = statsMap.get(m.player2_id);

    const p1Won = m.player1_sets === 2;
    const p1Marks = p1Won ? (m.player2_sets === 0 ? 3 : 2) : (m.player1_sets === 1 ? 1 : 0);
    const p2Marks = !p1Won ? (m.player1_sets === 0 ? 3 : 2) : (m.player2_sets === 1 ? 1 : 0);

    if (p1) {
      p1.matchesPlayed += 1;
      p1.wins += p1Won ? 1 : 0;
      p1.losses += p1Won ? 0 : 1;
      p1.setsWon += m.player1_sets;
      p1.setsLost += m.player2_sets;
      p1.totalMarks += p1Marks;
    }

    if (p2) {
      p2.matchesPlayed += 1;
      p2.wins += !p1Won ? 1 : 0;
      p2.losses += !p1Won ? 0 : 1;
      p2.setsWon += m.player2_sets;
      p2.setsLost += m.player1_sets;
      p2.totalMarks += p2Marks;
    }
  }

  // Compute averages rounded to 2 decimal places
  const allStats = Array.from(statsMap.values()).map((player) => ({
    ...player,
    averageMarks:
      player.matchesPlayed > 0
        ? Number((player.totalMarks / player.matchesPlayed).toFixed(2))
        : 0,
  }));

  // 1. Total Leaderboard: Sort by Total Marks -> Set Difference -> Wins
  const totalLeaderboard = [...allStats].sort((a, b) => {
    if (b.totalMarks !== a.totalMarks) return b.totalMarks - a.totalMarks;
    const diffA = a.setsWon - a.setsLost;
    const diffB = b.setsWon - b.setsLost;
    if (diffB !== diffA) return diffB - diffA;
    return b.wins - a.wins;
  });

  // 2. Average Leaderboard: Sort by Average Marks -> Total Marks -> Matches Played
  const averageLeaderboard = [...allStats].sort((a, b) => {
    if (b.averageMarks !== a.averageMarks) return b.averageMarks - a.averageMarks;
    if (b.totalMarks !== a.totalMarks) return b.totalMarks - a.totalMarks;
    return b.matchesPlayed - a.matchesPlayed;
  });

  return { totalLeaderboard, averageLeaderboard };
}