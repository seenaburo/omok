
import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw, AlertCircle, MessageCircle } from 'lucide-react';
import { BOARD_SIZE, checkWin, getBestMove } from './utils/gameLogic';

// Board Size Configuration
const GRID_SIZE = 15;

const CHEER_MESSAGES = [
  "좋은 수네요!",
  "신중하게 두세요!",
  "제가 이길 것 같아요!",
  "화이팅!",
  "어디에 두실 건가요?",
  "음... 고민이 되네요.",
  "거기는 생각 못 했어요!",
  "조심하세요!",
  "포기하지 마세요!",
  "나이스 샷!"
];

export default function App() {
  // Game State
  const [board, setBoard] = useState(
    Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0))
  );
  const [currentPlayer, setCurrentPlayer] = useState(1); // 1: Black, 2: White
  const [userColor, setUserColor] = useState(1); // User is Black by default
  const [winner, setWinner] = useState(null);
  const [moveHistory, setMoveHistory] = useState([]);
  const [errorMessage, setErrorMessage] = useState("");

  // AI State
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [cheerMessage, setCheerMessage] = useState(null);

  // Effect: AI Turn
  useEffect(() => {
    if (!winner && currentPlayer !== userColor && !isAiThinking) {
      // AI Turn
      setIsAiThinking(true);

      // Random Delay 1~3 seconds
      const delay = Math.random() * 2000 + 1000;

      // Random Cheering Message triggered sometimes? 
      // Or triggered by AI action?
      // User requested: "Message... randomly"
      // Let's show a message mid-thought sometimes.
      if (Math.random() > 0.3) {
        triggerCheer();
      }

      setTimeout(() => {
        makeAiMove();
      }, delay);
    }
  }, [currentPlayer, winner, userColor, isAiThinking, board]); // Added board to dependencies for makeAiMove to get fresh state

  // Cheering Logic
  const triggerCheer = () => {
    const msg = CHEER_MESSAGES[Math.floor(Math.random() * CHEER_MESSAGES.length)];
    const side = Math.random() > 0.5 ? 'left' : 'right';
    setCheerMessage({ text: msg, side });
    setTimeout(() => setCheerMessage(null), 3000);
  };

  const makeAiMove = () => {
    // Calculate move based on LATEST board
    // Note: State 'board' in closure might be stale if strict mode double invoke? 
    // Use functional update if possible, but calculating move needs whole board.
    // In this effect, 'board' dependency should be added or we access ref.
    // However, adding board to dependency array of useEffect causes re-trigger.
    // Actually, currentPlayer strictly alternates. So it's fine.
    // But getBestMove needs current board.
    // Let's use the 'board' state directly as it's fresh when effect runs (due to re-render on move).

    const move = getBestMove(board, currentPlayer);
    if (!move) { // No moves? (Full board)
      setIsAiThinking(false);
      return;
    }

    setBoard(prevBoard => {
      const newBoard = prevBoard.map(r => [...r]);
      newBoard[move.r][move.c] = currentPlayer;

      // History
      setMoveHistory(h => [...h, { row: move.r, col: move.c, player: currentPlayer }]);

      // Check Win
      if (checkWin(newBoard, move.r, move.c, currentPlayer)) {
        setWinner(currentPlayer);
      } else {
        setCurrentPlayer(currentPlayer === 1 ? 2 : 1);
      }

      setIsAiThinking(false);
      return newBoard;
    });
  };

  // Need to use refs or effect dependencies correctly.
  // The makeAiMove closes over 'board'. 'board' must be in dependency of useEffect.
  // But changing board triggers effect? Yes. Start effect -> check condition.
  // Condition: currentPlayer !== userColor.
  // If AI moves, currentPlayer changes to User (== userColor). Effect runs, condition fails. unique.
  // So adding 'board' to dependency is safe.

  const handleCellClick = (row, col) => {
    if (winner) return;
    if (isAiThinking) return; // Block input during AI turn
    if (currentPlayer !== userColor) return; // Not user's turn

    if (board[row][col] !== 0) {
      setErrorMessage("이미 돌이 놓여있는 자리입니다.");
      setTimeout(() => setErrorMessage(""), 2000);
      return;
    }

    const newBoard = board.map(r => [...r]);
    newBoard[row][col] = currentPlayer;
    setBoard(newBoard);

    setMoveHistory([...moveHistory, { row, col, player: currentPlayer }]);

    if (checkWin(newBoard, row, col, currentPlayer)) {
      setWinner(currentPlayer);
      // AI doesn't move.
    } else {
      setCurrentPlayer(currentPlayer === 1 ? 2 : 1);
    }
  };

  const resetGame = () => {
    setBoard(Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0)));
    setCurrentPlayer(1);
    setWinner(null);
    setMoveHistory([]);
    setErrorMessage("");
    setIsAiThinking(false);
    setCheerMessage(null);
    // userColor remains same? Or swap? Usually reset keeps settings.
  };

  const toggleUserColor = () => {
    if (moveHistory.length > 0) {
      if (!window.confirm("게임을 재시작하시겠습니까?")) return;
    }
    const newColor = userColor === 1 ? 2 : 1;
    setUserColor(newColor);

    // Reset logic
    setBoard(Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0)));
    setCurrentPlayer(1); // Black always starts
    setWinner(null);
    setMoveHistory([]);
    setErrorMessage("");
    setIsAiThinking(false);
    setCheerMessage(null);
  };

  // Render Board Grid
  // We need lines and intersections.
  // Visual approach: 
  // 15x15 cells. The stones are placed on intersections.
  // Standard CSS grid gap approach works well if we style the cells as lines.

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col items-center justify-center font-sans select-none relative overflow-hidden">

      {/* Header */}
      <h1 className="text-4xl font-bold text-stone-800 mb-2">오목 (Omok) vs AI</h1>
      <p className="text-stone-500 mb-6 font-medium">
        당신은 <span className={`font-bold ${userColor === 1 ? 'text-black' : 'text-stone-600'}`}>{userColor === 1 ? "흑돌(선공)" : "백돌(후공)"}</span> 입니다.
      </p>



      {/* Status Bar */}
      <div className="flex items-center gap-8 mb-6 bg-white px-8 py-3 rounded-full shadow-sm border border-stone-200">
        <div className={`flex items-center gap-2 ${currentPlayer === 1 && !winner ? 'opacity-100 scale-110 font-bold' : 'opacity-50'} transition-all`}>
          <div className="w-4 h-4 rounded-full bg-black shadow-sm"></div>
          <span>흑돌 {userColor === 1 ? "(나)" : "(AI)"}</span>
          {isAiThinking && userColor !== 1 && <span className="text-xs text-stone-500 animate-pulse">생각중...</span>}
        </div>
        <div className="h-6 w-px bg-stone-300"></div>
        <div className={`flex items-center gap-2 ${currentPlayer === 2 && !winner ? 'opacity-100 scale-110 font-bold' : 'opacity-50'} transition-all`}>
          <div className="w-4 h-4 rounded-full bg-white border border-stone-300 shadow-sm"></div>
          <span>백돌 {userColor === 2 ? "(나)" : "(AI)"}</span>
          {isAiThinking && userColor !== 2 && <span className="text-xs text-stone-500 animate-pulse">생각중...</span>}
        </div>
      </div>

      {/* Notification / Winner Modal */}
      {winner && (
        <div className="absolute top-20 z-50 animate-bounce">
          <div className="bg-yellow-400 text-yellow-900 px-6 py-2 rounded-full font-bold shadow-lg border-2 border-white flex items-center gap-2">
            <TrophyIcon />
            {winner === 1 ? "흑돌 승리!" : "백돌 승리!"}
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="absolute top-24 z-50 animate-pulse">
          <div className="bg-red-50 text-red-600 px-4 py-1 rounded-full text-sm font-medium border border-red-200 flex items-center gap-2">
            <AlertCircle size={16} /> {errorMessage}
          </div>
        </div>
      )}

      {/* Game Board Container */}
      <div className="relative p-4 bg-[#eab308] rounded-lg shadow-2xl border-b-8 border-[#ca8a04]">

        {/* Cheering Message Overlay (Moved inside Board) */}
        {cheerMessage && (
          <div
            className={`absolute top-4 ${cheerMessage.side === 'left' ? 'left-4' : 'right-4'} z-50 animate-bounce transition-all duration-500`}
          >
            <div className="relative bg-white border-2 border-stone-800 rounded-2xl px-6 py-4 shadow-xl">
              <p className="text-lg font-bold text-stone-800 whitespace-nowrap">{cheerMessage.text}</p>
              <div className={`absolute bottom-[-8px] ${cheerMessage.side === 'left' ? 'left-6' : 'right-6'} w-4 h-4 bg-white border-b-2 border-r-2 border-stone-800 transform rotate-45`}></div>
            </div>
          </div>
        )}
        {/* The Grid Lines Layer */}
        <div
          className="grid"
          style={{
            gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
            width: 'min(90vw, 600px)',
            aspectRatio: '1/1',
          }}
        >
          {/* Draw standard 15x15 board cells. 
                Actually, standard board has lines. Stones are on intersections.
                If we make N cells, we have N centers.
                The board background (lines) can be drawn with CSS gradients or separate divs.
                Here, let's use a simpler approach: Each cell contains the intersection.
            */}
          {board.map((row, rIdx) => (
            row.map((cell, cIdx) => (
              <div
                key={`${rIdx}-${cIdx}`}
                className="relative cursor-pointer flex items-center justify-center group"
                onClick={() => handleCellClick(rIdx, cIdx)}
              >
                {/* Horizontal Line */}
                <div className={`absolute w-full h-0.5 bg-stone-800/80 z-0 ${cIdx === 0 ? 'left-1/2 w-1/2' : ''} ${cIdx === GRID_SIZE - 1 ? 'w-1/2 right-1/2 left-0' : ''}`}></div>
                {/* Vertical Line */}
                <div className={`absolute h-full w-0.5 bg-stone-800/80 z-0 ${rIdx === 0 ? 'top-1/2 h-1/2' : ''} ${rIdx === GRID_SIZE - 1 ? 'h-1/2 bottom-1/2 top-0' : ''}`}></div>

                {/* Center Dot (Hwajeom) - at specific points (3,3), (3,11), (7,7), (11,3), (11,11) for 15x15? 
                           Standard Gomoku 15x15 often uses 3,3 (4th line) from edges and center?
                           Indices: 3, 11 (which is 15-4), and 7 (center).
                        */}
                {isHwajeom(rIdx, cIdx) && (
                  <div className="absolute w-2 h-2 rounded-full bg-stone-800 z-0"></div>
                )}

                {/* Hover Preview (Ghost Stone) */}
                {!cell && !winner && (
                  <div className={`w-[80%] h-[80%] rounded-full opacity-0 group-hover:opacity-40 transition-opacity z-10 ${currentPlayer === 1 ? 'bg-black' : 'bg-white'}`}></div>
                )}

                {/* Placed Stone */}
                {cell !== 0 && (
                  <div className={`absolute w-[90%] h-[90%] rounded-full shadow-md z-20 ${cell === 1 ? 'bg-gradient-to-br from-stone-800 to-black' : 'bg-gradient-to-br from-white to-stone-200 border border-stone-300'}`}></div>
                )}

                {/* Last Move Marker */}
                {moveHistory.length > 0 &&
                  moveHistory[moveHistory.length - 1].row === rIdx &&
                  moveHistory[moveHistory.length - 1].col === cIdx && (
                    <div className={`absolute w-2 h-2 rounded-full z-30 ${cell === 1 ? 'bg-white/50' : 'bg-black/30'}`}></div>
                  )}
              </div>
            ))
          ))}
        </div>
      </div>

      {/* Footer Controls */}
      <div className="mt-8">
        <button
          onClick={resetGame}
          className="flex items-center gap-2 px-6 py-2 bg-stone-800 text-stone-100 rounded-lg font-bold hover:bg-stone-900 transition-colors shadow-md active:translate-y-0.5"
        >
          <RotateCcw size={18} /> 게임 재시작
        </button>
      </div>

    </div>
  );
}

const isHwajeom = (r, c) => {
  const points = [3, 7, 11];
  return points.includes(r) && points.includes(c);
}

const TrophyIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
    <path d="M4 22h16" />
    <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
  </svg>
);
