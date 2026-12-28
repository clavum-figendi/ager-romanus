/**
 * A picture for the GPU, decoded away from the page. An <img> is decoded where it is first used, and a town stands still for as
 * long as its atlas takes. WebGL ignores UNPACK_FLIP_Y on bitmaps, so the picture is turned here as Three turns its textures.
 */
export async function textureImage(url, priority = 'auto') {
  try {
    const blob = await (await fetch(String(url), { priority })).blob();
    return await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  } catch {
    // Where a file may not be fetched, the page reads the picture itself.
    const image = new Image(); image.src = url; await image.decode?.(); return image;
  }
}
