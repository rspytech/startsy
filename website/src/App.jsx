import './App.css'
import { Links } from 'react-router-dom';
import Waves from '../Waves/Waves.jsx';
import StarBorder from '../StarBorder/StarBorder.jsx'
import Aurora from '../Aurora/Aurora.jsx'

import SplashCursor from '../SplashCursor/SplashCursor.jsx'

function App() {


  return (
    <>

      <div className="flex  flex-row justify-around">


        <div className="absolute inset-0 -z-10">

          <Aurora
            colorStops={["yellow", "#00de62", "#ccc"]}
            blend={0.5}
            amplitude={1.0}
            speed={0.75}
          />
        </div>

        <div className='bg-transparent flex h-[100vh] items-center flex-1 justify-center'>
          <h1>left</h1>
        </div>

        <div className='flex flex-1 bg-transparent items-center h-[100vh] justify-start'>

          <div className=''>
            <div className="min-h-screen bg-transparent text-white px-6 py-10 font-alata items-center justify-center flex">
              <div className="max-w-md mx-auto space-y-6">


                {/* Logo */}
                <div className="flex items-center space-x-2">
                  
                  <div className="text-5xl font-semibold text-green-500 font-alata">Startsy</div>
                </div>

                {/* Main Text */}
                <div className="space-y-3">
                  <h1 className="text-4xl font-alata font-semibold">Starting made easy.</h1>
                  {/* <h2 className="text-4xl font-alata font-bold">.</h2> */}
                  <p className="text-sm text-gray-300 font-roboto">
                    Tired of endless startup events where you collect business cards you'll never look at?
                    Or investor meetings that feel more like awkward first dates?{' '}
                    <span className="font-semibold text-white">Welcome to Startsy</span>, the platform that
                    connects founders, investors, job seekers, and professionals—no fluff, no overpriced coffee,
                    just real opportunities.
                  </p>
                </div>

                {/* Button */}
                <button className="bg-green-500 hover:bg-green-600 text-black font-semibold py-2 px-4 rounded w-fit text-2xl">
                  Download App
                </button>


                  {/* <div className="text-sm font-roboto text-gray-200 space-y-1">
                    <p>
                      <span className="text-green-400">Investors</span> swipe to discover promising startups.
                    </p>
                    <p>
                      <span className="text-green-400">Founders</span> showcase their vision to the right people.
                    </p>
                    <p>
                      <span className="text-green-400">Job seekers & professionals</span> find gigs, teams, and partnerships.
                    </p>
                    <p className="pt-2">- Your startup deserves more than just LinkedIn cold DMs.</p>
                  </div> */}

               
              </div>
            </div>
          </div>


        </div>



      </div>




    </>
  )
}

export default App
