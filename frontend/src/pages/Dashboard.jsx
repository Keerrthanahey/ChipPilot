import LandingNavbar from "../components/LandingNavbar";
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

function Dashboard() {
  return (
    <div className="landing-page">

      <LandingNavbar />

      <Hero />

      <Stats />

      <DomainCards />

      <Workflow />

      <PpaVisualization />

      <AiRecommendation />

      <PpaComparison />

      <PhysicalDesignSection />

      <ResultsPreview />

      <Footer />

    </div>
  );
}

export default Dashboard;
