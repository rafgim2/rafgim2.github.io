export const SERIES_TARGET = 3;
export const winsOf = (value) => Number.isInteger(value) ? Math.min(SERIES_TARGET, Math.max(0,value)) : 0;
export const isSeriesPoint = (value) => winsOf(value) === SERIES_TARGET - 1;
export const awardLocalRound = (ledger, playerIndex) => {
 if (!Number.isInteger(playerIndex) || playerIndex<0 || playerIndex>=ledger.length || ledger.some(x=>winsOf(x)===SERIES_TARGET)) return false;
 ledger[playerIndex] = winsOf(ledger[playerIndex])+1;
 return ledger[playerIndex]===SERIES_TARGET;
};
export const seriesEnded = (r) => r?.seriesTarget===SERIES_TARGET && r.seriesChampion!=null && r.seriesChampion===r.winner;
