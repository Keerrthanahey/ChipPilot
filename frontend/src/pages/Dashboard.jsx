import LandingNavbar from "../components/LandingNavbar";
import SystemStatus from "../components/SystemStatus";
import Hero from "../components/Hero";
import Stats from "../components/Stats";
import DomainCards from "../components/DomainCards";
import Workflow from "../components/Workflow";
import PpaVisualization from "../components/PpaVisualization";
import AiRecommendation from "../components/AiRecommendation";
import PpaComparison from "../components/PpaComparison";
import PhysicalDesignSection from "../components/PhysicalDesignSection";
import ResultsPreview from "../components/ResultsPreview";
import Footer from "../components/Footer";
import SectionDivider from "../components/SectionDivider";

function Dashboard() {
  return (
    <div className="landing-page">

      <LandingNavbar />

      <Hero />

      <div className="section-container" style={{ maxWidth: "1200px", margin: "0 auto", padding: "0 32px" }}>
        <SystemStatus />
      </div>

      <Stats />

      <SectionDivider color="#557cff" />

      <DomainCards />

      <SectionDivider color="#9b7cff" />

      <Workflow />

      <SectionDivider color="#557cff" />

      <PpaVisualization />

      <SectionDivider color="#35d69a" />

      <AiRecommendation />

      <SectionDivider color="#557cff" />

      <PpaComparison />

      <SectionDivider color="#35d69a" />

      <PhysicalDesignSection />

      <SectionDivider color="#9b7cff" />

      <ResultsPreview />

      <SectionDivider color="#557cff" />

      <Footer />

    </div>
  );
}

export default Dashboard;
