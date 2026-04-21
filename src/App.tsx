import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Play, Pause, SkipForward, SkipBack, Music2, Trophy, PlayCircle, Gamepad2 } from 'lucide-react';

const TRACKS = [
  { id: 1, title: 'Synthwave Odyssey', artist: 'AI Soundscapes', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'Neon Cascade', artist: 'AI Soundscapes', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'Midnight Overdrive', artist: 'AI Soundscapes', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' }
];

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };

type Point = { x: number, y: number };

export default function App() {
  // Game State
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Point>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>({ x: 15, y: 5 });
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  
  // Refs to prevent rapid self-collision on multiple keystrokes inside one tick
  const lastProcessedDirRef = useRef<Point>(INITIAL_DIRECTION);

  // Audio State
  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  // Game Logic Reference
  const startGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    lastProcessedDirRef.current = INITIAL_DIRECTION;
    setScore(0);
    setGameOver(false);
    setGameStarted(true);
    spawnFood(INITIAL_SNAKE);
  };

  const spawnFood = (currentSnake: Point[]) => {
    let newFood: Point = { x: 0, y: 0 };
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      // Ensure food doesn't spawn on the snake
      const onSnake = currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      if (!onSnake) break;
    }
    setFood(newFood);
  };

  const moveSnake = useCallback(() => {
    if (gameOver || !gameStarted) return;

    setSnake(prev => {
      const head = prev[0];
      const newHead = { x: head.x + direction.x, y: head.y + direction.y };

      // Wall collision
      if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
        setGameOver(true);
        return prev;
      }

      // Self collision
      if (prev.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        setGameOver(true);
        return prev;
      }

      const newSnake = [newHead, ...prev];

      // Food collision
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 10);
        spawnFood(newSnake);
      } else {
        newSnake.pop();
      }

      // Update the processed direction reference strictly AFTER a valid move
      lastProcessedDirRef.current = direction;
      return newSnake;
    });
  }, [direction, gameOver, gameStarted, food]);

  // Input Handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      if (gameOver && e.key === ' ') {
        startGame();
        return;
      }

      if (!gameStarted && e.key === ' ') {
        startGame();
        return;
      }

      if (!gameStarted || gameOver) return;

      const lastDir = lastProcessedDirRef.current;

      switch(e.key) {
        case 'ArrowUp':
        case 'w':
          if (lastDir.y !== 1) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
          if (lastDir.y !== -1) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
          if (lastDir.x !== 1) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
          if (lastDir.x !== -1) setDirection({ x: 1, y: 0 });
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver, gameStarted]);

  // Game Loop
  useEffect(() => {
    const gameSpeedMs = 120;
    const interval = setInterval(moveSnake, gameSpeedMs);
    return () => clearInterval(interval);
  }, [moveSnake]);

  // Audio Control Logic
  useEffect(() => {
    if (isPlaying && audioRef.current) {
      const playPromise = audioRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch((error) => {
          console.error("Audio playback failed:", error);
          setIsPlaying(false);
        });
      }
    } else if (!isPlaying && audioRef.current) {
      audioRef.current.pause();
    }
  }, [currentTrackIndex, isPlaying]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  
  const playNext = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };
  
  const playPrev = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  const handleTrackEnd = () => playNext();

  return (
    <div className="min-h-screen glitch-bg scanlines flex flex-col items-center justify-between p-4 md:p-8 font-sans">
      
      {/* Header */}
      <div className="w-full max-w-4xl flex justify-between items-center mt-4 z-10 relative">
        <h1 className="font-display glitch-text text-xl md:text-3xl uppercase tracking-widest break-words" data-text="SYNTHSNAKE">
          SYNTHSNAKE
        </h1>
        <div className="text-right">
          <p className="text-[10px] md:text-xs uppercase tracking-widest text-[#00ffff] mb-1">SCORE_</p>
          <p className="text-2xl md:text-4xl font-display text-[#ff00ff]" style={{textShadow: "2px 2px 0 #00ffff"}}>{score.toString().padStart(4, '0')}</p>
        </div>
      </div>

      {/* Game Board Container */}
      <div className="relative w-full max-w-[480px] aspect-square p-2 retro-border my-8 flex select-none z-10">
        <div className="relative flex-1 bg-black overflow-hidden p-1" style={{boxShadow: "inset 0 0 15px #00ffff"}}>
          {!gameStarted && !gameOver && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-20 p-6 text-center">
              <Gamepad2 size={48} className="text-[#ff00ff] mb-4" style={{filter: "drop-shadow(2px 2px 0 #00ffff)"}} />
              <p className="text-xl font-display mb-4 tracking-widest text-[#00ffff]">INIT_SEQUENCE</p>
              <p className="text-[#00ffff] opacity-70 text-sm mb-6 font-mono">Input coordinates via WASD or ARROWS.</p>
              <button 
                onClick={startGame}
                className="px-6 py-3 btn-retro font-display text-xs cursor-pointer flex items-center gap-2"
              >
                <PlayCircle size={16} />
                START_OVERRIDE
              </button>
            </div>
          )}

          {gameOver && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 z-20 p-6 text-center">
              <h2 className="text-3xl md:text-4xl font-display text-[#ff00ff] mb-4 uppercase tracking-tighter glitch-text" data-text="FATAL_ERROR">
                FATAL_ERROR
              </h2>
              <p className="text-xl mb-6 font-mono text-[#00ffff]">cycles_survived: {score.toString().padStart(4, '0')}</p>
              <button 
                onClick={startGame}
                className="cursor-pointer px-6 py-3 btn-retro font-display text-xs"
              >
                REBOOT_SYSTEM
              </button>
            </div>
          )}

          {/* Board Entities */}
          {gameStarted && (
            <>
              {/* Food */}
              <div 
                className="absolute food-glitch"
                style={{
                  left: `${(food.x / GRID_SIZE) * 100}%`,
                  top: `${(food.y / GRID_SIZE) * 100}%`,
                  width: `${100 / GRID_SIZE}%`,
                  height: `${100 / GRID_SIZE}%`
                }}
              />
              {/* Snake */}
              {snake.map((segment, iter) => {
                const isHead = iter === 0;
                return (
                  <div 
                    key={`${segment.x}-${segment.y}-${iter}`}
                    className={`absolute transition-all duration-75 ${isHead ? 'snake-head z-10' : 'snake-body z-0'}`}
                    style={{
                      left: `${(segment.x / GRID_SIZE) * 100}%`,
                      top: `${(segment.y / GRID_SIZE) * 100}%`,
                      width: `${100 / GRID_SIZE}%`,
                      height: `${100 / GRID_SIZE}%`
                    }}
                  />
                )
              })}
            </>
          )}
        </div>
      </div>

      {/* Music Player */}
      <footer className="w-full max-w-4xl p-4 retro-border flex items-center justify-between gap-4 z-10">
        <div className="flex items-center gap-4 w-1/3 min-w-0">
          <div className="w-12 h-12 bg-black border-2 border-[#ff00ff] shrink-0" style={{boxShadow: "2px 2px 0 #00ffff"}}>
            <div className="w-full h-full flex items-center justify-center relative overflow-hidden">
              {isPlaying && (
                <div className="absolute inset-0 bg-[#00ffff] opacity-20" />
              )}
              <Music2 size={24} className={isPlaying ? "text-[#ff00ff] animate-pulse" : "text-[#00ffff]"} />
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs md:text-sm font-display truncate text-[#00ffff] uppercase tracking-wider">
              {TRACKS[currentTrackIndex].title}
            </p>
            <p className="text-[10px] md:text-xs text-[#ff00ff] uppercase truncate font-mono">
              <span className="opacity-50">src:</span> {TRACKS[currentTrackIndex].artist}
            </p>
          </div>
        </div>

        <div className="flex-1 flex justify-center border-l-2 border-r-2 border-[#00ffff] px-4">
          <div className="flex items-center justify-center gap-4 md:gap-8">
            <button 
              onClick={playPrev}
              className="text-[#00ffff] hover:text-[#ff00ff] transition-colors cursor-pointer"
            >
              <SkipBack size={24} />
            </button>
            <button 
              onClick={togglePlay}
              className="w-12 h-12 btn-retro flex items-center justify-center cursor-pointer shadow-none"
            >
              {isPlaying ? <Pause size={20} className="fill-current" /> : <Play size={20} className="fill-current ml-1" />}
            </button>
            <button 
              onClick={playNext}
              className="text-[#00ffff] hover:text-[#ff00ff] transition-colors cursor-pointer"
            >
              <SkipForward size={24} />
            </button>
          </div>
        </div>

        <div className="w-1/3 flex justify-end items-center gap-4">
          <div className="hidden sm:flex flex-col text-right text-[10px] text-[#00ffff] uppercase font-mono">
            <span>FREQUENCY_MOD</span>
            <span className="text-[#ff00ff]">LOCKED</span>
          </div>
          <div className="w-16 h-4 border-2 border-[#00ffff] p-0.5 hidden sm:block">
            <div className={`h-full bg-[#ff00ff] ${isPlaying ? 'animate-pulse' : ''}`} style={{width: isPlaying ? '70%' : '10%'}}></div>
          </div>
        </div>

        {/* Hidden Audio Element */}
        <audio 
          ref={audioRef}
          src={TRACKS[currentTrackIndex].url}
          onEnded={handleTrackEnd}
          preload="auto"
        />
      </footer>

    </div>
  );
}
