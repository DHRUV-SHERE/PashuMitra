import { lazy, Suspense } from "react"
import Navbar from "../components/Common/Navbar"
import Hero from "../components/Common/Hero"
import HomeIntro from "../components/Common/HomeIntro"
import Seo from "../seo/Seo"
import { pageSeo } from "../seo/routes"

// Below-the-fold sections load in their own chunks so the hero paints first.
const HowItWorks = lazy(() => import("../components/Common/HowItWorks"))
const Features = lazy(() => import("../components/Common/Features"))
const WhyToChoose = lazy(() => import("../components/Common/WhyToChoose"))
const HomeFaq = lazy(() => import("../components/Common/HomeFaq"))
const ProjectInfo = lazy(() => import("../components/Common/ProjectInfo"))
const Roles = lazy(() => import("../components/Roles"))
const Footer = lazy(() => import("../components/Footer"))

// Reserves space while a section chunk loads, to avoid layout shift.
const Reserve = ({ h }) => <div aria-hidden="true" style={{ minHeight: h }} />

const Home = () => {
  return (
    <div className="w-full bg-white">
      <Seo {...pageSeo("/")} />
      <Navbar />
      <main>
        <Hero />
        <HomeIntro />
        <Suspense fallback={<Reserve h={640} />}>
          <HowItWorks />
          <Features />
          <WhyToChoose />
          <HomeFaq />
          <ProjectInfo />
          <Roles />
        </Suspense>
      </main>
      <Suspense fallback={<Reserve h={320} />}>
        <Footer />
      </Suspense>
    </div>
  )
}

export default Home
