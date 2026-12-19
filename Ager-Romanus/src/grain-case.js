// An independent exercise. No campaign RNG, commands, or writes to saved state.
// A lot of eight issues is always one issue short. Where did the difference arise?
export const stations = [
  ['Trutina et modius', 'Test the measure', 'Balance straight ahead'],
  ['Tabulae', 'Read the tally', 'Desk by the door, beside the lamp'],
  ['Sacci', 'Question the porter', 'Sacks opposite the desk'],
  ['Granarium', 'Sample the grain', 'First bin beyond the desk']
];

export const findings = [
  ['Replace the measure', 'The vessel falls short', 'For every eight fills at fourteen sextarii, you receive only seven standard modii. The keeper brings out a second vessel and you have both tested in public. Nobody can tell you who fixed the false bottom.'],
  ['Correct the tally', 'A line counted twice', 'The same delivery appears twice. The teamster gets his bond back. Before smoothing the wax, the clerk has two witnesses read the old entry aloud.'],
  ['Recover the last load', 'A consignment still on the road', 'The tally was made at dispatch. A boy leads you to a broken axle beyond the gate. There is still time to bring the last sacks under cover.'],
  ['Separate damaged grain', 'The cost of damp', 'The tally recorded sound grain on arrival. The sweepings account for the difference. You order the damp boards lifted before another load comes in.']
];

export function grainCase(cause, size) {
  const full = 8 * size, sound = 7 * size;
  return { cause, full, sound, size, capacity: cause === 0 ? 14 : 16, clues: [
    cause === 0 ? 'Fourteen level sextarii fill the wooden vessel. A thin second floor is wedged above its base.' :
      'Sixteen level sextarii fill the vessel exactly. Its base is sound. Both pans hang true when empty.',
    cause === 1 ? 'Eight lines in the wax. The last two name the same driver, cart and hour. Both carry the same nick in the seal.' :
      'Eight dispatches under eight distinct seals. A note in the margin reads “entered at the yard, before departure”.',
    cause === 2 ? '“I cut seven different seals. I waited at the gate until dark for the eighth. They told me a wheel had split.”' :
      cause === 1 ? '“Seven carts at the yard. I went with the last one. All seven passed through this door.”' :
      '“I cut eight different seals myself. Every sack was dry when we unloaded. Ask the men who carried them.”',
    cause === 3 ? 'The bottom boards are black with damp. By the wall the sweepings of sour, sprouting grain amount to exactly ' + size + ' modii.' :
      'Pale, dry kernels down to the boards. No tunnels, husks or sour smell. The sweepings would fit in your palm.'
  ] };
}

export function verdictPoints(file, verdict, quantity, examined) {
  if (file.cause !== verdict) return 0;
  return 1 + Number(quantity === file.size * 16) + Number(examined <= 2);
}
