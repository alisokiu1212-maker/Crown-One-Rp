const DEFAULT_STATE = {
  player: { faction: 'civilian', rank: 0, duty: false, vehicle: null },
  members: {},
  grantedCodes: []
};
const RANKS = {
  police: ['Recruit', 'Officer', 'Senior Officer', 'Sergeant', 'Lieutenant', 'Captain', 'Chief'],
  army: ['Cadet', 'Private', 'Corporal', 'Sergeant', 'Lieutenant', 'Commander', 'General'],
  medical: ['Trainee', 'Paramedic', 'Senior Paramedic', 'Supervisor', 'Doctor', 'Medical Director'],
  civilian: ['Citizen']
};
export class FactionStore {
  constructor() {
    try { this.state = { ...DEFAULT_STATE, ...JSON.parse(localStorage.getItem('crown-one-state') || '{}') }; }
    catch { this.state = structuredClone(DEFAULT_STATE); }
  }
  save() { localStorage.setItem('crown-one-state', JSON.stringify(this.state)); }
  setFaction(id, faction) {
    if (!['police', 'army', 'medical', 'civilian'].includes(faction)) throw new Error('Invalid faction');
    const player = id === 'player' ? this.state.player : (this.state.members[id] ||= {});
    player.faction = faction; player.rank = 0; this.save(); return player;
  }
  setRank(id, rank) {
    const player = id === 'player' ? this.state.player : (this.state.members[id] ||= {});
    const names = RANKS[player.faction] || RANKS.civilian;
    if (!Number.isInteger(rank) || rank < 0 || rank >= names.length) throw new Error('Rank out of range');
    player.rank = rank; this.save(); return names[rank];
  }
  grantCode(code) {
    if (!/^[A-Z0-9-]{4,24}$/i.test(code)) throw new Error('Invalid code format');
    if (!this.state.grantedCodes.includes(code)) this.state.grantedCodes.push(code);
    this.save();
  }
  getRanks(faction) { return RANKS[faction] || []; }
}
