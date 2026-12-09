import type { ReactElement } from 'react';

/** Hero headline. @returns banner section */
export function HeroCommandBanner(): ReactElement {
  return (<section className="hero glass" aria-label="Overview">
    <div className="hero-copy">
      <div className="hero-kicker"><span>Live network</span><span className="pulse-dot" /></div>
      <h1>Supply continuity,<br /><em>before it becomes a crisis.</em></h1>
      <p>Predict shortages, intercept expiry waste, and redistribute essential medicine across your network.</p>
    </div>
    <div className="hero-orbit" aria-hidden="true">
      <div className="orbit-ring ring-one" /><div className="orbit-ring ring-two" />
      <div className="orbit-center"><span>LIVE</span><strong>Network</strong></div>
      <i className="orbit-node node-one" /><i className="orbit-node node-two" /><i className="orbit-node node-three" />
    </div>
  </section>);
}
