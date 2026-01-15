✅ Example timeline that emits an entry signal
Assumptions

You already have ≥ 200 closed candles (required by EMA + entry calc).
@/Users/macbook/Documents/pers/trdn-bt/src/services/entry-signal.service.ts#26-40
Default risk config is unchanged (min RR = 2, max stop width = 5%).
@/Users/macbook/Documents/pers/trdn-bt/src/services/risk-config.service.ts#14-20
1) Swing high is detected (sets lastSwingHigh)
At some moment:

Candle A high = 90,000
Candle B high = 92,000
Candle C high = 91,000
This makes Candle B a swing high.
@/Users/macbook/Documents/pers/trdn-bt/src/services/break-of-structure.service.ts#32-46

Result: lastSwingHigh = 92,000

2) BOS break happens (latch activates)
Next candle closes above 92,000:

Candle D close = 93,000 (closed)
BOS break becomes true → latch is set.
@/Users/macbook/Documents/pers/trdn-bt/src/services/trend-detector.service.ts#234-246

3) After ≥1 candle, pullback becomes valid
Now the next candle (Candle E) closes inside EMA20–EMA50:

Candle E close = 97,000
EMA20 = 97,200
EMA50 = 96,800
EMA200 = 95,000
Pullback checks:

price inside EMA20–50 band ✅
price > EMA50 ✅
price > EMA200 ✅
So pullbackValidation.isValid = true.
@/Users/macbook/Documents/pers/trdn-bt/src/services/pullback-validator.service.ts#52-67

Latch is still active and ready → entry evaluation runs.
@/Users/macbook/Documents/pers/trdn-bt/src/services/trend-detector.service.ts#262-280

4) Entry signal calc succeeds
From your code:

entry = 97,000
ema200 = 95,000 → stop = 94,525 (0.5% below EMA200)
risk = 2,475
reward = entry − swingHigh = 97,000 − 92,000 = 5,000
RR = 5,000 / 2,475 = 2.02 ✅
Entry signal is produced.
@/Users/macbook/Documents/pers/trdn-bt/src/services/entry-signal.service.ts#34-62

5) Risk validation passes
RR ≥ 2 ✅
stop width ≈ 2.55% < 5% ✅
daily loss limit not exceeded ✅
Signal is emitted.
@/Users/macbook/Documents/pers/trdn-bt/src/services/trend-detector.service.ts#281-318
@/Users/macbook/Documents/pers/trdn-bt/src/services/risk-calculator.service.ts#21-80

✅ Summary
This emits because:

BOS happened (latch active)
Pullback valid on a later candle
RR ≥ 2 and stop width within limits