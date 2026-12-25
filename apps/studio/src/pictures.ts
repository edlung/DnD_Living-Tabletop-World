import sharp from 'sharp';

/**
 * What the provider sent, made into the pictures a pack has: WebP of the library's sizes, without
 * whatever else the file carried. Only PNG, JPEG and WebP are ever shown to the decoder.
 */
const known = (bytes: Uint8Array): boolean => {
  const at = (offset: number, ...expected: number[]) =>
    expected.every((value, i) => bytes[offset + i] === value);
  return (
    at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a) ||
    at(0, 0xff, 0xd8, 0xff) ||
    (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50))
  );
};
const open = (bytes: Uint8Array) => {
  if (!known(bytes)) throw new Error('pictures: not a picture');
  return sharp(bytes, { limitInputPixels: 40_000_000, failOn: 'error' });
};
const within = (bytes: Uint8Array, longest: number, quality: number): Promise<Buffer> =>
  open(bytes)
    .resize({ width: longest, height: longest, fit: 'inside', withoutEnlargement: true })
    .webp({ quality, effort: 5 })
    .toBuffer();

/** A portrait and its small one, as the pack's heroes have them. */
export async function portraitOf(
  bytes: Uint8Array,
): Promise<{ readonly whole: Uint8Array; readonly small: Uint8Array }> {
  const whole = await within(bytes, 1200, 82);
  return { whole, small: await within(whole, 520, 82) };
}

/** The figure cut to its own edges; null when it did not come on an empty ground. */
export async function figureOf(bytes: Uint8Array): Promise<Uint8Array | null> {
  const { data, info } = await open(bytes)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const alpha = (x: number, y: number) => data[(y * info.width + x) * 4 + 3] ?? 255;
  const [right, bottom] = [info.width - 1, info.height - 1];
  // A miniature has air round it: a painted corner is a picture, not a figure.
  if ([alpha(0, 0), alpha(right, 0), alpha(0, bottom), alpha(right, bottom)].some((a) => a > 12))
    return null;
  const cut = await sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 12 })
    .png()
    .toBuffer();
  return sharp(cut)
    .resize({ width: 480, height: 480, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 84, effort: 5 })
    .toBuffer();
}
