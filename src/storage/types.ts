/** Where text is kept on the device. Implement this to store data somewhere else, such as a server. */
export interface Storage {
  get(key: string): Promise<string | null>
  set(key: string, value: string): Promise<void>
  remove(key: string): Promise<void>
  /** Reports changes made by another tab or device. Returns a function that stops it. */
  watch?(key: string, onChange: () => void): () => void
}
