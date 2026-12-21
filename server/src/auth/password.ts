import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto'

// scrypt is built into Node, so there's no package to install. It's slow and
// memory-hungry on purpose, which makes guessing passwords from a stolen database
// expensive. These settings are one of OWASP's recommended scrypt options and use
// about 32 MB per hash.
const COST = 2 ** 15
const BLOCK_SIZE = 8
const PARALLELISM = 3
const KEY_LENGTH = 64

// Node's callback-style scrypt, wrapped in a promise so it can be awaited.
function deriveKey(password: string, salt: Buffer, options: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    // maxmem is Node's safety limit; the default (32 MB) is just too small for these settings.
    scrypt(password, salt, KEY_LENGTH, { ...options, maxmem: 64 * 1024 * 1024 }, (error, key) => {
      if (error) reject(error)
      else resolve(key)
    })
  })
}

// Returns a string like "scrypt$32768$8$3$<salt>$<hash>". The settings are stored
// with the hash, so they can be raised later without breaking existing accounts.
export async function hashPassword(password: string): Promise<string> {
  // A random salt per account: two people with the same password get different hashes.
  const salt = randomBytes(16)
  const key = await deriveKey(password, salt, { N: COST, r: BLOCK_SIZE, p: PARALLELISM })
  return ['scrypt', COST, BLOCK_SIZE, PARALLELISM, salt.toString('base64'), key.toString('base64')].join('$')
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algorithm, cost, blockSize, parallelism, salt, hash] = stored.split('$')
  if (algorithm !== 'scrypt' || !salt || !hash) return false

  const expected = Buffer.from(hash, 'base64')
  const actual = await deriveKey(password, Buffer.from(salt, 'base64'), {
    N: Number(cost),
    r: Number(blockSize),
    p: Number(parallelism),
  })
  // Compares every byte, however early a difference is, so the time taken
  // doesn't hint at how close a guess was.
  return timingSafeEqual(actual, expected)
}
