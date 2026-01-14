✅ Example candle that triggers an entry
1) Candle + EMAs (15m, closed)
Close price = 97,000
EMA20 = 97,200
EMA50 = 96,500
EMA200 = 94,000
2) Pullback validation @src/services/pullback-validator.service.ts#53-66
EMA band = [96,500 … 97,200]
Price 97,000 is inside band ✅
Price > EMA50 (96,500) ✅
Price > EMA200 (94,000) ✅
→ isValid = true

3) Break of Structure @src/services/break-of-structure.service.ts#52-66
Assume last swing high = 95,500

Current close 97,000 > 95,500 ✅
Candle is closed ✅
→ BOS break = true
4) Entry signal calc @src/services/entry-signal.service.ts#34-61
Entry = 97,000
EMA200 = 94,000 → stop = 94,000 − 0.5% = 93,530
Risk = 97,000 − 93,530 = 3,470
Reward = entry − swingHigh = 97,000 − 95,500 = 1,500
RR = 1,500 / 3,470 = 0.43 ❌ (this would FAIL minRR 2)
So that would not emit.
To pass RR ≥ 2, swingHigh must be much lower or stop closer.

✅ Passing example (RR >= 2)
Let’s adjust:

Close price = 97,000
Swing high = 92,000
EMA200 = 95,500 → stop = 95,500 − 0.5% = 95,022.5
Now:

Risk = 97,000 − 95,022.5 = 1,977.5
Reward = 97,000 − 92,000 = 5,000
RR = 5,000 / 1,977.5 = 2.53 ✅
5) Risk validation @src/services/risk-calculator.service.ts#21-80
Risk amount = 1% of 10,000 = $100
Position size = 100 / 1,977.5 = 0.0506
Stop width percent = (1,977.5 / 97,000) * 100 = 2.04% ✅ < 5%
→ Risk valid → signal emitted + Discord alert