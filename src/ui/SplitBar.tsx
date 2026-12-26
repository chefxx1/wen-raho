/** A bar in two parts: what was paid in dollars and what was paid in liras. `of` is the value that fills the width. */
export function SplitBar({ usd, lbp, of = usd + lbp }: { usd: number; lbp: number; of?: number }) {
  const width = (part: number) => `${of ? (part / of) * 100 : 0}%`
  return (
    <i className="split-bar">
      {usd > 0 && <b data-money="usd" style={{ width: width(usd) }} />}
      {lbp > 0 && <b data-money="lbp" style={{ width: width(lbp) }} />}
    </i>
  )
}
