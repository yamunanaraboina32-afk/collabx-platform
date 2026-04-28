import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import About from '../components/About';
import Footer from '../components/Footer';

const Home = () => {
  return (
    <div className="flex flex-col min-h-screen bg-white font-sans">
      {/* Navbar is fixed — sits above hero via z-50 */}
      <Navbar />

      <main className="flex-grow">
        {/* Hero: full viewport height with image carousel built-in */}
        <Hero />

        {/* About: scrollable content below hero */}
        <About />
      </main>

      <Footer />
    </div>
  );
};

export default Home;
