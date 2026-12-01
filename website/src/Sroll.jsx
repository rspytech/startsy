import { ReactLenis } from "lenis/dist/lenis-react";
import {
  motion,
  useMotionTemplate,
  useScroll,
  useTransform,
} from "framer-motion";
import { SiSpacex } from "react-icons/si";
import { FiArrowRight, FiMapPin } from "react-icons/fi";
import { useRef } from "react";
import StarBorder from '../StarBorder/StarBorder'

import TrueFocus from '../TrueFocus/TrueFocus'

import ShinyText from '../ShinyText/ShinyText'

// import { byPrefixAndName } from '@awesome.me/kit-KIT_CODE/icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'





// import Startsy from 'startsyLogo.png'

export const SmoothScrollHero = () => {
  return (
    <div className="bg-zinc-950">
      <ReactLenis
        root
        options={{
          // Learn more -> https://github.com/darkroomengineering/lenis?tab=readme-ov-file#instance-settings
          lerp: 0.05,

        }}
      >
        <Nav />
        <Hero />
        <Schedule />
      </ReactLenis>
      <Footer />
    </div>
  );
};

const Nav = () => {
  return (
    <nav className="fixed left-0 right-0 top-0 z-50 flex items-center justify-between px-6 py-3 text-white">
      {/* <SiSpacex className="text-3xl mix-blend-difference" /> */}
      {/* <image href="./startsyLogo.svg" width={100}  height={100}/> */}

      <img src="/startsyLogo.svg" alt="Logo" width={30} height={30} />

      <div className="flex items-center gap-5">
        <button
          onClick={() => {
            console.log("hi");

            document.getElementById("launch-schedule")?.scrollIntoView({
              behavior: "smooth",
            });
          }}
          className="flex items-center gap-1 text-xs text-zinc-400 font-roboto"
        >
          Download APK <FiArrowRight />
        </button>

        {/* Opens the admin panel (served at /admin; see website/netlify.toml). */}
        <a
          href="/admin"
          className="text-xs text-[#16181a] font-roboto bg-[#00de62] px-3 py-1.5 rounded-2xl"
        >
          Login
        </a>
      </div>
    </nav>
  );
};

const SECTION_HEIGHT = 1600;

const Hero = () => {
  return (
    <div
      style={{ height: `calc(${SECTION_HEIGHT}px + 95vh)` }}
      className="relative w-full bg-[#16181a]"
    >
      <CenterImage />

      <ParallaxImages />

      <div className="absolute bottom-0 left-0 right-0 h-96 bg-gradient-to-b from-zinc-950/0 to-zinc-950" />
    </div>
  );
};

const CenterImage = () => {
  const { scrollY } = useScroll();
  
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  const clip1 = useTransform(scrollY, [0, 1500], isMobile ? [15, 0] : [25, 0]);
  const clip2 = useTransform(scrollY, [0, 1500], isMobile ? [85, 100] : [75, 100]);

  const clipPath = useMotionTemplate`polygon(${clip1}% ${clip1}%, ${clip2}% ${clip1}%, ${clip2}% ${clip2}%, ${clip1}% ${clip2}%)`;

  const backgroundSize = useTransform(
    scrollY,
    [0, SECTION_HEIGHT + 500],
    ["170%", "100%"]
  );
  const opacity = useTransform(
    scrollY,
    [SECTION_HEIGHT, SECTION_HEIGHT + 500],
    [1, 0]
  );

  return (

      <motion.div
      className="sticky top-0 h-screen w-full"
      style={{
        clipPath,
        backgroundSize,
        opacity,
        backgroundImage: "url('/startsyBg.svg')",
        backgroundPosition: isMobile ? "center" : "center",
        backgroundRepeat: "no-repeat",
        // backgroundSize:'cover',
        
      }}
    />

  );
};

const ParallaxImages = () => {
  return (
    <div className="mx-auto max-w-5xl px-4 pt-[200px]">
      <ParallaxImg
        src="investor.webp"
        alt="And example of a space launch"
        start={-200}
        end={200}
        className="w-2/3"
      />
      <ParallaxImg
        src="founder.webp"
        alt="An example of a space launch"
        start={200}
        end={-250}
        className="mx-auto w-2/3"
      />
      <ParallaxImg
        src="jobSeeker.webp"
        alt="Orbiting satellite"
        start={0}
        end={-100}
        className="ml-auto w-2/3"
      />

    </div>
  );
};

const ParallaxImg = ({ className, alt, src, start, end }) => {
  const ref = useRef(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: [`${start}px end`, `end ${end * -1}px`],
  });

  const opacity = useTransform(scrollYProgress, [0.75, 1], [1, 0]);
  const scale = useTransform(scrollYProgress, [0.75, 1], [1, 0.85]);

  const y = useTransform(scrollYProgress, [0, 1], [start, end]);
  const transform = useMotionTemplate`translateY(${y}px) scale(${scale})`;

  return (
    <motion.img
      src={src}
      alt={alt}
      className={className}
      ref={ref}
      style={{ transform, opacity }}
    />
  );
};

const Schedule = () => {
  return (
    <section
      id="launch-schedule"
      className="mx-auto max-w-5xl px-4 py-0 text-white  -mt-50 md:mt-0"
    >
      <motion.h1
        initial={{ y: 48, opacity: 0 }}
        whileInView={{ y: 0, opacity: 1 }}
        transition={{ ease: "easeInOut", duration: 0.75 }}
        className="mb-10 text-4xl font-black  text-zinc-50 font-alata "
      >
        <TrueFocus
          sentence="Starting made easy."
          manualMode={false}
          blurAmount={5}
          borderColor="#ccc"
          animationDuration={0.5}
          pauseBetweenAnimations={1}
        />

      </motion.h1>

      <motion.div
        initial={{ y: 48, opacity: 0 }}
        whileInView={{ y: 0, opacity: 1 }}
        transition={{ ease: "easeInOut", duration: 0.75 }}
        className="mb-0 flex items-center justify-between pb-9"
      >
        <p className="text-xl text-[#ccc] font-roboto  pt-10 ">
          Tired of endless startup events where you collect business cards you'll never look at?
          Or investor meetings that feel more like awkward first dates?{' '}
          <span className="font-semibold text-white">Welcome to Startsy</span>, the platform that
          connects founders, investors, job seekers, and professionals—no fluff, no overpriced coffee,
          just real opportunities.
        </p>
      </motion.div>

      {/* <motion.div className=" bg-[#00de62] text-white py-2 px-4 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 relative overflow-hidden w-[150px] ">
      <ShinyText text="Download APK" disabled={false} speed={3} className='custom-class' />
      </motion.div> */}


      <motion.div className="w-fit bg-[#00de62] px-5 py-3 rounded-3xl mb-10">
        <div style={{cursor : "pointer"}} onClick={() => {
        //  const apkUrl = "https://expo.dev/artifacts/eas/pp8KjGWTkmwsVMPKfRnPgW.apk";
        //  const a = document.createElement("a");
        //  a.href = apkUrl;
        //  a.download = "Startsy.apk";  // Filename you want to use
        //  document.body.appendChild(a);
         
        //  // Delay the click to ensure the file gets processed
        //  setTimeout(() => {
        //    a.click();
        //    document.body.removeChild(a);
        //  }, 100);


        window.location.href = "https://startsy.onrender.com/admin/ApkFromAssets"

        // async function getData(){
        //   const response = await fetch('https://startsy.onrender.com/admin/ApkFromAssets', {
        //     method: 'GET',
        //   });
        //   // const response = await fetch('http://localhost:5002/admin/ApkFromAssets', {
        //   //   method: 'GET',
        //   // });

        //   console.log(response);
        //   const blob = await response.blob();
        //   console.log(blob);


        //   const link = document.createElement('a');
        //   const url = window.URL.createObjectURL(blob);
    
        //   link.href = url;
        //   link.setAttribute('download', 'Startsy.apk');
    
        //   document.body.appendChild(link);
        //   link.click();
    
        //   link.remove();

        // }
        // getData()



        }} className="font-alata text-[#16181a]">
          Download APK
        </div>
      </motion.div>



      <motion.div
        initial={{ y: 48, opacity: 0 }}
        whileInView={{ y: 0, opacity: 1 }}
        transition={{ ease: "easeInOut", duration: 0.75 }}
        className="mb-0 flex items-center justify gap-4 pb-9 "
      >
        <p className="text-md text-[#ccc] font-roboto ">
          Coming soon on <span>iOS</span> &amp; <span>Playstore.</span>
        </p>

      </motion.div>


      {/* <ScheduleItem title="Starlink" date="Dec 20th" location="Texas" />
      <ScheduleItem title="Starlink" date="Jan 13th" location="Florida" />
      <ScheduleItem title="Turksat 6A" date="Feb 22nd" location="Florida" />
      <ScheduleItem title="NROL-186" date="Mar 1st" location="California" />
      <ScheduleItem title="GOES-U" date="Mar 8th" location="California" />
      <ScheduleItem title="ASTRA 1P" date="Apr 8th" location="Texas" /> */}
    </section>
  );
};

const ScheduleItem = ({ title, date, location }) => {
  return (
    <motion.div
      initial={{ y: 48, opacity: 0 }}
      whileInView={{ y: 0, opacity: 1 }}
      transition={{ ease: "easeInOut", duration: 0.75 }}
      className="mb-9 flex items-center justify-between border-b border-zinc-800 px-3 pb-9"
    >
      <div>
        <p className="mb-1.5 text-xl text-zinc-50">{title}</p>
        <p className="text-sm uppercase text-zinc-500">{date}</p>
      </div>
      <div className="flex items-center gap-1.5 text-end text-sm uppercase text-zinc-500">
        <p>{location}</p>
        <FiMapPin />
      </div>
    </motion.div>
  );
};






const Footer = () => {
  return (
    <footer className="w-full text-white py-6 px-4 text-center flex justify-center mb-1 mt-20" >
      <div className="max-w-7xl mx-auto flex flex-col md:flex-col items-center justify-between gap-1">
        {/* Logo */}
        {/* <img
            src="/rspyTech.svg"
            alt="RSPY Tech Logo"
            className="h-10 w-auto mr-3"
          /> */}
        <div className="flex items-center mb-4 md:mb-0">

          {/* <span className="text-sm font-light font-roboto">
            Developed by <span className="font-semibold ml-1 font-roboto">   RSPY Tech Pvt. Ltd.</span>
          </span> */}
        </div>


      </div>
    </footer>
  );
};


