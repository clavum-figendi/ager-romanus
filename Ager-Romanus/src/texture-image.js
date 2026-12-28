// A DOM image can force synchronous conversion during texSubImage2D.
// WebGL ignores UNPACK_FLIP_Y on bitmaps, so request the same orientation
// as Three's default Texture.flipY at decode time. Only for upright atlases.
export async function textureImage(image) {
  try {
    if (typeof createImageBitmap === 'function')
      return await createImageBitmap(image, {imageOrientation:'flipY', premultiplyAlpha:'none', colorSpaceConversion:'none'});
    await image.decode?.();
  } catch { /* Older browsers can upload the original image. */ }
  return image;
}
