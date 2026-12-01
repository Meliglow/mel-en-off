// Plain checks (no node:net) so this also runs in the request proxy.
const V4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/
function isIP(ip: string): 0 | 4 | 6 {
  if (V4.test(ip)) return 4
  if (!/^[0-9a-f:.]+$/i.test(ip) || !ip.includes(':') || ip.length > 45) return 0
  const doubles = ip.split('::').length - 1
  if (doubles > 1) return 0
  const tail = ip.match(/(\d+\.\d+\.\d+\.\d+)$/)
  if (tail && !V4.test(tail[1])) return 0
  const groups = ip.replace(/(\d+\.\d+\.\d+\.\d+)$/, '0:0').split(':').filter(g => g !== '')
  if (groups.some(g => g.length > 4)) return 0
  return (doubles ? groups.length < 8 : groups.length === 8) ? 6 : 0
}

// Published Cloudflare edge ranges (https://www.cloudflare.com/ips/).
// cf-connecting-ip is only trusted when the request really arrived from one of them;
// otherwise anyone reaching the Railway origin directly could invent a new IP per request.
const CLOUDFLARE_V4 = ['173.245.48.0/20','103.21.244.0/22','103.22.200.0/22','103.31.4.0/22','141.101.64.0/18','108.162.192.0/18','190.93.240.0/20','188.114.96.0/20','197.234.240.0/22','198.41.128.0/17','162.158.0.0/15','104.16.0.0/13','104.24.0.0/14','172.64.0.0/13','131.0.72.0/22']
const CLOUDFLARE_V6 = ['2400:cb00::/32','2606:4700::/32','2803:f800::/32','2405:b500::/32','2405:8100::/32','2a06:98c0::/29','2c0f:f248::/32']

function v4ToBigInt(ip: string) { return ip.split('.').reduce((n, part) => (n << BigInt(8)) + BigInt(Number(part)), BigInt(0)) }
function v6ToBigInt(ip: string) {
  let address = ip.toLowerCase()
  const embedded = address.match(/(\d+\.\d+\.\d+\.\d+)$/)
  if (embedded) { const v = Number(v4ToBigInt(embedded[1])); address = address.slice(0, -embedded[1].length) + (v >>> 16).toString(16) + ':' + (v & 0xffff).toString(16) }
  const [head, tail] = address.split('::')
  const left = head ? head.split(':') : [], right = tail !== undefined && tail ? tail.split(':') : []
  const groups = tail !== undefined ? [...left, ...Array(8 - left.length - right.length).fill('0'), ...right] : left
  return groups.reduce((n, g) => (n << BigInt(16)) + BigInt(parseInt(g || '0', 16)), BigInt(0))
}
function inRange(ip: string, cidr: string, version: 4 | 6) {
  const [base, bitsText] = cidr.split('/'), bits = BigInt(Number(bitsText)), size = version === 4 ? BigInt(32) : BigInt(128)
  const toInt = version === 4 ? v4ToBigInt : v6ToBigInt
  const shift = size - bits
  return (toInt(ip) >> shift) === (toInt(base) >> shift)
}
function normalise(raw: string | null | undefined) {
  const ip = (raw || '').trim().replace(/^::ffff:(?=\d+\.\d+\.\d+\.\d+$)/i, '')
  return isIP(ip) ? ip : ''
}
export function isCloudflareAddress(raw: string) {
  const ip = normalise(raw), version = isIP(ip)
  if (version === 4) return CLOUDFLARE_V4.some(c => inRange(ip, c, 4))
  if (version === 6) return CLOUDFLARE_V6.some(c => inRange(ip, c, 6))
  return false
}

// The hosting edge (Railway) records the connecting peer in x-real-ip and appends it last to
// x-forwarded-for. Visitors can only control the earlier entries.
export function clientAddress(headers: Headers): string {
  const forwarded = (headers.get('x-forwarded-for') || '').split(',').map(normalise).filter(Boolean)
  const peer = normalise(headers.get('x-real-ip')) || forwarded[forwarded.length - 1] || ''
  const cloudflare = normalise(headers.get('cf-connecting-ip'))
  if (cloudflare && peer && isCloudflareAddress(peer)) return cloudflare
  return peer || 'unknown'
}
