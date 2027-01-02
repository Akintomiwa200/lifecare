import { FeaturesSection } from "./features-section";
import { HomeCta } from "./home-cta";
import { ConnectedCareSection } from "./connected-care-section";
import { HealthPathSection } from "./health-path-section";
import { HeroSection } from "./hero";
import { OurApproachSection, OurGoalsSection, OurTeamSection, ProductionSection } from "./showcase-sections";

export function HomeSections() {
  return <>
    <HeroSection />
    <HealthPathSection />
    <OurApproachSection />
    <ProductionSection />
    <OurGoalsSection />
    <OurTeamSection />
    <ConnectedCareSection />
    <FeaturesSection />
    <HomeCta />
  </>;
}
