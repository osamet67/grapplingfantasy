// Fantasy BJJ Scoring Engine
// Based on Official League Rulebook v2.0

export interface MatchData {
  athleteName: string;
  eventName: string;
  eventTier: 'major' | 'regional' | 'minor' | 'superfight';
  result: 'win' | 'loss' | 'dq_win' | 'walkover_win' | 'bye' | 'no_show';
  method?: 'submission' | 'points_10plus' | 'points_2_9' | 'advantages' | 'ref_decision' | 'none';
  opponentTier?: 'higher' | 'same' | 'lower' | 'famous';
  isPodiumGold?: boolean;
  isPodiumSilver?: boolean;
  isPodiumBronze?: boolean;
}

export interface ScoreBreakdown {
  base: number;
  methodBonus: number;
  opponentBonus: number;
  multiplier: number;
  podiumBonus: number;
  total: number;
}

const EVENT_MULTIPLIERS: Record<string, number> = {
  major: 2.0,      // Worlds, ADCC, Euros, Pans
  regional: 1.5,   // Grand Slams, big Opens
  minor: 1.0,
  superfight: 1.0,
};

export function calculateScore(match: MatchData): ScoreBreakdown {
  let base = 0;
  let methodBonus = 0;
  let opponentBonus = 0;
  let podiumBonus = 0;

  // 5.1 Base Points
  switch (match.result) {
    case 'win':
      base = 10;
      break;
    case 'dq_win':
    case 'walkover_win':
      base = 5;
      break;
    case 'loss':
    case 'bye':
    case 'no_show':
      base = 0;
      break;
  }

  // 5.2 Method Bonus (only for wins)
  if (match.result === 'win' && match.method) {
    switch (match.method) {
      case 'submission':
        methodBonus = 8;
        break;
      case 'points_10plus':
        methodBonus = 5;
        break;
      case 'points_2_9':
        methodBonus = 2;
        break;
      case 'advantages':
        methodBonus = 1;
        break;
      case 'ref_decision':
      case 'none':
        methodBonus = 0;
        break;
    }
  }

  // 5.3 Strength-of-Opponent Bonus (only for wins)
  if ((match.result === 'win' || match.result === 'dq_win' || match.result === 'walkover_win') && match.opponentTier) {
    switch (match.opponentTier) {
      case 'higher':
        opponentBonus = 6;
        break;
      case 'same':
        opponentBonus = 2;
        break;
      case 'famous':
        opponentBonus = 4;
        break;
      case 'lower':
        opponentBonus = 0;
        break;
    }
  }

  // 5.4 Tournament Multiplier
  const multiplier = EVENT_MULTIPLIERS[match.eventTier] || 1.0;

  // 5.5 Podium Bonuses
  if (match.isPodiumGold) podiumBonus = 15;
  else if (match.isPodiumSilver) podiumBonus = 10;
  else if (match.isPodiumBronze) podiumBonus = 5;

  // Calculate total: (base + method + opponent) * multiplier + podium
  const subtotal = (base + methodBonus + opponentBonus) * multiplier;
  const total = Math.round(subtotal + podiumBonus);

  return {
    base,
    methodBonus,
    opponentBonus,
    multiplier,
    podiumBonus,
    total,
  };
}

// Parse a text blob of match results
// Expected format (flexible):
// ATHLETE: Gordon Ryan
// EVENT: ADCC 2024 (MAJOR)
// RESULT: WIN by SUBMISSION vs higher seed
// PODIUM: GOLD
// ---
export function parseMatchResults(text: string): MatchData[] {
  const results: MatchData[] = [];
  const blocks = text.split(/---+|\n\n\n+/).filter(b => b.trim());

  for (const block of blocks) {
    const lines = block.trim().split('\n').map(l => l.trim()).filter(Boolean);
    
    let athleteName = '';
    let eventName = '';
    let eventTier: MatchData['eventTier'] = 'minor';
    let result: MatchData['result'] = 'loss';
    let method: MatchData['method'] = 'none';
    let opponentTier: MatchData['opponentTier'] | undefined;
    let isPodiumGold = false;
    let isPodiumSilver = false;
    let isPodiumBronze = false;

    for (const line of lines) {
      const lower = line.toLowerCase();

      // Parse athlete name
      if (lower.startsWith('athlete:') || lower.startsWith('name:')) {
        athleteName = line.split(':').slice(1).join(':').trim();
      }

      // Parse event
      if (lower.startsWith('event:') || lower.startsWith('competition:')) {
        const eventPart = line.split(':').slice(1).join(':').trim();
        eventName = eventPart.replace(/\(.*\)/, '').trim();
        
        if (lower.includes('major') || lower.includes('worlds') || lower.includes('adcc') || lower.includes('euros') || lower.includes('pans')) {
          eventTier = 'major';
        } else if (lower.includes('regional') || lower.includes('grand slam') || lower.includes('open')) {
          eventTier = 'regional';
        } else if (lower.includes('superfight')) {
          eventTier = 'superfight';
        }
      }

      // Parse result
      if (lower.startsWith('result:') || lower.startsWith('match:')) {
        const resultPart = lower;
        
        if (resultPart.includes('win')) {
          if (resultPart.includes('dq') || resultPart.includes('disqualif')) {
            result = 'dq_win';
          } else if (resultPart.includes('walkover') || resultPart.includes('walk over') || resultPart.includes('wo')) {
            result = 'walkover_win';
          } else {
            result = 'win';
          }
        } else if (resultPart.includes('loss') || resultPart.includes('lost')) {
          result = 'loss';
        } else if (resultPart.includes('bye')) {
          result = 'bye';
        } else if (resultPart.includes('no show') || resultPart.includes('no-show')) {
          result = 'no_show';
        }

        // Parse method
        if (resultPart.includes('submission') || resultPart.includes('sub') || resultPart.includes('tap')) {
          method = 'submission';
        } else if (resultPart.includes('10+') || resultPart.includes('10 point') || resultPart.includes('dominant')) {
          method = 'points_10plus';
        } else if (resultPart.includes('points') || resultPart.includes('decision')) {
          if (resultPart.includes('ref decision') || resultPart.includes('referee')) {
            method = 'ref_decision';
          } else {
            method = 'points_2_9';
          }
        } else if (resultPart.includes('advantage')) {
          method = 'advantages';
        }

        // Parse opponent tier
        if (resultPart.includes('higher seed') || resultPart.includes('higher-seed') || resultPart.includes('upset')) {
          opponentTier = 'higher';
        } else if (resultPart.includes('same') || resultPart.includes('equal')) {
          opponentTier = 'same';
        } else if (resultPart.includes('lower')) {
          opponentTier = 'lower';
        } else if (resultPart.includes('famous') || resultPart.includes('star') || resultPart.includes('name')) {
          opponentTier = 'famous';
        }
      }

      // Parse podium
      if (lower.startsWith('podium:') || lower.startsWith('medal:') || lower.startsWith('place:')) {
        if (lower.includes('gold') || lower.includes('1st') || lower.includes('first') || lower.includes('champion')) {
          isPodiumGold = true;
        } else if (lower.includes('silver') || lower.includes('2nd') || lower.includes('second')) {
          isPodiumSilver = true;
        } else if (lower.includes('bronze') || lower.includes('3rd') || lower.includes('third')) {
          isPodiumBronze = true;
        }
      }
    }

    if (athleteName && eventName) {
      results.push({
        athleteName,
        eventName,
        eventTier,
        result,
        method,
        opponentTier,
        isPodiumGold,
        isPodiumSilver,
        isPodiumBronze,
      });
    }
  }

  return results;
}

// Get tier label for display
export function getTierLabel(tier: string): string {
  switch (tier) {
    case 'major': return '×2.0 Major';
    case 'regional': return '×1.5 Regional';
    case 'minor': return '×1.0 Minor';
    case 'superfight': return '×1.0 Superfight';
    default: return tier;
  }
}

// Get result label for display
export function getResultLabel(result: string): string {
  switch (result) {
    case 'win': return 'Win';
    case 'loss': return 'Loss';
    case 'dq_win': return 'DQ Win';
    case 'walkover_win': return 'Walkover';
    case 'bye': return 'Bye';
    case 'no_show': return 'No Show';
    default: return result;
  }
}

// Get method label for display
export function getMethodLabel(method: string): string {
  switch (method) {
    case 'submission': return 'Submission (+8)';
    case 'points_10plus': return '10+ Points (+5)';
    case 'points_2_9': return 'Points (+2)';
    case 'advantages': return 'Advantages (+1)';
    case 'ref_decision': return 'Ref Decision (+0)';
    default: return '-';
  }
}
