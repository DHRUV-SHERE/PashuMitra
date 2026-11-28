import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import resources from "../../resource";
import { useNavigate } from "react-router-dom";

const slides = [
  {
    id: 1,
    image: resources.Common_Hero_1.src,
    width: 600,
    height: 315,
    titleParts: {
      before: "Connecting Rural ",
      highlight: "Healthcare",
      after: "",
    },
    subtitle:
      "Bridging the gap between farmers, veterinary doctors, and medical stores for better livestock health management",
    primaryCta: "Who We Are",
    secondaryCta: "Get Started",
    primaryRoute: "/about",
    secondaryRoute: "/signup/farmer",
  },
  {
    id: 2,
    image: resources.Common_Hero_2.src,
    width: 600,
    height: 337,
    titleParts: {
      before: "Expert ",
      highlight: "Consultation",
      after: " at Your Fingertips",
    },
    subtitle:
      "Access verified veterinary doctors for real-time consultation and professional medical advice for your livestock",
    primaryCta: "Find Doctors",
    secondaryCta: "Learn More",
    primaryRoute: "/login",
    secondaryRoute: "/about",
  },
  {
    id: 3,
    image: resources.Farmer_Hero_3.src,
    width: 1600,
    height: 1067,
    titleParts: {
      before: "Smart ",
      highlight: "Medicine",
      after: " Delivery",
    },
    subtitle:
      "Efficient transport-based delivery system ensuring timely access to essential veterinary medicines",
    primaryCta: "Order Now",
    secondaryCta: "View Stores",
    primaryRoute: "/login",
    secondaryRoute: "/signup/farmer",
  },
];

export const HeroCarousel = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  return (
    <section aria-label="Highlights" className="relative h-[100svh] min-h-[560px] overflow-hidden">
      <h1 className="sr-only">
        PashuMitra: livestock healthcare platform for farmers, veterinary doctors and
        medical stores in India
      </h1>
      {slides.map((slide, index) => (
        <div
          key={slide.id}
          aria-hidden={index !== currentSlide}
          className={`absolute inset-0 transition-transform duration-500 ease-in-out ${
            index === currentSlide
              ? "translate-x-0"
              : index < currentSlide
              ? "-translate-x-full"
              : "translate-x-full"
          }`}
        >
          <div className="h-full relative">
            <img
              src={slide.image}
              alt=""
              width={slide.width}
              height={slide.height}
              fetchPriority={index === 0 ? "high" : "auto"}
              loading={index === 0 ? "eager" : "lazy"}
              decoding={index === 0 ? "sync" : "async"}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-black/35" />
            <div className="relative h-full flex items-center justify-center text-center px-4">
              <div className="max-w-4xl mx-auto text-white bg-black/40 rounded-xl p-5 sm:p-8">
                <p className="text-3xl sm:text-5xl md:text-6xl font-bold mb-4 sm:mb-6 leading-tight">
                  {slide.titleParts.before}
                  <span className="text-blue-300">
                    {slide.titleParts.highlight}
                  </span>
                  {slide.titleParts.after}
                </p>
                <p className="text-base sm:text-xl md:text-2xl mb-6 sm:mb-8 leading-relaxed max-w-3xl mx-auto">
                  {slide.subtitle}
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <button
                    className="text-base sm:text-lg px-8 py-3 min-h-[48px] rounded-md bg-white text-blue-700 font-semibold hover:bg-gray-100 transition-colors"
                    onClick={() => navigate(slide.primaryRoute)}
                  >
                    {slide.primaryCta}
                  </button>
                  <button
                    className="text-base sm:text-lg px-8 py-3 min-h-[48px] rounded-md border border-white bg-white/10 text-white hover:bg-white hover:text-blue-700 transition-colors"
                    onClick={() => navigate(slide.secondaryRoute)}
                  >
                    {slide.secondaryCta}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}

      {/* Navigation Buttons */}
      <button
        type="button"
        aria-label="Previous slide"
        onClick={prevSlide}
        className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 p-3 bg-black/30 hover:bg-black/50 rounded-full text-white transition-colors"
      >
        <ChevronLeft className="w-6 h-6" />
      </button>
      <button
        type="button"
        aria-label="Next slide"
        onClick={nextSlide}
        className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 p-3 bg-black/30 hover:bg-black/50 rounded-full text-white transition-colors"
      >
        <ChevronRight className="w-6 h-6" />
      </button>

      {/* Slide Indicators */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex space-x-1">
        {slides.map((_, index) => (
          <button
            key={index}
            type="button"
            aria-label={`Go to slide ${index + 1}`}
            aria-current={index === currentSlide}
            onClick={() => setCurrentSlide(index)}
            className="w-8 h-8 flex items-center justify-center"
          >
            <span
              className={`block w-3 h-3 rounded-full ${
                index === currentSlide ? "bg-white" : "bg-white/50"
              }`}
            />
          </button>
        ))}
      </div>
    </section>
  );
};

export default HeroCarousel;
