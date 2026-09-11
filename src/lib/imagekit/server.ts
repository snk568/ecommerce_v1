import ImageKit from 'imagekit';

let client: ImageKit | null = null;

/**
 * ImageKit does storage, delivery and on-the-fly transformation in one service,
 * so the app stores a single original and asks for whatever size it needs at
 * render time through URL parameters. No resized variants to generate, track or
 * clean up.
 */
export function getImageKit(): ImageKit {
  if (client) return client;

  const publicKey = process.env.IMAGEKIT_PUBLIC_KEY;
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  const urlEndpoint = process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT;

  if (!publicKey || !privateKey || !urlEndpoint) {
    throw new Error(
      'ImageKit is not configured. See docs/SETUP.md for the three IMAGEKIT variables.'
    );
  }

  client = new ImageKit({ publicKey, privateKey, urlEndpoint });
  return client;
}

export type UploadAuth = {
  token: string;
  expire: number;
  signature: string;
  publicKey: string;
  folder: string;
};

/**
 * Short-lived credentials that let the browser upload straight to ImageKit.
 *
 * The private key never leaves the server — it only ever signs. The browser
 * gets a token valid for a few minutes and for one upload, so a leaked token is
 * useless almost immediately.
 */
export function createUploadAuth(): UploadAuth {
  const imagekit = getImageKit();
  // Just under ImageKit's 60-minute ceiling is pointless; an upload starts
  // within seconds of the click, so keep the window tight.
  const expire = Math.floor(Date.now() / 1000) + 5 * 60;
  const auth = imagekit.getAuthenticationParameters(undefined, expire);

  return {
    ...auth,
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY as string,
    folder: '/products',
  };
}

export async function deleteImage(fileId: string): Promise<void> {
  await getImageKit().deleteFile(fileId);
}
