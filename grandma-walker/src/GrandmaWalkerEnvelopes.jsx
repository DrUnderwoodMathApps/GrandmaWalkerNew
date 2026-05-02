import React, { useState, useEffect } from 'react';

const GrandmaWalkerEnvelopes = () => {
  const [showStory, setShowStory] = useState(true);
  const [level, setLevel] = useState(1);
  const [numEnvelopes, setNumEnvelopes] = useState(3);
  const [bills, setBills] = useState({ 1000: 0, 100: 0, 10: 0, 1: 0 });
  const [envelopes, setEnvelopes] = useState(Array(3).fill().map(() => ({ 1000: 0, 100: 0, 10: 0, 1: 0 })));
  const [message, setMessage] = useState('');
  const [userAnswer, setUserAnswer] = useState('');
  const [showAnswerInput, setShowAnswerInput] = useState(false);
  const [taskComplete, setTaskComplete] = useState(false);
  const [draggedBill, setDraggedBill] = useState(null);
  const [dragSource, setDragSource] = useState(null);
  const [showInstructions, setShowInstructions] = useState(false);

  // Level 3 states
  const [dividend, setDividend] = useState({ 1000: 0, 100: 0, 10: 0, 1: 0 });
  const [divisor, setDivisor] = useState(0);
  const [quotient, setQuotient] = useState({ 1000: [], 100: [], 10: [], 1: [] });
  const [currentInput, setCurrentInput] = useState('');
  const [step, setStep] = useState(0);
  const [showNextButton, setShowNextButton] = useState(false);

  // Level 3 data - single source of truth with correct structure
  const emptyLevel3Data = () => ({
    distributionHistory: { 1000: [], 100: [], 10: [], 1: [] },
    traded: { 100: 0, 10: 0, 1: 0 },
    totalAvailable: { 1000: 0, 100: 0, 10: 0, 1: 0 },
    currentRemaining: { 1000: 0, 100: 0, 10: 0, 1: 0 }
  });

  const [level3Data, setLevel3Data] = useState(emptyLevel3Data());

  // ─── Level 4 state ────────────────────────────────────────────────────────
  // l4UserInputs: what the student has typed into each cell
  // Structure: { traded: {100:'', 10:'', 1:''}, totalAvailable: {1000:'', ...},
  //              bpe: {1000:'', ...},  (bills per envelope)
  //              distributed: {1000:'', ...}, remaining: {1000:'', ...} }
  const emptyL4Inputs = () => ({
    traded:         { 100: '', 10: '', 1: '' },
    totalAvailable: { 1000: '', 100: '', 10: '', 1: '' },
    bpe:            { 1000: '', 100: '', 10: '', 1: '' },
    distributed:    { 1000: '', 100: '', 10: '', 1: '' },
    remaining:      { 1000: '', 100: '', 10: '', 1: '' },
  });

  // l4RowChecked: which rows have been checked
  const emptyL4Checked = () => ({
    traded: false, totalAvailable: false, bpe: false,
    distributed: false, remaining: false
  });

  // l4RowCorrect: null = unchecked, true = correct, false = wrong
  const emptyL4Correct = () => ({
    traded: null, totalAvailable: null, bpe: null,
    distributed: null, remaining: null
  });

  const emptyL4ColCorrect = () => ({ 1000: null, 100: null, 10: null, 1: null });

  const [l4Inputs, setL4Inputs] = useState(emptyL4Inputs());
  const [l4Correct, setL4Correct] = useState(emptyL4Correct());
  const [l4ColCorrect, setL4ColCorrect] = useState(emptyL4ColCorrect());
  const [l4Started, setL4Started] = useState(false);
  const [l4Complete, setL4Complete] = useState(false);

  // ─── Demo mode state ──────────────────────────────────────────────────────
  const [demoActive, setDemoActive] = useState(false);
  const [demoStepIndex, setDemoStepIndex] = useState(0);
  const [demoPaused, setDemoPaused] = useState(true);
  const [demoExampleNum, setDemoExampleNum] = useState(1);
  const [demoSteps, setDemoSteps] = useState([]);
  const [showDemoChooser, setShowDemoChooser] = useState(false);

  // Compute the correct answers for Level 4 from dividend + divisor
  const computeL4Answers = (div, divis) => {
    const denoms = [1000, 100, 10, 1];
    const traded         = { 100: 0, 10: 0, 1: 0 };
    const totalAvailable = { ...div };
    const bpe            = { 1000: 0, 100: 0, 10: 0, 1: 0 };
    const distributed    = { 1000: 0, 100: 0, 10: 0, 1: 0 };
    const remaining      = { 1000: 0, 100: 0, 10: 0, 1: 0 };

    let carry = { 1000: div[1000], 100: div[100], 10: div[10], 1: div[1] };

    for (let i = 0; i < denoms.length; i++) {
      const d = denoms[i];
      const avail = carry[d];
      totalAvailable[d] = avail;
      const perEnv = Math.floor(avail / divis);
      bpe[d] = perEnv;
      distributed[d] = perEnv * divis;
      remaining[d] = avail - distributed[d];

      // Trade remainder into next denomination
      if (i < denoms.length - 1) {
        const nextD = denoms[i + 1];
        const rate = d / nextD;
        const tradedAmt = remaining[d] * rate;
        traded[nextD] = (traded[nextD] || 0) + tradedAmt;
        carry[nextD] = carry[nextD] + tradedAmt;
      }
    }
    return { traded, totalAvailable, bpe, distributed, remaining };
  };

  const handleEnvelopeCountChange = (count) => {
    const newCount = Math.max(2, Math.min(10, parseInt(count) || 3));
    setNumEnvelopes(newCount);
    setEnvelopes(Array(newCount).fill().map(() => ({ 1000: 0, 100: 0, 10: 0, 1: 0 })));
    setMessage('');
    setShowAnswerInput(false);
    setTaskComplete(false);
  };

  const resetTask = () => {
    if (level === 3 || level === 4) {
      setDividend({ 1000: 0, 100: 0, 10: 0, 1: 0 });
      setDivisor(0);
      setQuotient({ 1000: [], 100: [], 10: [], 1: [] });
      setCurrentInput('');
      setStep(0);
      setShowNextButton(false);
      setLevel3Data(emptyLevel3Data());
      setL4Inputs(emptyL4Inputs());
      setL4Correct(emptyL4Correct());
      setL4ColCorrect(emptyL4ColCorrect());
      setL4Started(false);
      setL4Complete(false);
    } else {
      setBills({ 1000: 0, 100: 0, 10: 0, 1: 0 });
      setEnvelopes(Array(numEnvelopes).fill().map(() => ({ 1000: 0, 100: 0, 10: 0, 1: 0 })));
    }
    setMessage('');
    setUserAnswer('');
    setShowAnswerInput(false);
    setTaskComplete(false);
  };

  const handleBillInputChange = (denomination, value) => {
    const d = parseInt(denomination);
    setBills(prev => ({ ...prev, [d]: Math.max(0, parseInt(value) || 0) }));
  };

  const getBills = (d) => bills[parseInt(d)] || 0;

  const handleDragStart = (e, denomination) => {
    if (getBills(denomination) <= 0) { e.preventDefault(); return; }
    setDraggedBill(denomination);
    setDragSource('bills');
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragStartFromEnvelope = (e, denomination, envelopeIndex) => {
    if (envelopes[envelopeIndex][denomination] <= 0) { e.preventDefault(); return; }
    setDraggedBill(denomination);
    setDragSource(envelopeIndex);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => { setDraggedBill(null); setDragSource(null); };
  const handleDragOver = (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; };

  const handleDropOnEnvelope = (e, envelopeIndex) => {
    e.preventDefault();
    if (!draggedBill) return;
    const db = parseInt(draggedBill);
    if (dragSource === 'bills') {
      if (getBills(db) <= 0) return;
      setBills(prev => ({ ...prev, [db]: (prev[db] || 0) - 1 }));
      setEnvelopes(prev => {
        const n = [...prev];
        n[envelopeIndex] = { ...n[envelopeIndex], [db]: (n[envelopeIndex][db] || 0) + 1 };
        return n;
      });
    } else if (typeof dragSource === 'number' && dragSource !== envelopeIndex) {
      if ((envelopes[dragSource][db] || 0) <= 0) return;
      setEnvelopes(prev => {
        const n = [...prev];
        n[dragSource] = { ...n[dragSource], [db]: n[dragSource][db] - 1 };
        n[envelopeIndex] = { ...n[envelopeIndex], [db]: (n[envelopeIndex][db] || 0) + 1 };
        return n;
      });
    }
    setDraggedBill(null); setDragSource(null);
  };

  const handleDropOnBills = (e) => {
    e.preventDefault();
    if (!draggedBill || dragSource === 'bills') return;
    const db = parseInt(draggedBill);
    if (typeof dragSource === 'number') {
      if ((envelopes[dragSource][db] || 0) <= 0) return;
      setEnvelopes(prev => {
        const n = [...prev];
        n[dragSource] = { ...n[dragSource], [db]: n[dragSource][db] - 1 };
        return n;
      });
      setBills(prev => ({ ...prev, [db]: (prev[db] || 0) + 1 }));
    }
    setDraggedBill(null); setDragSource(null);
  };

  const handleDropOnExchange = (e, targetDenomination) => {
    e.preventDefault();
    if (!draggedBill || draggedBill <= targetDenomination) return;
    const db = parseInt(draggedBill);
    const td = parseInt(targetDenomination);
    if (dragSource === 'bills') {
      if (getBills(db) <= 0) return;
      setBills(prev => ({ ...prev, [db]: (prev[db] || 0) - 1, [td]: (prev[td] || 0) + (db / td) }));
    } else if (typeof dragSource === 'number') {
      if ((envelopes[dragSource][db] || 0) <= 0) return;
      setEnvelopes(prev => {
        const n = [...prev];
        n[dragSource] = { ...n[dragSource], [db]: n[dragSource][db] - 1 };
        return n;
      });
      setBills(prev => ({ ...prev, [td]: (prev[td] || 0) + (db / td) }));
    }
    setDraggedBill(null); setDragSource(null);
  };

  const handleExchangeClick = (fromDenom, toDenom) => {
    const from = parseInt(fromDenom);
    const to = parseInt(toDenom);
    if (getBills(from) <= 0 || from <= to) return;
    const exchangeCount = from / to;
    setBills(prev => ({
      ...prev,
      [from]: prev[from] - 1,
      [to]: (prev[to] || 0) + exchangeCount
    }));
  };

  const addBillToEnvelope = (envelopeIndex, denomination) => {
    const d = parseInt(denomination);
    if (getBills(d) <= 0) return;
    setBills(prev => ({ ...prev, [d]: prev[d] - 1 }));
    setEnvelopes(prev => {
      const n = [...prev];
      n[envelopeIndex] = { ...n[envelopeIndex], [d]: (n[envelopeIndex][d] || 0) + 1 };
      return n;
    });
  };

  const removeBillFromEnvelope = (envelopeIndex, denomination) => {
    const d = parseInt(denomination);
    if ((envelopes[envelopeIndex][d] || 0) <= 0) return;
    setEnvelopes(prev => {
      const n = [...prev];
      n[envelopeIndex] = { ...n[envelopeIndex], [d]: n[envelopeIndex][d] - 1 };
      return n;
    });
    setBills(prev => ({ ...prev, [d]: (prev[d] || 0) + 1 }));
  };

  const calculateEnvelopeTotal = (envelope) =>
    envelope[1000] * 1000 + envelope[100] * 100 + envelope[10] * 10 + envelope[1] * 1;

  const checkDistribution = () => {
    const totals = envelopes.map(calculateEnvelopeTotal);
    const allSame = totals.every(t => t === totals[0]);
    const remainingTotal = Object.entries(bills).reduce((sum, [d, c]) => sum + parseInt(d) * c, 0);
    const totalInEnvelopes = totals.reduce((a, b) => a + b, 0);
    const canDistributeEvenly = remainingTotal % numEnvelopes === 0;
    const amountPerEnvelope = Math.floor(remainingTotal / numEnvelopes);

    if (totalInEnvelopes === 0 && remainingTotal === 0) {
      setMessage("There are no bills to distribute. Please enter some bills first.");
      setShowAnswerInput(false);
      return;
    }

    if (totalInEnvelopes === 0 && remainingTotal > 0) {
      setMessage("You haven't put any bills in the envelopes yet. Start distributing!");
      setShowAnswerInput(false);
      return;
    }

    if (!allSame) {
      setMessage("Not all envelopes have the same amount. Adjust the bills so they're equal.");
      setShowAnswerInput(false);
    } else if (remainingTotal > 0 && canDistributeEvenly && amountPerEnvelope > 0) {
      setMessage(`You still have $${remainingTotal} that can be distributed evenly ($${amountPerEnvelope} per envelope). Please distribute the remaining bills.`);
      setShowAnswerInput(false);
    } else if (remainingTotal > 0 && !canDistributeEvenly) {
      setMessage(`Perfect! All envelopes have the same amount. The remaining $${remainingTotal} cannot be divided evenly among ${numEnvelopes} envelopes. How much is in each envelope?`);
      setShowAnswerInput(true);
    } else {
      setMessage("Perfect! All bills distributed equally. How much is in each envelope?");
      setShowAnswerInput(true);
    }
  };

  const checkAnswer = () => {
    const correct = calculateEnvelopeTotal(envelopes[0]);
    const ans = parseInt(userAnswer) || 0;
    if (ans === correct) {
      setMessage(`Correct! Each envelope contains $${correct}. Great job!`);
      setShowAnswerInput(false);
      setTaskComplete(true);
    } else {
      setMessage(`Not quite. Try again!`);
    }
  };

  // ─── Level 3 functions ────────────────────────────────────────────────────

  const startLevel3 = () => {
    if (divisor <= 0) { setMessage('Please enter a valid number of envelopes.'); return; }

    // Initialize with correct structure, reading directly from dividend state
    const initialData = {
      distributionHistory: { 1000: [], 100: [], 10: [], 1: [] },
      traded: { 100: 0, 10: 0, 1: 0 },
      totalAvailable: { 1000: dividend[1000], 100: dividend[100], 10: dividend[10], 1: dividend[1] },
      currentRemaining: { 1000: dividend[1000], 100: dividend[100], 10: dividend[10], 1: dividend[1] }
    };

    setLevel3Data(initialData);
    setQuotient({ 1000: [], 100: [], 10: [], 1: [] });
    setStep(1);
    setShowNextButton(false);
    setCurrentInput('');
    setMessage('How many $1000 bills will fit in each envelope?');
  };

  const getCurrentDenom = () => {
    if (step === 1) return 1000;
    if (step === 2) return 100;
    if (step === 3) return 10;
    if (step === 4) return 1;
    return null;
  };

  const addToQuotient = () => {
    const denom = getCurrentDenom();
    if (!denom) { setMessage('ERROR: No denomination found'); return; }

    const amount = parseInt(currentInput);
    if (isNaN(amount) || amount < 0) {
      setMessage('Please enter 0 or a positive number.');
      return;
    }

    // Read directly from level3Data to avoid stale closure issues
    setLevel3Data(prev => {
      const available = prev.currentRemaining[denom];
      const canDistribute = Math.floor(available / divisor);

      if (amount > canDistribute) {
        setMessage(`You do not have enough $${denom} bills to distribute ${amount} to each envelope.`);
        return prev; // no change
      }

      const totalUsed = amount * divisor;
      const newRemaining = available - totalUsed;

      const newHistory = [
        ...(prev.distributionHistory[denom] || []),
        { distributed: totalUsed, remaining: newRemaining }
      ];

      const updated = {
        ...prev,
        distributionHistory: { ...prev.distributionHistory, [denom]: newHistory },
        currentRemaining: { ...prev.currentRemaining, [denom]: newRemaining }
      };

      // Update quotient and message after state is settled
      setQuotient(q => ({ ...q, [denom]: [...q[denom], amount] }));
      setCurrentInput('');
      setMessage(`Added ${amount} × $${denom} bills to each envelope. ${newRemaining} remaining.`);

      return updated;
    });
  };

  const moveToNextColumn = () => {
    const denom = getCurrentDenom();
    if (!denom) return;

    // Check if more bills can still be distributed in this column
    const remaining = level3Data.currentRemaining[denom];
    const canStillDistribute = Math.floor(remaining / divisor);
    if (canStillDistribute > 0) {
      setMessage(`You can still add more $${denom} bills to each envelope. Please distribute before moving on.`);
      return;
    }

    setLevel3Data(prev => {
      const remaining = prev.currentRemaining[denom];

      if (denom === 1) {
        const total = quotient[1000].reduce((a,b)=>a+b,0) * 1000
                    + quotient[100].reduce((a,b)=>a+b,0) * 100
                    + quotient[10].reduce((a,b)=>a+b,0) * 10
                    + quotient[1].reduce((a,b)=>a+b,0);
        setMessage(`Done! Each envelope gets $${total}.${remaining > 0 ? ` $${remaining} remaining cannot be evenly distributed.` : ''}`);
        setStep(5);
        setTaskComplete(true);
        return prev;
      }

      const nextDenom = denom === 1000 ? 100 : denom === 100 ? 10 : 1;
      const exchangeRate = denom / nextDenom; // e.g. 1000/100 = 10

      let updated = { ...prev };

      if (remaining > 0) {
        const tradedCount = remaining * exchangeRate;
        const newNextRemaining = prev.currentRemaining[nextDenom] + tradedCount;
        updated = {
          ...updated,
          traded: { ...prev.traded, [nextDenom]: (prev.traded[nextDenom] || 0) + tradedCount },
          totalAvailable: { ...prev.totalAvailable, [nextDenom]: prev.totalAvailable[nextDenom] + tradedCount },
          currentRemaining: { ...prev.currentRemaining, [denom]: 0, [nextDenom]: newNextRemaining }
        };
        setMessage(`Traded ${remaining} × $${denom} for ${tradedCount} × $${nextDenom}. You now have ${newNextRemaining} × $${nextDenom} available.`);
        setShowNextButton(true);
      } else {
        setMessage(`How many $${nextDenom} bills will fit in each envelope?`);
        setShowNextButton(false);
      }

      setStep(s => s + 1);
      setCurrentInput('');
      return updated;
    });
  };

  const proceedToNext = () => {
    setShowNextButton(false);
    const nextDenom = step === 2 ? 100 : step === 3 ? 10 : 1;
    setMessage(`How many $${nextDenom} bills will fit in each envelope?`);
  };

  // ─── Story screen ──────────────────────────────────────────────────────────

  // ─── Demo scripts ─────────────────────────────────────────────────────────
  // Each step: { popup: string, action: fn that updates state }

  const buildDemoSteps = (lvl, exNum) => {
    // ── Level 1 demos ──
    if (lvl === 1) {
      if (exNum === 1) {
        // Example 1: $330 among 3 envelopes — no trading needed
        return [
          { popup: "Welcome to the example! We need to share $330 among 3 envelopes. Let's start by setting the bills.", action: () => {
            setBills({ 1000: 0, 100: 3, 10: 3, 1: 0 });
            setEnvelopes(Array(3).fill().map(() => ({ 1000: 0, 100: 0, 10: 0, 1: 0 })));
            setNumEnvelopes(3);
          }},
          { popup: "We have 3 × $100 bills and 3 × $10 bills. That's $330 total.", action: () => {} },
          { popup: "Let's put one $100 bill into each envelope.", action: () => {
            setBills({ 1000: 0, 100: 0, 10: 3, 1: 0 });
            setEnvelopes([{ 1000:0,100:1,10:0,1:0 },{ 1000:0,100:1,10:0,1:0 },{ 1000:0,100:1,10:0,1:0 }]);
          }},
          { popup: "Each envelope now has $100. We still have 3 × $10 bills left.", action: () => {} },
          { popup: "Now let's put one $10 bill into each envelope.", action: () => {
            setBills({ 1000: 0, 100: 0, 10: 0, 1: 0 });
            setEnvelopes([{ 1000:0,100:1,10:1,1:0 },{ 1000:0,100:1,10:1,1:0 },{ 1000:0,100:1,10:1,1:0 }]);
          }},
          { popup: "All bills distributed! Each envelope has $110. Click 'Check Distribution' to verify.", action: () => {
            setMessage('Perfect! All envelopes contain the same amount of money and all bills have been distributed. How much money did you place in each envelope?');
            setShowAnswerInput(true);
          }},
          { popup: "The answer is $110 per envelope. That's $100 + $10 = $110!", action: () => {
            setUserAnswer('110');
            setMessage("Correct! Each envelope contains $110. Great job!");
            setShowAnswerInput(false);
            setTaskComplete(true);
          }},
          { popup: "Great job! Now it's your turn — click 'New Task' to try one yourself!", action: () => {} },
        ];
      } else {
        // Example 2: $120 among 4 envelopes — trading needed
        return [
          { popup: "Example 2: Share $120 among 4 envelopes. We have 1 × $100 and 2 × $10.", action: () => {
            setBills({ 1000: 0, 100: 1, 10: 2, 1: 0 });
            setEnvelopes(Array(4).fill().map(() => ({ 1000: 0, 100: 0, 10: 0, 1: 0 })));
            setNumEnvelopes(4);
          }},
          { popup: "We can't split 1 × $100 bill among 4 envelopes directly. We need to exchange it!", action: () => {} },
          { popup: "Let's exchange the $100 bill for 10 × $10 bills using the Exchange box.", action: () => {
            setBills({ 1000: 0, 100: 0, 10: 12, 1: 0 });
          }},
          { popup: "Now we have 12 × $10 bills. 12 ÷ 4 = 3, so 3 bills per envelope.", action: () => {} },
          { popup: "Putting 3 × $10 bills into each envelope...", action: () => {
            setBills({ 1000: 0, 100: 0, 10: 0, 1: 0 });
            setEnvelopes([
              { 1000:0,100:0,10:3,1:0 },{ 1000:0,100:0,10:3,1:0 },
              { 1000:0,100:0,10:3,1:0 },{ 1000:0,100:0,10:3,1:0 }
            ]);
          }},
          { popup: "Each envelope has 3 × $10 = $30. All done!", action: () => {
            setMessage('Perfect! All envelopes contain the same amount of money and all bills have been distributed. How much money did you place in each envelope?');
            setShowAnswerInput(true);
          }},
          { popup: "The answer is $30 per envelope.", action: () => {
            setUserAnswer('30');
            setMessage("Correct! Each envelope contains $30. Great job!");
            setShowAnswerInput(false);
            setTaskComplete(true);
          }},
          { popup: "Now it's your turn! Click 'New Task' to try one yourself.", action: () => {} },
        ];
      }
    }

    // ── Level 2 demos ──
    if (lvl === 2) {
      if (exNum === 1) {
        // Example 1: $330 among 3 envelopes
        return [
          { popup: "Level 2 uses + and − buttons instead of dragging. Let's share $330 among 3 envelopes.", action: () => {
            setBills({ 1000: 0, 100: 3, 10: 3, 1: 0 });
            setEnvelopes(Array(3).fill().map(() => ({ 1000: 0, 100: 0, 10: 0, 1: 0 })));
            setNumEnvelopes(3);
          }},
          { popup: "We have 3 × $100 and 3 × $10. Click the + button next to $100 for each envelope.", action: () => {} },
          { popup: "Adding one $100 bill to each envelope using the + buttons...", action: () => {
            setBills({ 1000: 0, 100: 0, 10: 3, 1: 0 });
            setEnvelopes([{ 1000:0,100:1,10:0,1:0 },{ 1000:0,100:1,10:0,1:0 },{ 1000:0,100:1,10:0,1:0 }]);
          }},
          { popup: "Now adding one $10 bill to each envelope...", action: () => {
            setBills({ 1000: 0, 100: 0, 10: 0, 1: 0 });
            setEnvelopes([{ 1000:0,100:1,10:1,1:0 },{ 1000:0,100:1,10:1,1:0 },{ 1000:0,100:1,10:1,1:0 }]);
          }},
          { popup: "Each envelope shows $110 at the bottom. Click Check Distribution!", action: () => {
            setMessage('Perfect! All envelopes contain the same amount of money and all bills have been distributed. How much money did you place in each envelope?');
            setShowAnswerInput(true);
          }},
          { popup: "$110 per envelope. $100 + $10 = $110. Well done!", action: () => {
            setUserAnswer('110');
            setMessage("Correct! Each envelope contains $110. Great job!");
            setShowAnswerInput(false);
            setTaskComplete(true);
          }},
          { popup: "Now it's your turn! Click 'New Task' to try one yourself.", action: () => {} },
        ];
      } else {
        // Example 2: $250 among 5 envelopes — uses exchange buttons
        return [
          { popup: "Example 2: Share $250 among 5 envelopes. We have 2 × $100 and 5 × $10.", action: () => {
            setBills({ 1000: 0, 100: 2, 10: 5, 1: 0 });
            setEnvelopes(Array(5).fill().map(() => ({ 1000: 0, 100: 0, 10: 0, 1: 0 })));
            setNumEnvelopes(5);
          }},
          { popup: "We can't split 2 × $100 among 5 envelopes evenly. We need to exchange them for $10 bills.", action: () => {} },
          { popup: "Using the $100→$10 exchange button to convert both $100 bills...", action: () => {
            setBills({ 1000: 0, 100: 0, 10: 25, 1: 0 });
          }},
          { popup: "Now we have 25 × $10 bills. 25 ÷ 5 = 5 bills per envelope.", action: () => {} },
          { popup: "Adding 5 × $10 bills to each envelope...", action: () => {
            setBills({ 1000: 0, 100: 0, 10: 0, 1: 0 });
            setEnvelopes(Array(5).fill().map(() => ({ 1000:0,100:0,10:5,1:0 })));
          }},
          { popup: "Each envelope has 5 × $10 = $50. Click Check Distribution!", action: () => {
            setMessage('Perfect! All envelopes contain the same amount of money and all bills have been distributed. How much money did you place in each envelope?');
            setShowAnswerInput(true);
          }},
          { popup: "$50 per envelope. Great work!", action: () => {
            setUserAnswer('50');
            setMessage("Correct! Each envelope contains $50. Great job!");
            setShowAnswerInput(false);
            setTaskComplete(true);
          }},
          { popup: "Now it's your turn! Click 'New Task' to try one yourself.", action: () => {} },
        ];
      }
    }

    // ── Level 3 demos ──
    if (lvl === 3) {
      if (exNum === 1) {
        // Example 1: 3|369 — no trading needed
        const div = { 1000: 0, 100: 3, 10: 6, 1: 9 };
        const divis = 3;
        return [
          { popup: "Level 3 shows long division as a table. Let's divide $369 among 3 envelopes.", action: () => {
            setDividend(div);
            setDivisor(divis);
            setStep(0);
            setQuotient({ 1000: [], 100: [], 10: [], 1: [] });
            setLevel3Data(emptyLevel3Data());
          }},
          { popup: "We enter 369 in the Share box and 3 in the envelopes box, then click Start.", action: () => {
            const initialData = {
              distributionHistory: { 1000: [], 100: [], 10: [], 1: [] },
              traded: { 100: 0, 10: 0, 1: 0 },
              totalAvailable: { 1000: 0, 100: 3, 10: 6, 1: 9 },
              currentRemaining: { 1000: 0, 100: 3, 10: 6, 1: 9 }
            };
            setLevel3Data(initialData);
            setStep(1);
            setMessage('How many $100 bills will fit in each envelope?');
          }},
          { popup: "Start with $100 column. We have 3 × $100 bills. 3 ÷ 3 = 1 bill per envelope.", action: () => {} },
          { popup: "We enter 1 and click 'Add to Envelope'. 1 × 3 = 3 distributed, 0 remaining.", action: () => {
            setQuotient({ 1000: [], 100: [1], 10: [], 1: [] });
            setLevel3Data(prev => ({
              ...prev,
              distributionHistory: { ...prev.distributionHistory, 100: [{ distributed: 3, remaining: 0 }] },
              currentRemaining: { ...prev.currentRemaining, 100: 0 }
            }));
            setMessage("Added 1 × $100 bills to each envelope. 0 remaining.");
          }},
          { popup: "0 remaining in the $100 column, so no trading needed. Click 'Trade/Move to Next Column'.", action: () => {
            setStep(2);
            setMessage('How many $10 bills will fit in each envelope?');
          }},
          { popup: "Now the $10 column. We have 6 × $10 bills. 6 ÷ 3 = 2 bills per envelope.", action: () => {} },
          { popup: "Enter 2 and click 'Add to Envelope'. 2 × 3 = 6 distributed, 0 remaining.", action: () => {
            setQuotient({ 1000: [], 100: [1], 10: [2], 1: [] });
            setLevel3Data(prev => ({
              ...prev,
              totalAvailable: { ...prev.totalAvailable, 10: 6 },
              distributionHistory: { ...prev.distributionHistory, 10: [{ distributed: 6, remaining: 0 }] },
              currentRemaining: { ...prev.currentRemaining, 10: 0 }
            }));
            setMessage("Added 2 × $10 bills to each envelope. 0 remaining.");
          }},
          { popup: "Move to the $1 column. We have 9 × $1 bills. 9 ÷ 3 = 3 bills per envelope.", action: () => {
            setStep(3);
            setMessage('How many $1 bills will fit in each envelope?');
          }},
          { popup: "Enter 3 and click 'Add to Envelope'. 3 × 3 = 9 distributed, 0 remaining.", action: () => {
            setQuotient({ 1000: [], 100: [1], 10: [2], 1: [3] });
            setLevel3Data(prev => ({
              ...prev,
              totalAvailable: { ...prev.totalAvailable, 1: 9 },
              distributionHistory: { ...prev.distributionHistory, 1: [{ distributed: 9, remaining: 0 }] },
              currentRemaining: { ...prev.currentRemaining, 1: 0 }
            }));
            setMessage("Added 3 × $1 bills to each envelope. 0 remaining.");
          }},
          { popup: "Each envelope gets $123 — that's 1×$100 + 2×$10 + 3×$1 = $123!", action: () => {
            setStep(5);
            setTaskComplete(true);
            setMessage("Done! Each envelope gets $123.");
          }},
          { popup: "Now it's your turn! Click 'New Task' to try one yourself.", action: () => {} },
        ];
      } else {
        // Example 2: 3|456 — trading needed
        const div = { 1000: 0, 100: 4, 10: 5, 1: 6 };
        const divis = 3;
        return [
          { popup: "Example 2: Divide $456 among 3 envelopes. This time trading is needed!", action: () => {
            setDividend(div);
            setDivisor(divis);
            setStep(0);
            setQuotient({ 1000: [], 100: [], 10: [], 1: [] });
            setLevel3Data(emptyLevel3Data());
          }},
          { popup: "Click Start. We have 4 × $100 bills. 4 ÷ 3 = 1 per envelope with 1 left over.", action: () => {
            const initialData = {
              distributionHistory: { 1000: [], 100: [], 10: [], 1: [] },
              traded: { 100: 0, 10: 0, 1: 0 },
              totalAvailable: { 1000: 0, 100: 4, 10: 5, 1: 6 },
              currentRemaining: { 1000: 0, 100: 4, 10: 5, 1: 6 }
            };
            setLevel3Data(initialData);
            setStep(1);
            setMessage('How many $100 bills will fit in each envelope?');
          }},
          { popup: "Enter 1. Distributed = 3, Remaining = 1. The leftover $100 needs to be traded!", action: () => {
            setQuotient({ 1000: [], 100: [1], 10: [], 1: [] });
            setLevel3Data(prev => ({
              ...prev,
              distributionHistory: { ...prev.distributionHistory, 100: [{ distributed: 3, remaining: 1 }] },
              currentRemaining: { ...prev.currentRemaining, 100: 1 }
            }));
            setMessage("Added 1 × $100 bills to each envelope. 1 remaining.");
          }},
          { popup: "Click 'Trade/Move to Next Column'. The 1 leftover $100 is traded for 10 × $10 bills.", action: () => {
            setStep(2);
            setShowNextButton(true);
            setLevel3Data(prev => ({
              ...prev,
              traded: { ...prev.traded, 10: 10 },
              totalAvailable: { ...prev.totalAvailable, 10: 15 },
              currentRemaining: { ...prev.currentRemaining, 100: 0, 10: 15 }
            }));
            setMessage("Traded 1 × $100 for 10 × $10. You now have 15 × $10 available.");
          }},
          { popup: "Now the $10 column has 5 + 10 = 15 bills. 15 ÷ 3 = 5 per envelope.", action: () => {
            setShowNextButton(false);
            setMessage('How many $10 bills will fit in each envelope?');
          }},
          { popup: "Enter 5. Distributed = 15, Remaining = 0. No trading needed.", action: () => {
            setQuotient({ 1000: [], 100: [1], 10: [5], 1: [] });
            setLevel3Data(prev => ({
              ...prev,
              distributionHistory: { ...prev.distributionHistory, 10: [{ distributed: 15, remaining: 0 }] },
              currentRemaining: { ...prev.currentRemaining, 10: 0 }
            }));
            setMessage("Added 5 × $10 bills to each envelope. 0 remaining.");
          }},
          { popup: "Move to $1 column. We have 6 × $1 bills. 6 ÷ 3 = 2 per envelope.", action: () => {
            setStep(3);
            setLevel3Data(prev => ({ ...prev, totalAvailable: { ...prev.totalAvailable, 1: 6 } }));
            setMessage('How many $1 bills will fit in each envelope?');
          }},
          { popup: "Enter 2. Distributed = 6, Remaining = 0. Done!", action: () => {
            setQuotient({ 1000: [], 100: [1], 10: [5], 1: [2] });
            setLevel3Data(prev => ({
              ...prev,
              distributionHistory: { ...prev.distributionHistory, 1: [{ distributed: 6, remaining: 0 }] },
              currentRemaining: { ...prev.currentRemaining, 1: 0 }
            }));
            setStep(5);
            setTaskComplete(true);
            setMessage("Done! Each envelope gets $152.");
          }},
          { popup: "Each envelope gets $152 — that's 1×$100 + 5×$10 + 2×$1 = $152!", action: () => {} },
          { popup: "Now it's your turn! Click 'New Task' to try one yourself.", action: () => {} },
        ];
      }
    }
    return [];
  };

  const startDemo = (exNum) => {
    setShowDemoChooser(false);
    resetTask();
    const steps = buildDemoSteps(level, exNum);
    setDemoSteps(steps);
    setDemoStepIndex(0);
    setDemoExampleNum(exNum);
    setDemoPaused(true);
    setDemoActive(true);
    // Run first step's action immediately
    if (steps.length > 0) steps[0].action();
  };

  const demoNext = () => {
    const nextIndex = demoStepIndex + 1;
    if (nextIndex >= demoSteps.length) {
      // Demo finished — reset for student
      setDemoActive(false);
      resetTask();
      return;
    }
    setDemoStepIndex(nextIndex);
    demoSteps[nextIndex].action();
  };

  const demoEnd = () => {
    setDemoActive(false);
    resetTask();
  };

  if (showStory) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-purple-100 to-pink-100 p-6">
        <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold text-center text-purple-800 mb-6">Grandma Walker's Envelopes</h1>
          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-6 mb-6">
            <p className="text-gray-800 leading-relaxed mb-4">
              Grandma Walker lives in a small island nation where currency is called the dollar.
              The only bills are $1, $10, $100, and $1000.
            </p>
            <p className="text-gray-800 leading-relaxed">
              She gives envelopes of money to her grandchildren — always the same amount in each envelope.
              She goes to the bank to exchange larger bills for smaller ones.
            </p>
          </div>
          <div className="text-center space-x-4">
            {[1,2,3,4].map(l => (
              <button key={l} onClick={() => { setShowStory(false); setLevel(l); }}
                className={`${l===1?'bg-purple-600 hover:bg-purple-700':l===2?'bg-indigo-600 hover:bg-indigo-700':l===3?'bg-teal-600 hover:bg-teal-700':'bg-rose-600 hover:bg-rose-700'} text-white font-bold py-3 px-6 rounded-lg transition-colors`}>
                Level {l}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ─── Main UI ───────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-100 to-pink-100 p-4">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-center text-purple-800 mb-6">
          Grandma Walker's Envelopes — Level {level}
        </h1>

        {/* Top controls */}
        <div className="bg-white rounded-lg p-4 mb-6 shadow">
          <div className="flex flex-wrap items-center justify-center gap-4">
            {level !== 3 && level !== 4 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Envelopes (2–10):</label>
                <input type="number" min="2" max="10" value={numEnvelopes}
                  onChange={e => handleEnvelopeCountChange(e.target.value)}
                  className="w-20 px-2 py-1 border border-gray-300 rounded" />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Level:</label>
              <select value={level} onChange={e => { setLevel(parseInt(e.target.value)); resetTask(); }}
                className="px-3 py-1 border border-gray-300 rounded">
                <option value={1}>Level 1</option>
                <option value={2}>Level 2</option>
                <option value={3}>Level 3</option>
                <option value={4}>Level 4</option>
              </select>
            </div>
            <button onClick={() => setShowInstructions(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg">Instructions</button>
            <button onClick={resetTask}
              className="bg-orange-600 hover:bg-orange-700 text-white font-bold py-2 px-4 rounded-lg">New Task</button>
            {level <= 3 && (
              <button onClick={() => setShowDemoChooser(true)}
                className="bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-2 px-4 rounded-lg">
                👀 See Example
              </button>
            )}
          </div>
        </div>

        {/* ── Level 3 ── */}
        {/* ── Level 3 ── */}
        {level === 3 ? (
          <div className="bg-white rounded-lg p-6 shadow">
            {/* Title with inline inputs */}
            <div className="flex flex-wrap items-center justify-center gap-2 mb-6 text-2xl font-bold text-gray-800">
              <span>Share $</span>
              <input
                type="number" min="0"
                value={dividend[1000]*1000 + dividend[100]*100 + dividend[10]*10 + dividend[1]}
                onChange={e => {
                  const total = parseInt(e.target.value) || 0;
                  setDividend({
                    1000: Math.floor(total / 1000),
                    100: Math.floor((total % 1000) / 100),
                    10: Math.floor((total % 100) / 10),
                    1: total % 10
                  });
                }}
                disabled={step > 0}
                className="w-28 px-2 py-1 border-2 border-purple-400 rounded text-center text-2xl font-bold disabled:bg-gray-100 disabled:border-gray-300"
              />
              <span>among</span>
              <input
                type="number" min="1" value={divisor || ''}
                onChange={e => setDivisor(parseInt(e.target.value) || 0)}
                disabled={step > 0}
                className="w-20 px-2 py-1 border-2 border-purple-400 rounded text-center text-2xl font-bold disabled:bg-gray-100 disabled:border-gray-300"
              />
              <span>envelopes</span>
              {step === 0 && (
                <button onClick={startLevel3}
                  className="ml-4 bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-6 rounded-lg text-lg">
                  Start
                </button>
              )}
            </div>
            {message && step === 0 && (
              <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 text-center text-red-800">{message}</div>
            )}
            {step > 0 && (
              <div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-lg">
                    <thead>
                      <tr className="bg-green-200">
                        <th className="border-2 border-gray-400 px-4 py-3 text-left w-44 text-xl">Bills per envelope</th>
                        {[1000,100,10,1].map(d => (
                          <th key={d} className="border-2 border-gray-400 px-4 py-3 text-center">
                            <span className="text-2xl font-bold text-green-800">
                              {quotient[d].length > 0 ? quotient[d].join('+') : '—'}
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="bg-blue-200">
                        <td className="border-2 border-gray-400 px-4 py-3 font-bold text-xl"></td>
                        {[1000,100,10,1].map(d => (
                          <td key={d} className={`border-2 border-gray-400 px-4 py-3 text-center text-xl font-bold ${getCurrentDenom()===d && step<=4 ? 'bg-blue-400 text-white' : ''}`}>${d}</td>
                        ))}
                      </tr>
                      {(() => {
                        const rows = [];
                        const denoms = [1000, 100, 10, 1];
                        const maxHistory = Math.max(...denoms.map(d => level3Data.distributionHistory[d].length));
                        if (level3Data.traded[100] > 0 || level3Data.traded[10] > 0 || level3Data.traded[1] > 0) {
                          rows.push(
                            <tr key="traded" className="bg-yellow-100">
                              <td className="border-2 border-gray-400 px-4 py-3 font-bold text-right text-lg">Traded in</td>
                              <td className="border-2 border-gray-400 px-4 py-3"></td>
                              {[100,10,1].map(d => (
                                <td key={d} className="border-2 border-gray-400 px-4 py-3 text-center text-xl font-semibold">
                                  {level3Data.traded[d] > 0 ? `+${level3Data.traded[d]}` : ''}
                                </td>
                              ))}
                            </tr>
                          );
                        }
                        rows.push(
                          <tr key="total-available" className="bg-orange-100">
                            <td className="border-2 border-gray-400 px-4 py-3 font-bold text-right text-lg">Total Available</td>
                            {denoms.map(d => (
                              <td key={d} className="border-2 border-gray-400 px-4 py-3 text-center text-xl font-semibold">
                                {level3Data.totalAvailable[d] > 0 || step >= denoms.indexOf(d) + 1 ? level3Data.totalAvailable[d] : ''}
                              </td>
                            ))}
                          </tr>
                        );
                        for (let i = 0; i < maxHistory; i++) {
                          rows.push(
                            <tr key={`dist-${i}`} className="bg-purple-50">
                              <td className="border-2 border-gray-400 px-4 py-3 font-bold text-right text-lg">Distributed</td>
                              {denoms.map(d => {
                                const entry = level3Data.distributionHistory[d][i];
                                return <td key={d} className="border-2 border-gray-400 px-4 py-3 text-center text-xl font-semibold">{entry ? entry.distributed : ''}</td>;
                              })}
                            </tr>
                          );
                          rows.push(
                            <tr key={`rem-${i}`} className="bg-pink-50">
                              <td className="border-2 border-gray-400 px-4 py-3 font-bold text-right text-lg">Remaining</td>
                              {denoms.map(d => {
                                const entry = level3Data.distributionHistory[d][i];
                                return <td key={d} className="border-2 border-gray-400 px-4 py-3 text-center text-xl font-semibold">{entry ? entry.remaining : ''}</td>;
                              })}
                            </tr>
                          );
                        }
                        return rows;
                      })()}
                    </tbody>
                  </table>
                </div>
                {message && (
                  <div className="mt-6 bg-amber-100 border-2 border-amber-400 rounded-lg p-5">
                    <p className="text-amber-900 font-bold text-center text-2xl">{message}</p>
                  </div>
                )}
                {step >= 1 && step <= 4 && !showNextButton && (
                  <div className="text-center mt-6">
                    <div className="flex items-center justify-center gap-4">
                      <input
                        type="number" min="0" value={currentInput}
                        onChange={e => setCurrentInput(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && addToQuotient()}
                        placeholder="Enter amount"
                        className="w-32 px-3 py-2 border border-blue-400 rounded text-lg text-center"
                        autoFocus
                      />
                      <button onClick={addToQuotient}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg">
                        Add to Envelope
                      </button>
                      <button onClick={moveToNextColumn}
                        className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-6 rounded-lg">
                        Trade/Move to Next Column
                      </button>
                    </div>
                  </div>
                )}
                {showNextButton && (
                  <div className="text-center mt-6">
                    <button onClick={proceedToNext}
                      className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-8 rounded-lg">
                      Proceed
                    </button>
                  </div>
                )}
                {step === 5 && (
                  <div className="text-center mt-6">
                    <button onClick={resetTask}
                      className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-8 rounded-lg">
                      Try Another Problem
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : level === 4 ? (
          /* ── Level 4 ── */
          <div className="bg-white rounded-lg p-6 shadow">
            {/* Title with inline inputs — same as level 3 */}
            <div className="flex flex-wrap items-center justify-center gap-2 mb-6 text-2xl font-bold text-gray-800">
              <span>Share $</span>
              <input
                type="number" min="0"
                value={dividend[1000]*1000 + dividend[100]*100 + dividend[10]*10 + dividend[1]}
                onChange={e => {
                  const total = parseInt(e.target.value) || 0;
                  setDividend({
                    1000: Math.floor(total / 1000),
                    100: Math.floor((total % 1000) / 100),
                    10: Math.floor((total % 100) / 10),
                    1: total % 10
                  });
                }}
                disabled={l4Started}
                className="w-28 px-2 py-1 border-2 border-purple-400 rounded text-center text-2xl font-bold disabled:bg-gray-100 disabled:border-gray-300"
              />
              <span>among</span>
              <input
                type="number" min="1" value={divisor || ''}
                onChange={e => setDivisor(parseInt(e.target.value) || 0)}
                disabled={l4Started}
                className="w-20 px-2 py-1 border-2 border-purple-400 rounded text-center text-2xl font-bold disabled:bg-gray-100 disabled:border-gray-300"
              />
              <span>envelopes</span>
              {!l4Started && (
                <button onClick={() => {
                  if (divisor <= 0) { setMessage('Please enter a valid number of envelopes.'); return; }
                  const total = dividend[1000]*1000 + dividend[100]*100 + dividend[10]*10 + dividend[1];
                  if (total <= 0) { setMessage('Please enter an amount to share.'); return; }
                  setL4Started(true);
                  setMessage('');
                }}
                  className="ml-4 bg-rose-600 hover:bg-rose-700 text-white font-bold py-2 px-6 rounded-lg text-lg">
                  Start
                </button>
              )}
            </div>

            {message && !l4Started && (
              <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 text-center text-red-800 text-lg">{message}</div>
            )}

            {l4Started && (() => {
              const denoms = [1000, 100, 10, 1];
              const answers = computeL4Answers(dividend, divisor);

              // Helper: cell input for a given row+denom
              const cell = (rowKey, d, enabled = true) => {
                const val = rowKey === 'traded'
                  ? (d === 1000 ? null : l4Inputs.traded[d])
                  : l4Inputs[rowKey][d];

                if (val === null) return <td key={d} className="border-2 border-gray-400 px-4 py-3 bg-gray-100"></td>;

                const checked = l4Correct[rowKey] !== null;
                const correct = l4Correct[rowKey] === true;
                const bg = !checked ? 'bg-white' : correct ? 'bg-green-100' : 'bg-red-100';

                return (
                  <td key={d} className={`border-2 border-gray-400 px-2 py-2 text-center ${bg}`}>
                    {enabled && !checked ? (
                      <input
                        type="number" min="0"
                        value={val}
                        onChange={e => {
                          const newVal = e.target.value;
                          if (rowKey === 'traded') {
                            setL4Inputs(prev => ({ ...prev, traded: { ...prev.traded, [d]: newVal } }));
                          } else {
                            setL4Inputs(prev => ({ ...prev, [rowKey]: { ...prev[rowKey], [d]: newVal } }));
                          }
                        }}
                        className="w-full text-center text-xl font-bold border border-gray-300 rounded px-1 py-1"
                      />
                    ) : (
                      <span className={`text-xl font-bold ${checked && !correct ? 'text-red-700' : 'text-gray-800'}`}>{val}</span>
                    )}
                  </td>
                );
              };

              // Check a row against correct answers
              const checkRow = (rowKey) => {
                const ans = answers[rowKey];
                let allCorrect = true;
                if (rowKey === 'traded') {
                  [100, 10, 1].forEach(d => {
                    if (parseInt(l4Inputs.traded[d] || '0') !== ans[d]) allCorrect = false;
                  });
                } else {
                  denoms.forEach(d => {
                    if (parseInt(l4Inputs[rowKey][d] || '0') !== ans[d]) allCorrect = false;
                  });
                }
                setL4Correct(prev => ({ ...prev, [rowKey]: allCorrect }));
                const updated = { ...l4Correct, [rowKey]: allCorrect };
                if (Object.values(updated).every(v => v === true)) setL4Complete(true);
              };

              // Check all cells in a column
              const checkColumn = (d) => {
                const ans = answers;
                const rows = ['bpe', 'totalAvailable', 'distributed', 'remaining'];
                const tradedRows = d !== 1000 ? ['traded'] : [];
                const allRows = [...rows, ...tradedRows];
                let allCorrect = true;
                allRows.forEach(rowKey => {
                  const userVal = parseInt(
                    rowKey === 'traded' ? (l4Inputs.traded[d] || '0') : (l4Inputs[rowKey][d] || '0')
                  );
                  const correct = rowKey === 'traded' ? ans.traded[d] : ans[rowKey][d];
                  if (userVal !== correct) allCorrect = false;
                });
                setL4ColCorrect(prev => ({ ...prev, [d]: allCorrect }));
              };

              // Row builder
              const buildRow = (rowKey, label, bgClass, showCheck, denomsToShow = denoms) => (
                <tr key={rowKey} className={bgClass}>
                  <td className="border-2 border-gray-400 px-4 py-3 font-bold text-right text-lg whitespace-nowrap">{label}</td>
                  {denoms.map(d => denomsToShow.includes(d) ? cell(rowKey, d) : (
                    <td key={d} className="border-2 border-gray-400 px-4 py-3 bg-gray-100"></td>
                  ))}
                  <td className="border-2 border-gray-400 px-3 py-2 text-center">
                    {showCheck && l4Correct[rowKey] === null && (
                      <button onClick={() => checkRow(rowKey)}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1 rounded text-sm">
                        Check
                      </button>
                    )}
                    {l4Correct[rowKey] === true && <span className="text-green-600 text-2xl font-bold">✓</span>}
                    {l4Correct[rowKey] === false && (
                      <button onClick={() => {
                        // Reset just this row so they can try again
                        setL4Correct(prev => ({ ...prev, [rowKey]: null }));
                        if (rowKey === 'traded') {
                          setL4Inputs(prev => ({ ...prev, traded: { 100: '', 10: '', 1: '' } }));
                        } else {
                          setL4Inputs(prev => ({ ...prev, [rowKey]: { 1000: '', 100: '', 10: '', 1: '' } }));
                        }
                      }}
                        className="bg-red-500 hover:bg-red-600 text-white font-bold px-3 py-1 rounded text-sm">
                        Try Again
                      </button>
                    )}
                  </td>
                </tr>
              );

              return (
                <div>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-lg">
                      <thead>
                        <tr className="bg-green-200">
                          <th className="border-2 border-gray-400 px-4 py-3 text-left w-44 text-xl">Bills per envelope</th>
                          {denoms.map(d => (
                            <th key={d} className="border-2 border-gray-400 px-2 py-3 text-center">
                              <input
                                type="number" min="0"
                                value={l4Inputs.bpe[d]}
                                onChange={e => setL4Inputs(prev => ({ ...prev, bpe: { ...prev.bpe, [d]: e.target.value } }))}
                                disabled={l4Correct.bpe !== null}
                                className="w-full text-center text-xl font-bold border border-gray-300 rounded px-1 py-1 disabled:bg-green-100"
                              />
                            </th>
                          ))}
                          <th className="border-2 border-gray-400 px-3 py-3 text-center w-24">
                            {l4Correct.bpe === null && (
                              <button onClick={() => checkRow('bpe')}
                                className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1 rounded text-sm">
                                Check
                              </button>
                            )}
                            {l4Correct.bpe === true && <span className="text-green-600 text-2xl font-bold">✓</span>}
                            {l4Correct.bpe === false && (
                              <button onClick={() => {
                                setL4Correct(prev => ({ ...prev, bpe: null }));
                                setL4Inputs(prev => ({ ...prev, bpe: { 1000: '', 100: '', 10: '', 1: '' } }));
                              }}
                                className="bg-red-500 hover:bg-red-600 text-white font-bold px-3 py-1 rounded text-sm">
                                Try Again
                              </button>
                            )}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="bg-blue-200">
                          <td className="border-2 border-gray-400 px-4 py-3 font-bold text-xl"></td>
                          {denoms.map(d => (
                            <td key={d} className="border-2 border-gray-400 px-4 py-3 text-center text-xl font-bold">${d}</td>
                          ))}
                          <td className="border-2 border-gray-400 px-3 py-3"></td>
                        </tr>
                        <tr className="bg-blue-50">
                          <td className="border-2 border-gray-400 px-4 py-3 font-bold text-right text-lg"></td>
                          {denoms.map(d => (
                            <td key={d} className="border-2 border-gray-400 px-4 py-3 text-center text-xl font-bold text-blue-800">{dividend[d]}</td>
                          ))}
                          <td className="border-2 border-gray-400 px-3 py-3"></td>
                        </tr>
                        {buildRow('traded',         'Traded in',       'bg-yellow-100', true, [100, 10, 1])}
                        {buildRow('totalAvailable', 'Total Available',  'bg-orange-100', true)}
                        {buildRow('distributed',    'Distributed',      'bg-purple-50',  true)}
                        {buildRow('remaining',      'Remaining',        'bg-pink-50',    true)}
                        {/* Column check footer row */}
                        <tr className="bg-gray-100">
                          <td className="border-2 border-gray-400 px-4 py-3 font-bold text-right text-lg">Check column →</td>
                          {denoms.map(d => (
                            <td key={d} className="border-2 border-gray-400 px-3 py-3 text-center">
                              {l4ColCorrect[d] === null && (
                                <button onClick={() => checkColumn(d)}
                                  className="bg-teal-600 hover:bg-teal-700 text-white font-bold px-3 py-2 rounded text-sm w-full">
                                  Check
                                </button>
                              )}
                              {l4ColCorrect[d] === true && <span className="text-green-600 text-2xl font-bold">✓</span>}
                              {l4ColCorrect[d] === false && (
                                <button onClick={() => setL4ColCorrect(prev => ({ ...prev, [d]: null }))}
                                  className="bg-red-500 hover:bg-red-600 text-white font-bold px-3 py-2 rounded text-sm w-full">
                                  Try Again
                                </button>
                              )}
                            </td>
                          ))}
                          <td className="border-2 border-gray-400 px-3 py-3"></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {l4Complete && (
                    <div className="mt-6 bg-green-100 border-2 border-green-400 rounded-lg p-5 text-center">
                      <p className="text-green-800 font-bold text-2xl">🎉 Excellent! You completed the division correctly!</p>
                      <button onClick={resetTask}
                        className="mt-4 bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-6 rounded-lg text-lg">
                        Try Another Problem
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        ) : (
          /* ── Levels 1 & 2 ── */
          <div className="flex h-[600px] gap-6">
            {/* Envelopes */}
            <div className="w-2/3 bg-white rounded-lg p-4 shadow overflow-y-auto">
              <h2 className="text-xl font-bold text-gray-800 mb-4 text-center">Envelopes</h2>
              <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {envelopes.map((envelope, index) => (
                  <div key={index}
                    className="bg-yellow-100 border-2 border-dashed border-yellow-400 rounded-lg p-3 min-h-20"
                    onDragOver={level === 1 ? handleDragOver : undefined}
                    onDrop={level === 1 ? e => handleDropOnEnvelope(e, index) : undefined}>
                    <div className="text-center font-bold text-gray-700 mb-2 text-base">Envelope {index+1}</div>
                    {level === 1 ? (
                      <div className="text-lg font-semibold space-y-1">
                        {[1000,100,10,1].map(d => envelope[d] > 0 && (
                          <div key={d} draggable
                            onDragStart={e => handleDragStartFromEnvelope(e, d, index)}
                            onDragEnd={handleDragEnd}
                            className="cursor-grab hover:bg-green-100 p-1 rounded">
                            {envelope[d]} × ${d}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {[1000,100,10,1].map(d => (
                          <div key={d} className="flex items-center justify-between">
                            <span className="text-base font-bold">${d}: {envelope[d]}</span>
                            <div className="flex gap-1">
                              <button onClick={() => addBillToEnvelope(index, d)} disabled={getBills(d) === 0}
                                className="bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white text-base px-3 py-1 rounded font-bold">+</button>
                              <button onClick={() => removeBillFromEnvelope(index, d)} disabled={(envelope[d] || 0) === 0}
                                className="bg-red-500 hover:bg-red-600 disabled:bg-gray-300 text-white text-base px-3 py-1 rounded font-bold">-</button>
                            </div>
                          </div>
                        ))}
                        <div className="text-center font-bold text-purple-700 text-xl mt-2 pt-2 border-t">
                          ${calculateEnvelopeTotal(envelope)}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Bills */}
            <div className="w-1/3 bg-white rounded-lg p-4 shadow overflow-y-auto">
              <h2 className="text-2xl font-bold text-gray-800 mb-4 text-center">Bills</h2>
              <div className="space-y-4 min-h-80 p-2 border-2 border-dashed border-gray-300 rounded-lg"
                onDragOver={level===1 ? handleDragOver : undefined}
                onDrop={level===1 ? handleDropOnBills : undefined}>
                {[1000,100,10,1].map((denomination, index) => (
                  <div key={denomination} className="space-y-2">
                    <div className="flex items-center gap-2">
                      {level === 1 ? (
                        <>
                          {index > 0 ? (
                            <div className="bg-blue-600 border-2 border-blue-800 rounded p-2 text-center text-sm font-bold text-white w-20 hover:bg-blue-700 cursor-pointer"
                              onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect='move'; }}
                              onDrop={e => handleDropOnExchange(e, denomination)}>
                              Exchange<br/><span className="text-blue-200">→${denomination}</span>
                            </div>
                          ) : <div className="w-20" />}
                          <input type="number" min="0" value={getBills(denomination)}
                            onChange={e => handleBillInputChange(denomination, e.target.value)}
                            className="w-20 px-2 py-1 border border-gray-300 rounded text-right text-xl font-bold" placeholder="0" />
                          <div className="flex items-center bg-gray-50 rounded border flex-1 px-2 py-1">
                            {getBills(denomination) > 0 && (
                              <div className="text-xl font-bold text-gray-800 mr-3">
                                ×
                              </div>
                            )}
                            <div className="relative flex-shrink-0">
                              <div className="bg-gray-300 text-gray-500 text-sm font-bold rounded border-2 border-gray-400 flex items-center justify-center w-16 h-10 select-none">
                                ${denomination}
                              </div>
                              {getBills(denomination) > 0 && (
                                <div draggable onDragStart={e => handleDragStart(e, denomination)} onDragEnd={handleDragEnd}
                                  className="absolute top-0 left-0 bg-green-500 text-white text-sm font-bold rounded cursor-grab border-2 border-green-600 flex items-center justify-center w-16 h-10 hover:bg-green-600 select-none"
                                  style={{ zIndex: 10 }}>${denomination}</div>
                              )}
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          <input type="number" min="0" value={getBills(denomination)}
                            onChange={e => handleBillInputChange(denomination, e.target.value)}
                            className="w-20 px-2 py-1 border border-gray-300 rounded text-center text-xl font-bold" placeholder="0" />
                          <div className="flex-1 bg-gray-50 rounded border p-2 text-center">
                            <div className="text-lg font-bold text-gray-700">{getBills(denomination)} × ${denomination}</div>
                          </div>
                        </>
                      )}
                    </div>
                    {level === 2 && index > 0 && (
                      <div className="flex gap-2 ml-20 flex-wrap">
                        {index >= 1 && getBills(1000) > 0 && <button onClick={() => handleExchangeClick(1000, denomination)} className="bg-blue-500 hover:bg-blue-600 text-white text-sm px-3 py-1 rounded font-semibold">$1000→${denomination}</button>}
                        {index >= 2 && getBills(100) > 0 && <button onClick={() => handleExchangeClick(100, denomination)} className="bg-blue-500 hover:bg-blue-600 text-white text-sm px-3 py-1 rounded font-semibold">$100→${denomination}</button>}
                        {index === 3 && getBills(10) > 0 && <button onClick={() => handleExchangeClick(10, denomination)} className="bg-blue-500 hover:bg-blue-600 text-white text-sm px-3 py-1 rounded font-semibold">$10→${denomination}</button>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )

        }

        {/* Check / answer area for levels 1 & 2 */}
        {(level === 1 || level === 2) && (
          <div className="mt-6">
            <div className="flex items-center justify-center gap-4 mb-4">
              <button onClick={checkDistribution}
                className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg text-lg">
                Check Distribution
              </button>
              {message && !showAnswerInput && !taskComplete && (
                <div className="bg-amber-100 border-2 border-amber-400 rounded-lg p-3">
                  <p className="text-amber-900 font-bold text-xl">{message}</p>
                </div>
              )}
              {taskComplete && (
                <div className="bg-green-100 border-2 border-green-400 rounded-lg p-4">
                  <p className="text-green-900 font-bold text-center text-xl">{message}</p>
                  <div className="mt-3 text-center">
                    <button onClick={resetTask}
                      className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-6 rounded-lg text-lg">Try Another</button>
                  </div>
                </div>
              )}
            </div>
            {message && showAnswerInput && (
              <div className="bg-amber-100 border-2 border-amber-400 rounded-lg p-4 mb-4 max-w-2xl mx-auto">
                <p className="text-amber-900 font-bold text-xl">{message}</p>
              </div>
            )}
            {showAnswerInput && (
              <div className="space-y-2 text-center">
                <input type="number" value={userAnswer} onChange={e => setUserAnswer(e.target.value)}
                  placeholder="Enter dollar amount" className="px-4 py-2 border-2 border-gray-300 rounded-lg text-xl font-bold w-48" />
                <br />
                <button onClick={checkAnswer}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-6 rounded-lg text-lg">Submit Answer</button>
              </div>
            )}
          </div>
        )}

        {/* Instructions modal */}
        {showInstructions && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md mx-4 shadow-xl">
              <h3 className="font-bold text-gray-800 mb-4 text-lg">Level {level} Instructions</h3>
              {level === 1 ? (
                <ul className="text-sm text-gray-600 space-y-2">
                  <li>• Drag bills one at a time into envelopes</li>
                  <li>• Drag to exchange boxes to convert to smaller bills</li>
                  <li>• Make all envelopes equal</li>
                </ul>
              ) : level === 2 ? (
                <ul className="text-sm text-gray-600 space-y-2">
                  <li>• Click + / − to move bills to/from envelopes</li>
                  <li>• Use exchange buttons to convert bills</li>
                  <li>• Make all envelope totals equal</li>
                </ul>
              ) : level === 3 ? (
                <ul className="text-sm text-gray-600 space-y-2">
                  <li>• Enter your starting bills and number of envelopes</li>
                  <li>• For each denomination, enter how many fit per envelope</li>
                  <li>• Leftover bills are traded to the next smaller denomination</li>
                  <li>• Work through all columns to finish</li>
                </ul>
              ) : (
                <ul className="text-sm text-gray-600 space-y-2">
                  <li>• Enter the total amount and number of envelopes, then click Start</li>
                  <li>• Fill in every cell of the table yourself</li>
                  <li>• Click Check on each row when you're ready</li>
                  <li>• A ✓ means the row is correct — a red button lets you try again</li>
                  <li>• Complete all rows to finish</li>
                </ul>
              )}
              <div className="mt-6 text-center">
                <button onClick={() => setShowInstructions(false)}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg">Got It!</button>
              </div>
            </div>
          </div>
        )}
        )}

        {/* Demo chooser modal */}
        {showDemoChooser && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-8 max-w-sm mx-4 shadow-xl text-center">
              <h3 className="font-bold text-gray-800 mb-2 text-2xl">👀 See an Example</h3>
              <p className="text-gray-600 mb-6 text-lg">Choose which example to watch:</p>
              <div className="space-y-3">
                <button onClick={() => startDemo(1)}
                  className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-3 px-6 rounded-lg text-lg">
                  Example 1
                </button>
                <button onClick={() => startDemo(2)}
                  className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-3 px-6 rounded-lg text-lg">
                  Example 2
                </button>
                <button onClick={() => setShowDemoChooser(false)}
                  className="w-full bg-gray-400 hover:bg-gray-500 text-white font-bold py-2 px-6 rounded-lg">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Demo popup overlay */}
        {demoActive && demoSteps.length > 0 && (
          <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-2xl px-4">
            <div className="bg-gray-900 text-white rounded-2xl shadow-2xl p-6 border-4 border-yellow-400">
              {/* Step counter */}
              <div className="text-yellow-400 text-sm font-bold mb-2 text-center">
                Step {demoStepIndex + 1} of {demoSteps.length}
              </div>
              {/* Speech bubble text */}
              <p className="text-xl font-semibold text-center mb-5 leading-relaxed">
                💬 {demoSteps[demoStepIndex].popup}
              </p>
              {/* Controls */}
              <div className="flex items-center justify-center gap-4">
                <button onClick={demoEnd}
                  className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-lg text-sm">
                  ✕ End Demo
                </button>
                <div className="text-gray-400 text-sm">
                  {demoStepIndex + 1} / {demoSteps.length}
                </div>
                {demoStepIndex < demoSteps.length - 1 ? (
                  <button onClick={demoNext}
                    className="bg-yellow-500 hover:bg-yellow-600 text-gray-900 font-bold py-2 px-6 rounded-lg text-lg">
                    Next →
                  </button>
                ) : (
                  <button onClick={demoEnd}
                    className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-6 rounded-lg text-lg">
                    Now You Try! 🎉
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default GrandmaWalkerEnvelopes;
