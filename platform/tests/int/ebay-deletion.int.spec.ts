import { describe, expect, it } from 'vitest'
import { ebayChallengeResponse } from '@/endpoints/ebayAccountDeletion'

describe('eBay account deletion challenge', () => {
  it('hashes challenge code + token + endpoint URL with SHA-256 (hex)', () => {
    // Expected value computed independently: sha256("abc" + token + url) in Python hashlib.
    expect(
      ebayChallengeResponse('abc', 'tok_1234567890123456789012345678901', 'https://x.test/api/ebay/account-deletion'),
    ).toBe('e28fe2305d7e2f771abb2c61a28d2d9f3b2227869be188106cd5ba9e818d93d2')
  })
})
