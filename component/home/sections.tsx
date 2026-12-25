import { BarChart3, Building2, Stethoscope, Workflow } from "lucide-react";
import { ActionBanner, ContentSection, FeatureCard, SectionHeading } from "./primitives";
import { HeroSection, HospitalDashboardPreview } from "./hero";

const features = [
  { icon: <Stethoscope size={21} />, title: "Clinical care, connected", description: "Give care teams a shared view of every patient journey, from first visit through follow-up." },
  { icon: <Workflow size={21} />, title: "Hospital operations in sync", description: "Coordinate scheduling, beds, diagnostics, pharmacy, and teams from one operating picture." },
  { icon: <BarChart3 size={21} />, title: "Clearer decisions", description: "Turn live operational and financial signals into the next right action for your organization." },
];

export function HomeSections() {
  return <>
    <HeroSection
      title={<>Smart <span className="mx-1 inline-flex translate-y-[-0.06em] items-center justify-center rounded-full bg-teal-700 px-4 py-2 text-white sm:px-5 sm:py-3"><Building2 className="h-6 w-6 sm:h-8 sm:w-8" strokeWidth={1.7} /></span> Hospital<br className="hidden sm:block" /> <span className="text-teal-700">Management, Simplified</span></>}
      description="Manage patients, staff, billing, and operations from one powerful cloud platform."
      primaryAction={{ label: "Get Started", href: "/dashboard" }}
      secondaryAction={{ label: "Request Demo", href: "#contact" }}
      preview={<HospitalDashboardPreview />}
    />
    <ContentSection id="about">
      <div className="grid gap-7 md:grid-cols-[0.8fr_1.2fr] md:items-end">
        <SectionHeading eyebrow="A better way to deliver care" title="Your hospital, connected end to end." />
        <p className="max-w-2xl text-base leading-7 text-slate-600">Lifecare brings the moving parts of modern healthcare into alignment. Give people a clearer view of what is happening and the tools to act together.</p>
      </div>
    </ContentSection>
    <ContentSection id="features" tone="soft">
      <SectionHeading eyebrow="One platform, in step" title="Everything your teams need to move care forward." />
      <div className="mt-9 grid gap-4 md:grid-cols-3">{features.map((feature) => <FeatureCard key={feature.title} {...feature} />)}</div>
    </ContentSection>
    <ContentSection id="pricing">
      <ActionBanner eyebrow="Made to fit your organization" title="A platform that grows with your care network." description="Choose the capabilities your teams need today and expand as your organization evolves." action={{ label: "Request a conversation", href: "#contact" }} />
    </ContentSection>
  </>;
}
