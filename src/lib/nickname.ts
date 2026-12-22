/** Same rules as the backend, for instant feedback; the server still decides. */
export function cleanNickname(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ')
}

export function nicknameError(raw: string): string | null {
  const length = [...cleanNickname(raw)].length
  if (length < 2 || length > 15) return 'Takma ad 2 ile 15 karakter arasında olmalı.'
  if (!/^[\p{L}\p{N}_ .-]+$/u.test(cleanNickname(raw)))
    return 'Yalnızca harf, rakam, boşluk ve _ - . kullanabilirsin.'
  return null
}
