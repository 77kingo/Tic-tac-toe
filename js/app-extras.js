// app-extras.js - Tic-Tac-Toe with AI (minimax), scoreboard, confetti, shareable URL
(function(){
  // State
  let board = Array(9).fill(null);
  let turn = 'X';
  let winner = null;
  let soundsEnabled = true;
  let audioCtx = null;
  let aiEnabled = false; // play vs computer (Computer plays 'O')
  const HUMAN = 'X', AI = 'O';

  // Scoreboard (persistent)
  const scoreKey = 'ttt-scoreboard-v1';
  let scores = { X:0, O:0, T:0 };
  function loadScores(){ try{ const s = JSON.parse(localStorage.getItem(scoreKey)); if(s) scores = s; }catch(e){} updateScoreUI(); }
  function saveScores(){ localStorage.setItem(scoreKey, JSON.stringify(scores)); updateScoreUI(); }
  function resetScores(){ scores = { X:0, O:0, T:0 }; saveScores(); }

  const WIN_COMBOS = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const boardEl = document.getElementById('board');
  const statusEl = document.getElementById('status');
  const overlay = document.getElementById('overlay');
  const confettiCanvas = document.getElementById('confetti-canvas');
  const newBtn = document.getElementById('new-game');
  const copyBtn = document.getElementById('copy-link');
  const flipBtn = document.getElementById('flip-turn');
  const soundsCheckbox = document.getElementById('sounds-checkbox');
  const aiCheckbox = document.getElementById('ai-checkbox');
  const resetScoreBtn = document.getElementById('reset-score');
  const scoreXEl = document.getElementById('score-x');
  const scoreOEl = document.getElementById('score-o');
  const scoreTieEl = document.getElementById('score-tie');

  // create cells
  for(let i=0;i<9;i++){
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.dataset.index = i;
    cell.setAttribute('role','button');
    cell.setAttribute('aria-label', `Cell ${i+1}`);
    cell.addEventListener('click', onCellClick);
    boardEl.appendChild(cell);
  }

  // Audio
  function ensureAudio(){ if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }
  function playClick(){ if(!soundsEnabled) return; ensureAudio(); const o = audioCtx.createOscillator(); const g = audioCtx.createGain(); o.type='sine'; o.frequency.setValueAtTime(700,audioCtx.currentTime); g.gain.setValueAtTime(0.0001,audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.12,audioCtx.currentTime+0.01); g.gain.exponentialRampToValueAtTime(0.0001,audioCtx.currentTime+0.22); o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime+0.24); }
  function playWin(){ if(!soundsEnabled) return; ensureAudio(); const now = audioCtx.currentTime; const o1=audioCtx.createOscillator(), o2=audioCtx.createOscillator(), g=audioCtx.createGain(); o1.type='triangle'; o2.type='sawtooth'; o1.frequency.setValueAtTime(440,now); o2.frequency.setValueAtTime(660,now); g.gain.setValueAtTime(0.0001,now); g.gain.exponentialRampToValueAtTime(0.12,now+0.01); g.gain.exponentialRampToValueAtTime(0.0001,now+0.6); o1.connect(g); o2.connect(g); g.connect(audioCtx.destination); o1.start(); o2.start(); o1.stop(now+0.62); o2.stop(now+0.62); }

  // Render
  function renderBoard(){ const cells = boardEl.querySelectorAll('.cell'); for(let i=0;i<9;i++){ const c=cells[i]; c.classList.remove('x','o','win-cell'); c.textContent = board[i] || ''; if(board[i]==='X') c.classList.add('x'); if(board[i]==='O') c.classList.add('o'); } }
  function updateStatus(){ if(winner){ statusEl.textContent = winner==='T' ? "It's a tie!" : `${winner} wins!`; } else { statusEl.textContent = `Turn: ${turn}`; } }

  // Winner check
  function checkWinnerState(bd){ for(const combo of WIN_COMBOS){ const [a,b,c]=combo; if(bd[a] && bd[a]===bd[b] && bd[a]===bd[c]) return {winner:bd[a],combo}; } if(bd.every(Boolean)) return {winner:'T',combo:null}; return null; }

  // Draw winning line
  function drawWinningLine(combo){ overlay.innerHTML=''; if(!combo) return; const rect = boardEl.getBoundingClientRect(); const cells = boardEl.querySelectorAll('.cell'); const p0 = cells[combo[0]].getBoundingClientRect(); const p2 = cells[combo[2]].getBoundingClientRect(); const x1 = p0.left + p0.width/2; const y1 = p0.top + p0.height/2; const x2 = p2.left + p2.width/2; const y2 = p2.top + p2.height/2; const svgRect = overlay.getBoundingClientRect(); const lx = x1 - svgRect.left; const ly = y1 - svgRect.top; const rx = x2 - svgRect.left; const ry = y2 - svgRect.top; const line = document.createElementNS('http://www.w3.org/2000/svg','line'); line.setAttribute('x1',lx); line.setAttribute('y1',ly); line.setAttribute('x2',rx); line.setAttribute('y2',ry); line.setAttribute('stroke-width',8); line.setAttribute('stroke-linecap','round'); line.setAttribute('stroke','rgba(255,255,255,0.95)'); line.setAttribute('stroke-dasharray','1000'); line.setAttribute('stroke-dashoffset','1000'); line.style.transition='stroke-dashoffset 600ms cubic-bezier(.2,.9,.3,1)'; overlay.appendChild(line); const cellsArr = boardEl.querySelectorAll('.cell'); combo.forEach(i=>cellsArr[i].classList.add('win-cell')); requestAnimationFrame(()=>{ line.setAttribute('stroke-dashoffset','0'); }); }

  // URL encoding
  function updateUrl(){ const b = board.map(v=>v?v:'-').join(''); const params = new URLSearchParams(window.location.search); params.set('b',b); params.set('t',turn); const newUrl = window.location.pathname + '?' + params.toString(); try{ history.replaceState({},'',newUrl);}catch(e){} }

  function parseUrl(){ const params = new URLSearchParams(window.location.search); const b = params.get('b'); const t = params.get('t'); if(b && b.length===9){ board = b.split('').map(ch=> ch==='-'? null: (ch==='X'?'X':'O')); } if(t && (t==='X'||t==='O')) turn = t; }

  // Share link
  async function copyShareLink(){ updateUrl(); const url = window.location.href; try{ await navigator.clipboard.writeText(url); copyBtn.textContent='Link Copied!'; setTimeout(()=>copyBtn.textContent='Copy Share Link',1200); }catch(e){ prompt('Copy this link',url); } }

  // Minimax AI
  function minimax(bd, player){ const r = checkWinnerState(bd); if(r){ if(r.winner==='X') return {score:-10}; if(r.winner==='O') return {score:10}; return {score:0}; } const moves = []; for(let i=0;i<9;i++){ if(!bd[i]){ const move = {}; move.index=i; bd[i]=player; const result = minimax(bd, player==='O'?'X':'O'); move.score = result.score; bd[i]=null; moves.push(move); } } let bestMove; if(player==='O'){ let bestScore=-Infinity; for(const m of moves){ if(m.score>bestScore){ bestScore=m.score; bestMove=m; } } } else { let bestScore=Infinity; for(const m of moves){ if(m.score<bestScore){ bestScore=m.score; bestMove=m; } } } return bestMove||{score:0}; }

  // Make move
  function makeMove(idx){ if(winner) return; if(board[idx]) return; board[idx]=turn; playClick(); const res = checkWinnerState(board); if(res){ winner=res.winner; if(winner!=='T'){ drawWinningLine(res.combo); playWin(); scores[winner]++; saveScores(); startConfetti(); } else { scores.T++; saveScores(); } } else { turn = turn==='X'?'O':'X'; } renderBoard(); updateStatus(); updateUrl(); if(aiEnabled && !winner && turn===AI){ // let AI think briefly
    setTimeout(()=>{ const copy = board.slice(); const best = minimax(copy, AI); if(best && typeof best.index==='number') makeMove(best.index); }, 350);
  } }

  // Handlers
  function onCellClick(e){ const idx = Number(e.currentTarget.dataset.index); if(!audioCtx && soundsEnabled) ensureAudio(); makeMove(idx); }

  function ensureAudio(){ if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }

  function newGame(){ board = Array(9).fill(null); turn='X'; winner=null; overlay.innerHTML=''; stopConfetti(); renderBoard(); updateStatus(); updateUrl(); // if AI enabled and AI starts, make move
    if(aiEnabled && turn===AI){ setTimeout(()=>{ const best=minimax(board,AI); if(best && best.index!=null) makeMove(best.index); }, 250); } }

  function flipSides(){ board = board.map(v=> v==='X'?'O':(v==='O'?'X':null)); turn = turn==='X'?'O':'X'; winner=null; overlay.innerHTML=''; renderBoard(); updateStatus(); updateUrl(); }

  // Score UI
  function updateScoreUI(){ scoreXEl.textContent = scores.X; scoreOEl.textContent = scores.O; scoreTieEl.textContent = scores.T; }

  // Confetti (simple)
  const confetti = [];
  let confettiRAF = null;
  const ctx = confettiCanvas.getContext('2d');
  function resizeConfetti(){ confettiCanvas.width = window.innerWidth; confettiCanvas.height = window.innerHeight; }
  window.addEventListener('resize', resizeConfetti);
  resizeConfetti();
  function startConfetti(){ // spawn pieces
    for(let i=0;i<120;i++){ confetti.push({x:Math.random()*confettiCanvas.width, y:-Math.random()*confettiCanvas.height, vx:(Math.random()-0.5)*4, vy:2+Math.random()*4, size:4+Math.random()*8, hue:Math.floor(Math.random()*360), rot:Math.random()*360, vr: (Math.random()-0.5)*8 }); }
    if(!confettiRAF) confettiLoop(); setTimeout(()=>{ stopConfetti(); }, 3000); }
  function stopConfetti(){ if(confettiRAF){ cancelAnimationFrame(confettiRAF); confettiRAF=null; } confetti.length=0; ctx.clearRect(0,0,confettiCanvas.width,confettiCanvas.height); }
  function confettiLoop(){ confettiRAF = requestAnimationFrame(confettiLoop); ctx.clearRect(0,0,confettiCanvas.width,confettiCanvas.height); for(let i=confetti.length-1;i>=0;i--){ const p = confetti[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.rot += p.vr; ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.rot * Math.PI/180); ctx.fillStyle = `hsl(${p.hue} 70% 55%)`; ctx.fillRect(-p.size/2, -p.size/2, p.size, p.size); ctx.restore(); if(p.y > confettiCanvas.height + 50 || p.x < -50 || p.x > confettiCanvas.width+50){ confetti.splice(i,1); } } if(confetti.length===0){ stopConfetti(); } }

  // Initialization
  loadScores();
  parseUrl();
  renderBoard();
  updateStatus();
  // Attach handlers
  newBtn.addEventListener('click', newGame);
  copyBtn.addEventListener('click', copyShareLink);
  flipBtn.addEventListener('click', flipSides);
  soundsCheckbox.addEventListener('change', (e)=>{ soundsEnabled = e.target.checked; if(!soundsEnabled && audioCtx){ try{ audioCtx.close(); }catch(e){} audioCtx = null; } });
  aiCheckbox.addEventListener('change', (e)=>{ aiEnabled = e.target.checked; if(aiEnabled){ // if AI enabled and it's O's turn, let AI play
    if(!winner && turn===AI){ setTimeout(()=>{ const best=minimax(board,AI); if(best && typeof best.index==='number') makeMove(best.index); }, 300); } } });
  resetScoreBtn.addEventListener('click', ()=>{ if(confirm('Reset scoreboard?')) resetScores(); });

  // Keyboard
  window.addEventListener('keydown',(e)=>{ if(e.key==='r') newGame(); if(e.key==='c') copyShareLink(); });

  // redraw overlay on resize/scroll
  window.addEventListener('resize', ()=>{ if(winner){ const r = checkWinnerState(board); if(r && r.combo) drawWinningLine(r.combo); } });
  window.addEventListener('scroll', ()=>{ if(winner){ const r = checkWinnerState(board); if(r && r.combo) drawWinningLine(r.combo); } });

  // expose for debug
  window.__ttt = { board, makeMove, newGame, minimax };

})();
