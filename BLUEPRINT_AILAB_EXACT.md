# ⚡ NEURON CLOUD — AI LAB EXACT CLOUD MINING BLUEPRINT
> **System Architecture & Product Specification**  
> **Reference Model**: Exact mechanics & business logic of **@AiLab_robot** (Telegram Mini App)  
> **Core Model**: AI Agent Cloud Hashrate Mining, Real-time Yield, Multi-Tier Referrals, Tasks, Swap & Wallet Cashout  
> **Removed**: All irrelevant mechanics (NO tap-to-earn clicker orb, NO energy/stamina bars, NO oil pumps)

---

## 1. EXECUTIVE SUMMARY & MODEL REALIGNMENT

### What @AiLab_robot Actually Is:
`@AiLab_robot` is **not** a Hamster Kombat or Oil Pump clicker. It is a **Gamified Cloud Mining & AI Agent Compute Platform**.
Users do not mindlessly tap an orb. Instead:
1. Users operate **AI Worker Agents / Compute Nodes** that possess a specific **Hashrate (Power)**.
2. The user taps **"START AGENT"** to initiate mining cycles.
3. Tokens accumulate passively in real-time based on active **Hashrate (MH/s, GH/s, TH/s)**.
4. Users **Claim** farmed tokens into their main spendable balance.
5. Users can **Upgrade Hashrate** (buying higher-tier AI compute nodes with tokens or crypto).
6. Users can **Sell Tokens** into USDT balance.
7. Users can **Deposit** (to purchase hashrate packages) and **Withdraw** (cashout USDT/TON to their crypto wallet).
8. Growth is powered by an aggressive **Refer & Earn (Commission on Hashrate & Purchases)** and **Tasks Engine**.

---

## 2. THE 5 CORE ARCHITECTURAL MODULES

```
┌────────────────────────────────────────────────────────────────────────┐
│                        NEURON CLOUD ARCHITECTURE                       │
└────────────────────────────────────────────────────────────────────────┘
                                    │
    ┌───────────────────────────────┼──────────────────────────────┐
    ▼                               ▼                              ▼
[ 1. CLOUD MINING ENGINE ]    [ 2. HASHRATE STORE ]      [ 3. WALLET & CASHOUT ]
• Active AI Agents            • Node Tiers (N1 to N6)    • Token -> USDT Swap
• Real-time Hashrate (GH/s)   • Hashrate Boosters        • Crypto Deposit
• Start Agent (Mining Cycle)  • Token & Crypto Payments  • Real Crypto Withdrawal
• 1-Click Harvest / Claim     • Daily Yield Multipliers  • Transaction Ledger
    │                               │                              │
    └───────────────────────────────┼──────────────────────────────┘
                                    │
            ┌───────────────────────┴───────────────────────┐
            ▼                                               ▼
    [ 4. REFERRAL SYSTEM ]                       [ 5. TASK & REWARD HUB ]
    • Multi-Tier Commission (L1 & L2)            • Daily Login Streak
    • Dynamic Referral Link                      • TG Channel & Partner Bounties
    • Hashrate Share from Friends                • One-time Hashrate Bonuses
    • Claimable Commission Pool                  • Automated Verification
```

---

## 3. DETAILED SPECIFICATION OF EACH TAB / SCREEN

### TAB 1: MINING DASHBOARD (Home / Terminal)
The heart of the app. Displays the running AI Compute Node and real-time counter.

* **Top Header**:
  * User Telegram Avatar, Username, and League/Tier badge.
  * Live **USDT Balance** & **$NEURON Balance** summary.
* **Hashrate / Power Status Card**:
  * **Current Hashrate**: e.g., `128.5 GH/s` (Dynamic glowing HUD).
  * **Network Status**: `ONLINE / MINING` (pulsing green indicator) or `IDLE / EXPIRED` (amber).
  * **Hourly Yield**: `+1,250 $NEURON / hr` (~`$0.42 USDT/hr`).
  * **Daily Estimated Yield**: `+30,000 $NEURON / 24hr`.
* **Central Visual Node / AI Agent**:
  * Futuristic 3D Cybernetic AI Agent core with data stream particle ring.
  * Live runtime countdown timer: e.g., `Cycle Time: 07:42:15 remaining` (Default 8h or 24h work cycle).
* **Accumulated Harvest Counter**:
  * Real-time ticking counter showing unharvested tokens accumulating every millisecond:
    $$\text{Harvest} = \text{Hashrate} \times \text{BaseYieldPerSec} \times \Delta t$$
* **Action Buttons**:
  1. **[START AGENT]** (Enabled when idle / cycle finished): Activates compute cycle.
  2. **[CLAIM REWARDS]**: Transfers accumulated rewards to main balance.
  3. **[BOOST POWER]**: Quick shortcut to Hashrate Store.

---

### TAB 2: HASHRATE / AGENTS STORE (Upgrade Power)
Where users scale their mining capacity.

* **Free Starter Agent**:
  * `Nano Node`: 10 GH/s base power (Allocated on first launch).
* **Upgradable Agent Tiers**:
  * **Tier 1 - Cortex Pod**: +25 GH/s | Cost: 5,000 $NEURON or 1.5 USDT
  * **Tier 2 - Tensor Array**: +100 GH/s | Cost: 18,000 $NEURON or 5 USDT
  * **Tier 3 - Neural SuperServer**: +450 GH/s | Cost: 75,000 $NEURON or 20 USDT
  * **Tier 4 - Quantum Cluster**: +2,200 GH/s | Cost: 320,000 $NEURON or 80 USDT
  * **Tier 5 - Sovereign Datacenter**: +10,000 GH/s | Cost: 1,250,000 $NEURON or 300 USDT
* **Hashrate Boosters (Time-Limited Multipliers)**:
  * Overclock Surge (2x Hashrate for 6 hours).
  * Auto-Reboot Agent (Automatically restarts mining cycle without manual click for 7 days).

---

### TAB 3: WALLET & CASHOUT (Deposit, Sell Tokens, Withdraw)
Replicates the exact exchange & withdrawal flow of `@AiLab_robot`.

* **Balances**:
  * Mined Token Balance (`$NEURON`)
  * Liquid Fiat/Crypto Balance (`USDT` / `TON`)
* **Sell Tokens (In-App Swap)**:
  * Internal AMM/Swap form:
    * Input: Amount of `$NEURON` to sell.
    * Real-time Conversion Rate: e.g. `10,000 $NEURON = 1.00 USDT`.
    * Output: Receives USDT into wallet balance instantly.
* **Deposit Section (Buy Hashrate with Crypto)**:
  * Choose currency: USDT (TON / TRC20 / BEP20) or Telegram Stars.
  * Generate personal deposit address / TON Connect integration.
  * Direct credit to balance or direct package activation.
* **Withdraw Section (Cashout)**:
  * Target Currency: USDT.
  * Network selection: TON Network or TRC20.
  * Destination Wallet Address input.
  * Minimum Withdrawal threshold: e.g. `5.00 USDT`.
  * Platform Fee / Gas calculation display.
  * **[SUBMIT WITHDRAWAL]** button.
  * Withdrawal History table with live status badges (`PENDING`, `APPROVED`, `COMPLETED`).

---

### TAB 4: REFERRALS (Refer & Earn Network)
Viral affiliate loop matching `@AiLab_robot`.

* **Referral Link & Sharing**:
  * Unique deep-link: `https://t.me/YourBot?start=ref_USERID`
  * One-tap Telegram Invite share button.
* **Affiliate Commission Structure**:
  * **Tier 1 (Direct Friends)**:
    * Instant **+15 GH/s** bonus hashrate per invited active user.
    * **10%** of all tokens farmed by Level 1 friends.
    * **10%** commission on any hashrate store purchases made in USDT.
  * **Tier 2 (Secondary Referrals)**:
    * **3%** hashrate / token override from Level 2 friends.
* **Stats HUD**:
  * Total Friends Invited.
  * Active Mining Friends right now.
  * Total Referral Earnings ($NEURON & USDT).
* **[CLAIM REFERRAL REWARDS]** button: Transports commission directly to main wallet.

---

### TAB 5: TASKS & BOUNTIES
Instant incentive engine to keep retention high and drive TG channel growth.

* **Daily Check-in Streak**:
  * Day 1: +5 GH/s (24h) | Day 2: 500 Tokens | Day 3: +15 GH/s | ... Day 7: +100 GH/s Permanent
* **Community & Social Tasks**:
  * Join Official Telegram Announcement Channel (+500 Tokens).
  * Join Official Community Chat (+500 Tokens).
  * Follow on X/Twitter (+750 Tokens).
  * Subscribe to Partner Channels (+1,000 Tokens or +10 GH/s).
* **Verification Logic**:
  * Automatic Telegram API membership check (`getChatMember`) before claiming.

---

## 4. MATHEMATICAL & ECONOMIC ENGINE

| Variable | Definition | Typical Value |
| :--- | :--- | :--- |
| $H_{user}$ | Total active user hashrate | $10 \text{ to } 50,000 \text{ GH/s}$ |
| $R_{base}$ | Base token generation rate per GH/s | $0.0035 \text{ tokens/sec per GH/s}$ |
| $T_{cycle}$ | Agent active mining duration | $8 \text{ hours (or 24 hours)}$ |
| $P_{swap}$ | Internal swap peg | $10,000 \text{ tokens} = 1.00 \text{ USDT}$ |
| $C_{ref1}$ | Level 1 Referral commission | $10\%$ |
| $C_{ref2}$ | Level 2 Referral commission | $3\%$ |
| $W_{min}$ | Minimum withdrawal threshold | $5.00 \text{ USDT}$ |

---

## 5. COMPARISON: OLD WRONG BUILD vs. NEW EXACT AILAB MODEL

| Feature | Old Erroneous Build (Wrong) | New Exact Model (@AiLab_robot) |
| :--- | :--- | :--- |
| **Primary Interaction** | Tapping an orb 500 times | **Pressing "START AGENT" & Real-time Cloud Mining** |
| **Resource Drain** | Energy / Stamina bar draining per tap | **Time-based Agent Mining Cycle (8h / 24h)** |
| **Core Metric** | Tap Power (+1, +2 per click) | **Hashrate / Power (GH/s, TH/s)** |
| **Earning Style** | Active Clicker + Oil pump hybrid | **Passive Cloud Hashrate Yield** |
| **Financial Engine** | Fake in-game coins only | **Tokens -> USDT Swap + Real Crypto Deposit & Withdrawal** |
| **Referrals** | Basic generic list | **Multi-tier Hashrate sharing + USDT purchase commission** |
| **UI Aesthetic** | Mobile arcade tap screen | **Sleek Cybernetic Cloud Mining Terminal & Node Rig HUD** |

---

## 6. PROPOSED THEME: "NEURON CLOUD — DECENTRALIZED AI HASHRATE"
* **Atmosphere**: Dark Mode (`#0a0b10`), Neon Cyber-Emerald (`#10b981`), Electric Cyan (`#06b6d4`), and Deep Violet accents.
* **Look & Feel**: High-end enterprise compute console, real-time node telemetry, live hashrate stream, glassmorphic cards, crisp financial metrics.
