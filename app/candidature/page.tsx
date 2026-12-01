import type { Metadata } from "next";
import { Navigation } from "@/components/landing/navigation";
import { FooterSection } from "@/components/landing/footer-section";
import { InternshipApplicationForm } from "@/components/landing/internships-section";

export const metadata: Metadata = {
  title: "Internship application | H2A Group",
  description: "Apply for an internship at H2A Group. Share your details, CV, and cover letter with our team.",
};

export default function CandidaturePage() {
  return (
    <div className="candidature-page">
      <Navigation solid />
      <main>
        <section className="candidature-hero" aria-labelledby="application-title">
          <div className="candidature-hero-inner">
            <p className="candidature-eyebrow">Internship application</p>
            <h1 id="application-title">Submit your<br /><span>application.</span></h1>
            <p className="candidature-intro">Join H2A and take your first steps in technology.<br />{" "}Share your ambition. Build your future with us.</p>
          </div>
        </section>
        <InternshipApplicationForm />
      </main>
      <FooterSection homeLinks />
    </div>
  );
}
