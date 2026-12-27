// Data that the builds take out of the script (tools/lean-media.mjs): a file beside the hosted page, or a block of the
// single file. Run from the sources, the same data is still text inside its module, and nothing here is called.
/** The bytes at `at`: an address, or `{ block }`. `priority` is that of the network. */
export async function looseBytes(at, priority = 'auto') {
  if (typeof at !== 'string') return document.getElementById(at.block).readBytes();
  const response = await fetch(new URL(at, document.baseURI), { priority }); if (!response.ok) throw new Error(`${at} could not be fetched (${response.status})`);
  return new Uint8Array(await response.arrayBuffer());
}
