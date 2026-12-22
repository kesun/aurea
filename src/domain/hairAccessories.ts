export const accessoryGroups = {
  'Clips & clasps': ['Alligator clip', 'Banana clip', 'Barrette', 'Claw clip', 'Duckbill clip', 'Snap clip'],
  'Pins, sticks & combs': ['Pin', 'Bobby pin', 'U-pin', 'Spin pin', 'Hair stick', 'Hair fork', 'Comb'],
  'Ties & wraps': ['Elastic', 'Spiral hair tie', 'Hair bungee', 'Scrunchie', 'Ribbon', 'Scarf'],
  'Bands & cuffs': ['Headband', 'Elastic headband', 'Hair cuff'],
  'Bun supports': ['Bun donut', 'Bun maker', 'Hair net'],
}

// Keep existing records readable until the Windows inventory is reviewed.
export const previousAccessories: Record<string, { type: string; decoration?: string; size?: string }> = {
  Hairpin: { type: 'Pin' },
  'Pearl pin': { type: 'Pin', decoration: 'Pearl' },
  Bow: { type: 'Clip', decoration: 'Bow' },
  'Flower clip': { type: 'Clip', decoration: 'Flower' },
  'Butterfly clip': { type: 'Clip', decoration: 'Butterfly' },
  'Mini clip': { type: 'Clip', size: 'Mini' },
  'Oversized statement lace scrunchie': { type: 'Scrunchie', size: 'Oversized', decoration: 'Lace' },
  'Jumbo statement lace scrunchie': { type: 'Scrunchie', size: 'Jumbo', decoration: 'Lace' },
}
