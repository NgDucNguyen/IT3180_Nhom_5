export const PROFILE_MEDIA_FILENAME = /^(?:avatar|cover)-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(jpg|png|webp)$/;

const MEDIA_PREFIX = "/api/auth/media/";
const LEGACY_PREFIX = "/uploads/profiles/";

export function profileMediaUrl(filename: string) {
  return MEDIA_PREFIX + filename;
}

export function profileMediaAliases(url: string) {
  const prefix = [MEDIA_PREFIX, LEGACY_PREFIX].find((candidate) => url.startsWith(candidate));
  if (!prefix) return null;
  const filename = url.slice(prefix.length);
  if (!PROFILE_MEDIA_FILENAME.test(filename)) return null;
  return { filename, urls: [MEDIA_PREFIX + filename, LEGACY_PREFIX + filename] };
}
