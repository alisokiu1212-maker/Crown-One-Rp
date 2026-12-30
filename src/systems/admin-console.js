export class AdminConsole {
  constructor(factions, vehicles, output) {
    this.factions = factions; this.vehicles = vehicles; this.output = output;
  }
  log(message) {
    this.output.textContent = `${message}\n${this.output.textContent}`.slice(0, 3000);
  }
  execute(raw) {
    const [command, ...args] = raw.trim().split(/\s+/);
    try {
      if (command === '/setfaction') {
        if (args.length !== 2) throw new Error('Usage: /setfaction player police|army|medical|civilian');
        this.factions.setFaction(args[0], args[1]); this.log(`Faction updated: ${args[0]} -> ${args[1]}`);
      } else if (command === '/setrank') {
        if (args.length !== 2) throw new Error('Usage: /setrank player rank_number');
        const rank = Number(args[1]); const name = this.factions.setRank(args[0], rank); this.log(`Rank updated: ${name}`);
      } else if (command === '/spawnveh') {
        if (args.length !== 1 || !['police', 'army', 'ambulance', 'sport'].includes(args[0])) throw new Error('Usage: /spawnveh police|army|ambulance|sport');
        this.vehicles.spawn(args[0]); this.log(`Vehicle spawned: ${args[0]}`);
      } else if (command === '/grantcode') {
        if (args.length !== 1) throw new Error('Usage: /grantcode CODE');
        this.factions.grantCode(args[0]); this.log('Local test code saved.');
      } else {
        throw new Error('Unknown command');
      }
    } catch (error) { this.log(`ERROR: ${error.message}`); }
  }
}
