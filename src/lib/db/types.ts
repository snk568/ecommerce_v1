/** A string that must be supplied in both site languages. */
export type Localized = {
  en: string;
  ta: string;
};

/** An image held in ImageKit. `fileId` is what deletion needs. */
export type StoredImage = {
  fileId: string;
  filePath: string;
  url: string;
  width: number;
  height: number;
};
