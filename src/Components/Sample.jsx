
import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Mail, Phone, MapPin } from "lucide-react";
import SignIn from "./SignIn";
import SignUp from "./SignUp";

// Fade-up animation for sections
const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.15, duration: 0.6, ease: "easeOut" },
  }),
};

// Hover effect for cards
const hoverEffect = {
  scale: 1.03,
  y: -5,
  boxShadow: "0px 15px 30px rgba(0,0,0,0.1)",
  transition: { type: "spring", stiffness: 200, damping: 15 },
};

// Hero Section with Single Static Photo
function HeroSection() {
  return (
    <section id="home" className="relative py-12 border-b border-gray-100 select-none bg-gradient-to-br from-gray-50 to-white">
      <div className="container mx-auto px-6 relative">
        <div className="flex flex-col lg:flex-row items-center gap-12 rounded-3xl">
          {/* Static Image - Left Side */}
          <div className="flex-1 w-full">
            <div className="relative overflow-hidden rounded-3xl shadow-2xl">
              <div className="relative h-80 lg:h-96 w-full rounded-3xl overflow-hidden">
                <img
                  src="/11.png"
                  alt="Job Portal Hero"
                  className="w-full h-full object-cover rounded-3xl"
                />
              </div>
            </div>
          </div>

          {/* Text Content - Right Side */}
          <motion.div 
            className="flex-1"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <div className="max-w-lg mx-auto lg:mx-0">
              <motion.h2 
                className="text-4xl lg:text-5xl font-extrabold font-[Poppins] text-gray-900 mb-6 leading-tight"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.4 }}
              >
                Find Your Dream Job Today
              </motion.h2>
              
              <motion.p 
                className="text-gray-600 text-lg lg:text-xl leading-relaxed mb-8"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.6 }}
              >
                Connect with top employers and discover opportunities that match your skills and aspirations. Start your career journey with us.
              </motion.p>
              
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.8 }}
              >
                <motion.button
                  className="bg-gradient-to-r from-gray-800 to-black text-white px-8 py-4 rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transition-all duration-300"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Explore Jobs
                </motion.button>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

// Image with Text Section Component
function ImageTextSection({ image, title, description, reverse = false }) {
  return (
    <section className="py-16 bg-white">
      <div className="container mx-auto px-6">
        <div className={`flex flex-col ${reverse ? 'md:flex-row-reverse' : 'md:flex-row'} items-center gap-12`}>
          {/* Image Side */}
          <motion.div 
            className="flex-1"
            initial={{ opacity: 0, x: reverse ? 40 : -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            viewport={{ once: true }}
          >
            <div className="relative rounded-2xl overflow-hidden shadow-2xl">
              <img
                src={image}
                alt={title}
                className="w-full h-80 md:h-96 object-cover aspect-video"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300" />
            </div>
          </motion.div>

          {/* Text Side */}
          <motion.div 
            className="flex-1"
            initial={{ opacity: 0, x: reverse ? -40 : 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
            viewport={{ once: true }}
          >
            <h3 className="text-4xl font-extrabold font-[Poppins] text-gray-900 mb-6">
              {title}
            </h3>
            <p className="text-gray-600 text-lg leading-relaxed mb-6">
              {description}
            </p>
            <motion.button
              className="bg-gradient-to-r from-gray-800 to-black text-white px-8 py-3 rounded-lg font-semibold hover:scale-105 shadow-lg transition-transform duration-300"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Learn More
            </motion.button>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

// Main App
function App() {
  const [selectedAuth, setSelectedAuth] = useState(null);
  const navigate = useNavigate();
  const footerRef = useRef(null);
  const makersRef = useRef(null);
  const storiesRef = useRef(null);
  const impactRef = useRef(null);

  const scrollToSection = (ref) => {
    if (ref && ref.current) {
      ref.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans">
      {/* AUTH MODAL */}
      {selectedAuth && (
        <>
          <motion.div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => setSelectedAuth(null)}
          />
          <motion.div
            className="fixed inset-0 z-[70] flex items-center justify-center p-4"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <div
              className="relative bg-white rounded-2xl shadow-2xl w-full max-w-[400px] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 transition"
                onClick={() => setSelectedAuth(null)}
              >
                ✕
              </button>
              <div className="p-6 border-b border-gray-100">
                <h2 className="text-2xl font-bold text-gray-900 text-center">
                  {selectedAuth === "signin" ? "Welcome Back" : "Create Account"}
                </h2>
              </div>
              <div className="p-6">
                {selectedAuth === "signin" ? (
                  <SignIn
                    onClose={() => setSelectedAuth(null)}
                    switchToSignUp={() => setSelectedAuth("signup")}
                  />
                ) : (
                  <SignUp
                    onClose={() => setSelectedAuth(null)}
                    switchToSignIn={() => setSelectedAuth("signin")}
                  />
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}

      {/* HEADER */}
      <header className="bg-white/80 backdrop-blur-md border-b border-gray-100 sticky top-0 z-50 shadow-sm">
        <nav className="container mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-3xl font-black tracking-tight font-[Poppins] text-black hover:text-gray-700 transition">
            Job
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-gray-800 to-black">
              Portal
            </span>
          </h1>

          <ul className="hidden md:flex space-x-8 font-[Inter] text-gray-700 text-[16px]">
            <li className="group relative">
              <button
                onClick={() => document.getElementById('home')?.scrollIntoView({ behavior: "smooth" })}
                className="font-semibold hover:text-gray-900 transition"
              >
                Home
                <span className="absolute left-0 -bottom-1 w-0 h-[2px] bg-gradient-to-r from-gray-800 to-black transition-all duration-300 group-hover:w-full"></span>
              </button>
            </li>
            <li className="group relative">
              <button
                onClick={() => scrollToSection(makersRef)}
                className="font-semibold hover:text-gray-900 transition"
              >
                Makers
                <span className="absolute left-0 -bottom-1 w-0 h-[2px] bg-gradient-to-r from-gray-800 to-black transition-all duration-300 group-hover:w-full"></span>
              </button>
            </li>
            <li className="group relative">
              <button
                onClick={() => scrollToSection(impactRef)}
                className="font-semibold hover:text-gray-900 transition"
              >
                Impact
                <span className="absolute left-0 -bottom-1 w-0 h-[2px] bg-gradient-to-r from-gray-800 to-black transition-all duration-300 group-hover:w-full"></span>
              </button>
            </li>
            <li className="group relative">
              <button
                onClick={() => scrollToSection(storiesRef)}
                className="font-semibold hover:text-gray-900 transition"
              >
                Stories
                <span className="absolute left-0 -bottom-1 w-0 h-[2px] bg-gradient-to-r from-gray-800 to-black transition-all duration-300 group-hover:w-full"></span>
              </button>
            </li>
            <li className="group relative">
              <button
                onClick={() => scrollToSection(footerRef)}
                className="font-semibold hover:text-gray-900 transition"
              >
                Contact
                <span className="absolute left-0 -bottom-1 w-0 h-[2px] bg-gradient-to-r from-gray-800 to-black transition-all duration-300 group-hover:w-full"></span>
              </button>
            </li>
          </ul>

          <div className="flex items-center space-x-3">
            <button
              className="border border-gray-200 rounded-lg px-3 py-1 text-sm font-semibold text-gray-700 hover:border-gray-300 hover:text-black hover:shadow-md transition cursor-pointer"
              onClick={() => navigate('/signin')}
            >
              Sign In
            </button>
            <button
              className="bg-gradient-to-r from-gray-800 to-black text-white rounded-lg px-3 py-1 text-sm font-semibold hover:scale-105 shadow-md transition"
              onClick={() => navigate('/signup')}
            >
              Sign Up
            </button>
          </div>
        </nav>
      </header>

      {/* HERO */}
      <HeroSection />

      {/* MAKERS */}
      <section ref={makersRef} className="py-24 bg-white border-t border-gray-100">
        <div className="container mx-auto px-6 text-center">
          <motion.h3
            className="text-5xl font-extrabold font-[Poppins] text-gray-900 mb-6"
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
          >
            Meet India's Informal Heroes
          </motion.h3>
          <p className="text-gray-600 max-w-3xl mx-auto mb-16 text-base leading-relaxed">
            India's informal sector is the backbone of our everyday lives.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-10">
            {[
              { name: "Street Vendors", image: "/makers/vender.png", story: "Providing essential goods in markets." },
              { name: "Artisans", image: "/makers/tailor.png", story: "Crafting hand-made products with heritage." },
              { name: "Carpenters", image: "/makers/carpenter.png", story: "Building with dedication and skill." },
              { name: "Delivery Workers", image: "/makers/delivery.png", story: "Delivering across cities with care." },
            ].map((m, i) => (
              <motion.div
                key={i}
                className="group bg-white border border-gray-100 rounded-2xl shadow-sm p-4 transition-all duration-500"
                custom={i}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                whileHover={hoverEffect}
              >
                <img
                  src={m.image}
                  alt={m.name}
                  className="w-full h-52 object-cover rounded-xl mb-4 transition-transform duration-500 ease-out"
                />
                <h4 className="font-[Poppins] font-semibold text-xl text-gray-900 mb-2">{m.name}</h4>
                <p className="font-[Inter] text-gray-600 text-sm leading-relaxed">{m.story}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* IMPACT */}
      <section ref={impactRef} className="py-28 bg-white border-t border-b border-gray-100">
        <div className="container mx-auto px-6 text-center">
          <h3 className="text-4xl md:text-5xl font-extrabold font-[Poppins] text-gray-900 mb-6 tracking-tight">
            Our Collective Impact
          </h3>
          <p className="text-gray-600 font-[Inter] max-w-2xl mx-auto mb-16 text-lg leading-relaxed">
            Together, we're enabling livelihoods, dignity, and digital inclusion for informal workers across India.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-10">
            {[
              { stat: "25K+", label: "Workers Empowered", icon: "👷" },
              { stat: "1.2K+", label: "Communities Reached", icon: "🏘️" },
              { stat: "₹50Cr+", label: "Payments Facilitated", icon: "💰" },
              { stat: "15+", label: "Languages Supported", icon: "🌐" },
            ].map((item, i) => (
              <motion.div
                key={i}
                className="relative bg-white rounded-2xl border border-gray-100 p-10 transition-all duration-500 ease-out cursor-pointer"
                whileHover={hoverEffect}
              >
                <div className="absolute -top-6 -right-6 text-8xl opacity-10 select-none">{item.icon}</div>
                <h4 className="text-5xl md:text-6xl font-extrabold text-gray-900 mb-3 font-[Poppins] tracking-tight group-hover:text-gray-700 transition-colors">
                  {item.stat}
                </h4>
                <p className="text-gray-600 text-base font-[Inter]">{item.label}</p>
                <div className="mt-3 w-12 h-[3px] bg-gray-200 mx-auto rounded-full group-hover:bg-gray-800 transition-all duration-500"></div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* STORIES */}
      <section ref={storiesRef} className="py-24 bg-white">
        <div className="container mx-auto px-6 text-center">
          <motion.h3
            className="text-5xl font-extrabold font-[Poppins] text-gray-900 mb-6"
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            viewport={{ once: true }}
          >
            Stories of Change
          </motion.h3>

          <motion.div
            className="grid md:grid-cols-3 gap-10 mt-12"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.2 } } }}
          >
            {[
              { quote: "With this platform, I now sell my handcrafts to customers across India — it's life-changing.", author: "Meera, Artisan", image: "/makers/tailor.png" },
              { quote: "I can now deliver safely and reliably, planning my day better and supporting my family.", author: "Vikram, Delivery Worker", image: "/makers/delivery.png" },
              { quote: "My carpentry business reached more clients online, helping me grow steadily.", author: "Suresh, Carpenter", image: "/makers/carpenter.png" },
            ].map((t, i) => (
              <motion.div
                key={i}
                className="bg-white rounded-xl shadow-md p-8 border border-gray-100 cursor-pointer transition-all duration-500"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={hoverEffect}
                transition={{ duration: 0.6, ease: "easeOut" }}
                viewport={{ once: true }}
              >
                <motion.img
                  src={t.image}
                  alt={t.author}
                  className="w-16 h-16 rounded-full mx-auto mb-4 border-2 border-gray-300 object-cover transition-all duration-300"
                  whileHover={{ rotate: 3, scale: 1.05 }}
                />
                <p className="italic text-gray-700 mb-4 text-lg font-[Inter]">{t.quote}</p>
                <p className="font-semibold text-gray-900 font-[Poppins]">{t.author}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* FOOTER */}
      <footer ref={footerRef} className="bg-gray-900 text-gray-200 py-20 font-[Inter]">
        <div className="container mx-auto px-6 grid md:grid-cols-4 gap-12">
          <div>
            <h4 className="text-2xl font-extrabold mb-4 font-[Poppins] text-white">Job Portal</h4>
            <p className="text-gray-400 text-sm leading-relaxed">Empowering India's informal workforce through digital solutions.</p>
          </div>
          <div>
            <h5 className="font-semibold text-gray-300 mb-3 font-[Poppins]">Explore</h5>
            <ul className="space-y-2 text-sm">
              <li><button onClick={() => document.getElementById('home')?.scrollIntoView({ behavior: "smooth" })} className="hover:text-white transition">Home</button></li>
              <li><button onClick={() => scrollToSection(makersRef)} className="hover:text-white transition">Makers</button></li>
              <li><button onClick={() => scrollToSection(storiesRef)} className="hover:text-white transition">Stories</button></li>
              <li><button onClick={() => scrollToSection(impactRef)} className="hover:text-white transition">Impact</button></li>
            </ul>
          </div>
          <div>
            <h5 className="font-semibold text-gray-300 mb-3 font-[Poppins]">Contact</h5>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-2 text-gray-400"><Mail size={16} /> support@jobportal.in</li>
              <li className="flex items-center gap-2 text-gray-400"><Phone size={16} /> +91 98765 43210</li>
              <li className="flex items-center gap-2 text-gray-400"><MapPin size={16} /> Bengaluru, India</li>
            </ul>
          </div>
          <div>
            <h5 className="font-semibold text-gray-300 mb-3 font-[Poppins]">Stay Updated</h5>
            <input
              type="email"
              placeholder="Your email"
              className="mt-2 w-full p-3 rounded-md text-gray-900 bg-gray-200 placeholder-gray-500 focus:ring-2 focus:ring-gray-400 outline-none"
            />
            <button className="mt-3 w-full bg-gradient-to-r from-gray-700 to-gray-800 text-white py-2 rounded-md font-semibold hover:opacity-90 transition">
              Subscribe
            </button>
          </div>
        </div>
        <div className="text-center text-gray-400 text-sm mt-16 border-t border-gray-700 pt-6">
          © 2025 Job Portal · Building Opportunities for Every Worker in India
        </div>
      </footer>
    </div>
  );
}

export default App;