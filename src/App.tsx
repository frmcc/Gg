import React, { useState, useEffect } from 'react';
import { Settings, ArrowLeft } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

// --- Types ---
type RunResult = {
  type: 'pass' | 'progression' | 'soft-fail' | 'hard-fail' | 'warning' | 'fail';
  label: string;
};

type RunEntry = {
  date: string;
  avgHR: number;
  maxHR?: number;
  result: RunResult;
  pace?: number;
  duration?: number;
};

type SessionData = {
  pace: number;
  duration: number;
  streak: number;
  runs: RunEntry[];
};

type WalkData = {
  runs: RunEntry[];
};

type AppData = {
  monZ2: SessionData;
  satLong: SessionData;
  walk: WalkData;
};

type Screen = 'home' | 'session' | 'log-run' | 'walk-screen' | 'log-walk';
type SessionKey = 'monZ2' | 'satLong';

// --- Constants & Config ---
const STORAGE_KEY = 'cardio-tracker-data';

const DEFAULTS = (): AppData => ({
  monZ2: { pace: 8.0, duration: 45, streak: 0, runs: [] },
  satLong: { pace: 7.5, duration: 60, streak: 0, runs: [] },
  walk: { runs: [] }
});

const CFG = {
  monZ2: {
    title: 'MON Z2',
    acc: 'text-success',
    pipOn: 'bg-success',
    durCap: 50,
    durStep: 5,
    rules: (
      <>
        Zone 2 target: <span className="text-light">147–161 BPM</span><br />
        <span className="text-light">PASS</span>: avg ≤ 161 AND max ≤ 175 → streak +1<br />
        Two consecutive passes = progression<br />
        <span className="text-light">SOFT FAIL</span>: avg &gt; 161 OR max &gt; 175 → streak 0, same Rx<br />
        <span className="text-light">HARD FAIL</span>: avg &gt; 175 → pace − 0.5 km/h (min 5.0)
      </>
    )
  },
  satLong: {
    title: 'SAT LONG',
    acc: 'text-info',
    pipOn: 'bg-info',
    durCap: 120,
    durStep: 10,
    rules: (
      <>
        Zone 2 target: <span className="text-light">147–161 BPM</span><br />
        <span className="text-light">PASS</span>: avg ≤ 161 AND max ≤ 175 → streak +1<br />
        Two consecutive passes = progression<br />
        <span className="text-light">SOFT FAIL</span>: avg &gt; 161 OR max &gt; 175 → streak 0, same Rx<br />
        <span className="text-light">HARD FAIL</span>: avg &gt; 175 → pace − 0.5 km/h (min 5.0)<br />
        At 120 min: <span className="text-light">20K READY</span>
      </>
    )
  }
};

// --- Helpers ---
function fmtDate(d: Date) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${days[d.getDay()]} ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function resultClass(type: string) {
  return {
    pass: 'text-success',
    progression: 'text-success',
    'soft-fail': 'text-warning',
    'hard-fail': 'text-danger',
    warning: 'text-warning',
    fail: 'text-danger'
  }[type] || '';
}

// --- Evaluation Logic ---
function evalRun(avgHR: number, maxHR: number, key: SessionKey, data: AppData) {
  const s = data[key];
  const cfg = CFG[key];
  let result: RunResult, pace = s.pace, dur = s.duration, streak = s.streak;

  if (avgHR > 175) {
    pace = Math.max(5.0, +((s.pace - 0.5).toFixed(1)));
    streak = 0;
    result = { type: 'hard-fail', label: `Too high — pace dropped to ${pace.toFixed(1)} km/h` };
  } else if (avgHR <= 161 && maxHR <= 175) {
    const next = s.streak + 1;
    if (next >= 2) {
      streak = 0;
      if (s.duration < cfg.durCap) {
        dur = Math.min(cfg.durCap, s.duration + cfg.durStep);
        let lbl = `Pass 2/2 — duration up to ${dur} min!`;
        if (key === 'satLong' && dur >= 120) lbl += ' 20K READY!';
        result = { type: 'progression', label: lbl };
      } else {
        pace = +((s.pace + 0.5).toFixed(1));
        result = { type: 'progression', label: `Pass 2/2 — pace up to ${pace.toFixed(1)} km/h!` };
      }
    } else {
      streak = next;
      result = { type: 'pass', label: `Pass ${streak}/2` };
    }
  } else {
    streak = 0;
    result = { type: 'soft-fail', label: 'Streak reset — same prescription' };
  }

  return { result, pace, dur, streak };
}

function evalWalk(avgHR: number): RunResult {
  if (avgHR <= 130) return { type: 'pass', label: 'Pass — HR within zone' };
  if (avgHR <= 140) return { type: 'warning', label: 'Warning — HR elevated (131–140)' };
  return { type: 'fail', label: 'Fail — HR too high (> 140)' };
}

// --- Components ---

const ScreenHeader = ({ title, onBack }: { title: string, onBack: () => void }) => (
  <div className="d-flex align-items-center mb-4 flex-shrink-0">
    <button onClick={onBack} className="btn btn-link text-secondary text-decoration-none d-flex align-items-center p-0 me-3">
      <ArrowLeft size={20} className="me-1" /> Back
    </button>
    <h5 className="mb-0 text-uppercase text-secondary tracking-wider">{title}</h5>
  </div>
);

const RulesBox = ({ children }: { children: React.ReactNode }) => (
  <div className="card bg-dark border-secondary mb-3 flex-shrink-0">
    <div className="card-body text-secondary small lh-lg">
      {children}
    </div>
  </div>
);

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <div className="small text-uppercase text-secondary mb-2 tracking-wider flex-shrink-0">
    {children}
  </div>
);

const EntryCard = ({ entry }: { entry: RunEntry }) => (
  <div className="card bg-dark border-secondary mb-2">
    <div className="card-body py-2 px-3">
      <div className="d-flex justify-content-between align-items-baseline mb-1">
        <div className="small text-secondary">{entry.date}</div>
        <div className={`small text-end ${resultClass(entry.result.type)}`}>
          {entry.result.label}
        </div>
      </div>
      <div className="fs-4">
        {entry.avgHR} <small className="text-secondary fs-6">avg</small>
        {entry.maxHR && (
          <>
            <span className="text-secondary mx-1">/</span>
            {entry.maxHR} <small className="text-secondary fs-6">max</small>
          </>
        )}
      </div>
      {entry.pace && entry.duration && (
        <div className="small text-secondary mt-1">
          {entry.pace.toFixed(1)} km/h · {entry.duration} min
        </div>
      )}
    </div>
  </div>
);

export default function App() {
  const [data, setData] = useState<AppData>(DEFAULTS());
  const [screen, setScreen] = useState<Screen>('home');
  const [currentSession, setCurrentSession] = useState<SessionKey | null>(null);
  const [showResetModal, setShowResetModal] = useState(false);

  // Form states
  const [avgHR, setAvgHR] = useState('');
  const [maxHR, setMaxHR] = useState('');
  const [walkHR, setWalkHR] = useState('');
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [walkResultValue, setWalkResultValue] = useState<RunResult | null>(null);

  // Load data on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setData(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to parse stored data", e);
    }
  }, []);

  // Save data on change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  const handleReset = () => {
    setData(DEFAULTS());
    setShowResetModal(false);
  };

  const handleSaveRun = () => {
    if (runResult) {
      setScreen('session');
      setRunResult(null);
      setAvgHR('');
      setMaxHR('');
      return;
    }

    const avg = parseInt(avgHR, 10);
    const max = parseInt(maxHR, 10);
    if (!avg || !max || avg < 40 || max < 40 || !currentSession) {
      alert('Please enter valid heart rate values.');
      return;
    }

    const s = data[currentSession];
    const ev = evalRun(avg, max, currentSession, data);
    const entry: RunEntry = {
      date: fmtDate(new Date()),
      avgHR: avg,
      maxHR: max,
      result: ev.result,
      pace: s.pace,
      duration: s.duration
    };

    setData(prev => ({
      ...prev,
      [currentSession]: {
        ...prev[currentSession],
        runs: [...prev[currentSession].runs, entry],
        pace: ev.pace,
        duration: ev.dur,
        streak: ev.streak
      }
    }));

    setRunResult(ev.result);
  };

  const handleSaveWalk = () => {
    if (walkResultValue) {
      setScreen('walk-screen');
      setWalkResultValue(null);
      setWalkHR('');
      return;
    }

    const avg = parseInt(walkHR, 10);
    if (!avg || avg < 40) {
      alert('Please enter a valid heart rate value.');
      return;
    }

    const result = evalWalk(avg);
    const entry: RunEntry = {
      date: fmtDate(new Date()),
      avgHR: avg,
      result
    };

    setData(prev => ({
      ...prev,
      walk: {
        runs: [...prev.walk.runs, entry]
      }
    }));

    setWalkResultValue(result);
  };

  // --- Screen Renders ---

  const renderHome = () => (
    <motion.div
      key="home"
      initial={{ x: '-100%' }}
      animate={{ x: 0 }}
      exit={{ x: '-100%' }}
      transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
      className="position-absolute w-100 h-100 d-flex flex-column p-4 overflow-auto no-scrollbar"
    >
      <button 
        onClick={() => setShowResetModal(true)}
        className="btn btn-link text-secondary position-absolute top-0 end-0 m-3 p-2"
      >
        <Settings size={24} />
      </button>
      
      <div className="flex-grow-1" />
      
      <div className="d-flex flex-column gap-3 justify-content-center">
        <div className="text-center small text-uppercase text-secondary tracking-wider mb-4">
          Cardio Tracker
        </div>
        
        <button 
          onClick={() => { setCurrentSession('monZ2'); setScreen('session'); }}
          className="btn btn-success btn-lg py-4 fw-bold text-uppercase tracking-wider fs-4"
        >
          Mon Z2
        </button>
        
        <button 
          onClick={() => { setCurrentSession('satLong'); setScreen('session'); }}
          className="btn btn-info btn-lg py-4 fw-bold text-uppercase tracking-wider fs-4 text-white"
        >
          Sat Long
        </button>
        
        <button 
          onClick={() => setScreen('walk-screen')}
          className="btn btn-outline-secondary btn-lg py-3 fw-bold text-uppercase tracking-wider mt-2"
        >
          Walk
        </button>
      </div>
      
      <div className="flex-grow-1" />
    </motion.div>
  );

  const renderSession = () => {
    if (!currentSession) return null;
    const s = data[currentSession];
    const cfg = CFG[currentSession];
    const last2 = [...s.runs].slice(-2).reverse();

    return (
      <motion.div
        key="session"
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
        className="position-absolute w-100 h-100 d-flex flex-column p-4 overflow-auto no-scrollbar bg-dark text-light"
      >
        <ScreenHeader title={cfg.title} onBack={() => setScreen('home')} />
        
        <RulesBox>{cfg.rules}</RulesBox>
        
        <div className="card bg-dark border-secondary mb-3 text-center flex-shrink-0">
          <div className="card-body">
            <div className="small text-uppercase text-secondary tracking-wider mb-3">
              Current Prescription
            </div>
            <div className="d-flex justify-content-center gap-5">
              <div className="d-flex flex-column align-items-center">
                <div className={`display-4 fw-bold lh-1 ${cfg.acc}`}>
                  {s.pace.toFixed(1)}
                </div>
                <div className="small text-secondary tracking-wider mt-2">km/h</div>
              </div>
              <div className="d-flex flex-column align-items-center">
                <div className={`display-4 fw-bold lh-1 ${cfg.acc}`}>
                  {s.duration}
                </div>
                <div className="small text-secondary tracking-wider mt-2">MIN</div>
              </div>
            </div>
            
            <div className="mt-3 small text-secondary tracking-wider d-flex align-items-center justify-content-center gap-2">
              STREAK
              <span className={`d-inline-block rounded-circle ${s.streak >= 1 ? cfg.pipOn : 'bg-secondary'}`} style={{width: '10px', height: '10px', opacity: s.streak >= 1 ? 1 : 0.3}} />
              <span className={`d-inline-block rounded-circle ${s.streak >= 2 ? cfg.pipOn : 'bg-secondary'}`} style={{width: '10px', height: '10px', opacity: s.streak >= 2 ? 1 : 0.3}} />
            </div>
            
            {currentSession === 'satLong' && s.duration >= 120 && (
              <div className="d-inline-block mt-3 bg-info text-dark small fw-bold tracking-wider py-1 px-3 rounded">
                20K READY
              </div>
            )}
          </div>
        </div>
        
        <SectionLabel>Last 2 Runs</SectionLabel>
        <div className="d-flex flex-column gap-2 flex-shrink-0 mb-4">
          {last2.length === 0 ? (
            <div className="text-secondary small text-center p-3">No runs logged yet</div>
          ) : (
            last2.map((r, i) => <EntryCard key={i} entry={r} />)
          )}
        </div>
        
        <div className="flex-grow-1" />
        
        <button 
          onClick={() => {
            setAvgHR('');
            setMaxHR('');
            setRunResult(null);
            setScreen('log-run');
          }}
          className="btn btn-outline-light btn-lg py-3 fw-bold text-uppercase tracking-wider flex-shrink-0"
        >
          Log Run
        </button>
      </motion.div>
    );
  };

  const renderLogRun = () => (
    <motion.div
      key="log-run"
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
      className="position-absolute w-100 h-100 d-flex flex-column p-4 overflow-auto no-scrollbar bg-dark text-light"
    >
      <ScreenHeader title="Log Run" onBack={() => setScreen('session')} />
      
      <div className="d-flex flex-column gap-4 flex-shrink-0">
        <div>
          <label className="form-label small text-uppercase text-secondary tracking-wider">Avg Heart Rate</label>
          <input 
            type="number" 
            value={avgHR}
            onChange={e => setAvgHR(e.target.value)}
            className="form-control form-control-lg bg-dark text-light border-secondary text-center display-4 py-3"
            min="40" max="230" inputMode="numeric"
            disabled={!!runResult}
          />
        </div>
        <div>
          <label className="form-label small text-uppercase text-secondary tracking-wider">Max Heart Rate</label>
          <input 
            type="number" 
            value={maxHR}
            onChange={e => setMaxHR(e.target.value)}
            className="form-control form-control-lg bg-dark text-light border-secondary text-center display-4 py-3"
            min="40" max="230" inputMode="numeric"
            disabled={!!runResult}
          />
        </div>
        
        <AnimatePresence>
          {runResult && (
            <motion.div 
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="card bg-dark border-secondary text-center p-4 mt-2"
            >
              <span className={`fs-5 ${resultClass(runResult.type)}`}>{runResult.label}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      
      <div className="flex-grow-1" />
      
      <button 
        onClick={handleSaveRun}
        className="btn btn-outline-light btn-lg py-3 fw-bold text-uppercase tracking-wider flex-shrink-0 mt-4"
      >
        {runResult ? 'Done' : 'Save'}
      </button>
    </motion.div>
  );

  const renderWalkScreen = () => {
    const last2 = [...data.walk.runs].slice(-2).reverse();
    
    return (
      <motion.div
        key="walk-screen"
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
        className="position-absolute w-100 h-100 d-flex flex-column p-4 overflow-auto no-scrollbar bg-dark text-light"
      >
        <ScreenHeader title="Walk" onBack={() => setScreen('home')} />
        
        <RulesBox>
          <span className="text-light">40 min, keep HR ≤ 130</span><br />
          Warning if 131–140<br />
          Fail if &gt; 140
        </RulesBox>
        
        <SectionLabel>Last 2 Walks</SectionLabel>
        <div className="d-flex flex-column gap-2 flex-shrink-0 mb-4">
          {last2.length === 0 ? (
            <div className="text-secondary small text-center p-3">No walks logged yet</div>
          ) : (
            last2.map((r, i) => <EntryCard key={i} entry={r} />)
          )}
        </div>
        
        <div className="flex-grow-1" />
        
        <button 
          onClick={() => {
            setWalkHR('');
            setWalkResultValue(null);
            setScreen('log-walk');
          }}
          className="btn btn-outline-light btn-lg py-3 fw-bold text-uppercase tracking-wider flex-shrink-0"
        >
          Log Walk
        </button>
      </motion.div>
    );
  };

  const renderLogWalk = () => (
    <motion.div
      key="log-walk"
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
      className="position-absolute w-100 h-100 d-flex flex-column p-4 overflow-auto no-scrollbar bg-dark text-light"
    >
      <ScreenHeader title="Log Walk" onBack={() => setScreen('walk-screen')} />
      
      <div className="d-flex flex-column gap-4 flex-shrink-0">
        <div>
          <label className="form-label small text-uppercase text-secondary tracking-wider">Avg Heart Rate</label>
          <input 
            type="number" 
            value={walkHR}
            onChange={e => setWalkHR(e.target.value)}
            className="form-control form-control-lg bg-dark text-light border-secondary text-center display-4 py-3"
            min="40" max="200" inputMode="numeric"
            disabled={!!walkResultValue}
          />
        </div>
        
        <AnimatePresence>
          {walkResultValue && (
            <motion.div 
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="card bg-dark border-secondary text-center p-4 mt-2"
            >
              <span className={`fs-5 ${resultClass(walkResultValue.type)}`}>{walkResultValue.label}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      
      <div className="flex-grow-1" />
      
      <button 
        onClick={handleSaveWalk}
        className="btn btn-outline-light btn-lg py-3 fw-bold text-uppercase tracking-wider flex-shrink-0 mt-4"
      >
        {walkResultValue ? 'Done' : 'Save'}
      </button>
    </motion.div>
  );

  return (
    <div className="position-relative w-100 vh-100 overflow-hidden bg-dark text-light" style={{fontFamily: 'Courier New, Courier, monospace'}}>
      <AnimatePresence initial={false}>
        {screen === 'home' && renderHome()}
        {screen === 'session' && renderSession()}
        {screen === 'log-run' && renderLogRun()}
        {screen === 'walk-screen' && renderWalkScreen()}
        {screen === 'log-walk' && renderLogWalk()}
      </AnimatePresence>

      {/* Reset Modal */}
      <AnimatePresence>
        {showResetModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-75 d-flex align-items-center justify-content-center p-3"
            style={{ zIndex: 1050 }}
          >
            <div className="card bg-dark border-secondary w-100" style={{maxWidth: '320px'}}>
              <div className="card-body p-4">
                <h6 className="text-uppercase text-secondary tracking-wider mb-3">Reset All Data</h6>
                <p className="text-light mb-4">
                  Deletes all runs and resets prescriptions to defaults. This cannot be undone.
                </p>
                <div className="d-flex gap-2">
                  <button 
                    onClick={() => setShowResetModal(false)}
                    className="btn btn-outline-secondary w-50 fw-bold text-uppercase tracking-wider"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleReset}
                    className="btn btn-danger w-50 fw-bold text-uppercase tracking-wider"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
