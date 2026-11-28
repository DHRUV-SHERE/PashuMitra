import Navbar from "../components/Common/Navbar"
import Hero from "../components/Common/Hero"
import HowItWorks from "../components/Common/HowItWorks"
import Features from "../components/Common/Features"
import WhyToChoose from "../components/Common/WhyToChoose"
import Roles from "../components/Roles"
import Footer from "../components/Footer"
import ProjectInfo from "../components/Common/ProjectInfo"
import HomeIntro from "../components/Common/HomeIntro"
import HomeFaq from "../components/Common/HomeFaq"
import Seo from "../seo/Seo"
import { pageSeo } from "../seo/routes"

const Home = () => {
  return (
    <div className="w-full bg-white">
      <Seo {...pageSeo("/")} />
      <Navbar />
      <main>
        <Hero />
        <HomeIntro />
        <HowItWorks />
        <Features />
        <WhyToChoose />
        <HomeFaq />
        <ProjectInfo />
        <Roles />
      </main>
      <Footer />
    </div>
  )
}

export default Home
