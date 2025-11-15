
import React from 'react';
import Game from './components/Game';

const App: React.FC = () => {
  return (
    <main className="relative w-screen h-screen bg-gray-900 text-white flex flex-col items-center justify-center font-mono">
      <div className="absolute top-4 left-4 text-left z-10">
        <h1 className="text-3xl font-bold text-cyan-400 drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">Vector Vengeance</h1>
        <p className="text-gray-300">A Deadshot.io Prototype</p>
      </div>
      <div className="absolute top-4 right-4 text-right z-10 bg-black bg-opacity-50 p-3 rounded-lg">
        <h2 className="text-lg font-semibold text-gray-300">Controls</h2>
        <ul className="text-sm text-cyan-300">
          <li><span className="font-bold">WASD:</span> Move</li>
          <li><span className="font-bold">Mouse:</span> Aim</li>
          <li><span className="font-bold">Click:</span> Shoot</li>
        </ul>
      </div>
      <Game />
    </main>
  );
};

export default App;
