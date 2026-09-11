import { z } from 'zod';

export const deleteImageSchema = z.object({
  // ImageKit file ids are opaque hex strings. Constraining the shape stops a
  // malformed value reaching the API at all.
  fileId: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/, 'invalidKey'),
});
