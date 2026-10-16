# ⚡ TESLA MINING FARM — AI CLUSTER & CRYPTO HASHRATE TYCOON ENGINE
> **CONFIDENTIAL ARCHITECTURAL & MECHANICS MASTER SPECIFICATION**  
> **Project Directory**: `d:\antigravity\NeuronFarm`  
> **Strict Rule**: Zero HashBee mechanics. 100% authentic gameloop modeled on **@pumpoilbot** (Oil Pump Tycoon) and **@AiLab_robot** (AI Lab Data Center).

---

## 📌 TABLE OF CONTENTS
1. [Core Identity & Tycoon Loop](#1-core-identity--tycoon-loop)
2. [Complete Oil Pump & AI Lab Mechanics Breakdown](#2-complete-oil-pump--ai-lab-mechanics-breakdown)
3. [Component 1: Active Neural Stimulator (Tap & Energy System)](#3-component-1-active-neural-stimulator-tap--energy-system)
4. [Component 2: Hardware Server Racks (Idle Upgrades & Leveling)](#4-component-2-hardware-server-racks-idle-upgrades--leveling)
5. [Component 3: Storage Buffer & Offline Capacity Gate](#5-component-3-storage-buffer--offline-capacity-gate)
6. [Component 4: Cooling & Power Infrastructure](#6-component-4-cooling--power-infrastructure)
7. [Component 5: AI Model Training Workload Contracts](#7-component-5-ai-model-training-workload-contracts)
8. [Component 6: Monetization, Stars/TON Store & Real Earnings](#8-component-6-monetization-starston-store--real-earnings)
9. [Component 7: Social, Team Superclusters & Quests](#9-component-7-social-team-superclusters--quests)
10. [Frontend Architecture & UI/UX Layout](#10-frontend-architecture--uiux-layout)
11. [TypeScript Data Models](#11-typescript-data-models)
12. [Developer Implementation Roadmap](#12-developer-implementation-roadmap)

---

## 1. CORE IDENTITY & TYCOON LOOP

**NEURON FARM** is an idle tycoon simulation game where players start in a garage with a single Raspberry Pi and build a multi-million-dollar **Decentralized AI Neural Supercluster**.

### The Grand Tycoon Loop (Modeled on Oil Pump & AI Lab):
```
          [ ACTIVE TAPPING ]                              [ PASSIVE IDLE ]
      Tap Neural Orb to generate                    Hardware Server Racks produce
       raw Synaptic Data ($NEURON)                   continuous $NEURON per hour
                  │                                                │
                  ▼                                                ▼
         Consumes Energy Bar                            Fills Offline Storage Buffer
       (Recharges automatically)                       (3h - 24h cap: must log in to claim)
                  │                                                │
                  └───────────────────────┬────────────────────────┘
                                          ▼
                               [ IN-GAME $NEURON POOL ]
                                          │
            ┌─────────────────────────────┼─────────────────────────────┐
            ▼                             ▼                             ▼
   [ UPGRADE HARDWARE ]         [ COOLING & POWER ]           [ MODEL WORKLOADS ]
  Buy & Level Up 6 Tiers      Prevent server overheating     Deploy compute into 1h-24h
  of GPU Racks & Superpods    and blackout throttling       AI training for massive payouts
            │                             │                             │
            └─────────────────────────────┼─────────────────────────────┘
                                          ▼
                              [ LEAGUE LEADERBOARD & ]
                              [ REAL TON/STARS EARNINGS ]
```

---

## 2. COMPLETE OIL PUMP & AI LAB MECHANICS BREAKDOWN

| Feature | @pumpoilbot (Oil Pump) | @AiLab_robot (AI Lab) | **NEURON FARM (Our App)** |
| :--- | :--- | :--- | :--- |
| **Theme** | Industrial Oil Drilling | Server Racks & GPU Mining | **Decentralized AI Supercluster** |
| **Primary Resource** | Crude Oil / Barrels | Compute / AI Tokens | **Synaptic Data ($NEURON)** |
| **Active Clicker** | Tap Pumpjack (consumes Energy) | Tap AI Core (consumes Power) | **Tap Neural Sphere (consumes Energy)** |
| **Energy Mechanism** | 500-2000 max, recharges +3/s | Energy stamina bar with refills | **Max 1,000+ Energy, auto-recharging** |
| **Free Daily Boosters** | 3x Full Tank, 3x Turbo Pump | 3x Overclock, 3x Power Surge | **3x Neural Refill, 3x Turbo Overclock (5x tap)** |
| **Idle Rigs / Hardware** | Wooden Rig -> Derrick -> Offshore | Edge -> RTX -> A100 -> H100 | **6 Tiers of GPU Racks (Edge -> Quantum)** |
| **Idle Math & Levels** | Exponential upgrade cost scaling | Hardware rack leveling (Lvl 1-100) | **Cost = Base * (1.15)^Level, scaling output** |
| **Offline Storage Limit**| Oil Tanks fill in 3 hours | Server memory saturation gate | **Storage Buffer (3h -> 24h upgradeable)** |
| **Secondary Production** | Oil Refinery (Crude -> Refined) | AI Model Training Contracts | **AI Model Training Workloads (1h, 4h, 8h, 24h)** |
| **Infrastructure** | Engine maintenance & pipes | Cooling fans & Power generator | **Cooling (Thermals) & Power (KW) systems** |
| **Premium Upgrades** | Auto-Collector Bot, 2x Permanent | VIP Server Rack, SMR Generator | **Auto-Sync Bot, 2x Permanent Quantum Core** |

---

## 3. COMPONENT 1: ACTIVE NEURAL STIMULATOR (TAP & ENERGY SYSTEM)

### 3.1 Tap Mechanics
- Tapping the central 3D/Canvas glowing Neural Orb grants **+$TapPower** $NEURON.
- Each tap consumes **$TapPower** energy units.
- Floating `+1`, `+5`, `+20` neon cyan numbers burst from the touch coordinate with micro-haptic impact.

### 3.2 Energy Regeneration
- Default Max Energy: `1000`.
- Base Regeneration: `+3 energy per second`.
- Progress bar dynamically fills with neon gradient.
- When energy hits 0, tapping is disabled until energy recharges.

### 3.3 Clicker Upgrades
Purchased using mined `$NEURON`:
1. **Multi-Synapse (Tap Power)**:
   - Level 1: 1 / tap
   - Level 2: 2 / tap (Cost: 100)
   - Level 3: 3 / tap (Cost: 250)
   - Level N: +1 / tap (Cost: 50 * 1.8^(N-1))
2. **Energy Capacitor (Max Energy)**:
   - Adds +500 Max Energy per level (1000 -> 1500 -> 2000...).
   - Cost: 100 * 1.5^Level.
3. **Hyper-Charger (Recharge Speed)**:
   - Adds +1 energy/sec per level (3/s -> 4/s -> 5/s...).
   - Cost: 150 * 1.6^Level.

### 3.4 Free Daily Boosters (Refreshes every 24h)
- ⚡ **Full Energy Surge** (3/3 per day): Instantly restores 100% of the energy bar.
- 🔥 **Overclock Turbo** (3/3 per day): For 25 seconds, tap power is multiplied by **5x** and consumes **0 energy**. Screen activates intense electric purple lightning effects and high-frequency haptic vibrations.

---

## 4. COMPONENT 2: HARDWARE SERVER RACKS (IDLE UPGRADES & LEVELING)

Players construct their AI farm by buying and leveling up 6 classes of compute hardware. Each unit contributes to **Total $NEURON / Hour**:

| Rack Tier | Hardware Name | Base Cost | Base Output/hr | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 1** | **Raspberry Neural Cluster** | `100 $NEURON` | `+15 / hr` | Modest ARM micro-nodes in your garage. |
| **Tier 2** | **GeForce RTX 4090 Station** | `750 $NEURON` | `+120 / hr` | Consumer flagship GPU with dual tensor cores. |
| **Tier 3** | **Tesla A100 Data Pod** | `4,500 $NEURON` | `+850 / hr` | Enterprise cloud rack with 80GB high-bandwidth memory. |
| **Tier 4** | **Sovereign H100 SuperServer**| `28,000 $NEURON` | `+5,500 / hr` | Next-gen transformer acceleration engine. |
| **Tier 5** | **Blackwell B200 Superpod** | `180,000 $NEURON`| `+38,000 / hr` | 192GB coherent HBM3e for trillion-parameter models. |
| **Tier 6** | **Quantum Synapse Matrix** | `1,200,000 $NEURON`| `+280,000 / hr` | Optical quantum qubit processor operating near 0 Kelvin. |

### Mathematical Scaling Formula
```typescript
// Cost for upgrading tier to next level:
Cost(tier, level) = Math.floor(tier.baseCost * Math.pow(1.15, level - 1));

// Hourly output for tier at current level:
OutputPerHour(tier, level) = tier.baseOutput * level;
```

---

## 5. COMPONENT 3: STORAGE BUFFER & OFFLINE CAPACITY GATE

### The Core Scarcity Mechanic (From Oil Pump)
- In traditional lazy games, idle rewards accrue forever. In Oil Pump and AI Lab, **rewards stop when the storage tank is full**.
- **Base Buffer Capacity**: **3 Hours** of idle generation.
- If player's passive rate is `1,000 $NEURON/hr`, the storage buffer maxes out at `3,000 $NEURON`.
- After 3 hours, the farm reaches **MEMORY OVERFLOW (100% Full)** and idle generation halts.
- A glowing notification banner alerts: **"BUFFER SATURATED — HARVEST COMPUTE TO RESUME"**.
- Tapping **[HARVEST DATA]** transfers all pending tokens into the main wallet and resets the buffer.

### Buffer Upgrades (In-game $NEURON)
- Level 1: 3 Hours (Free default)
- Level 2: 6 Hours (Cost: 5,000 $NEURON)
- Level 3: 12 Hours (Cost: 35,000 $NEURON)
- Level 4: 18 Hours (Cost: 150,000 $NEURON)
- Level 5: 24 Hours (Cost: 600,000 $NEURON)

---

## 6. COMPONENT 4: COOLING & POWER INFRASTRUCTURE

Taken directly from **AI Lab's data center simulation mechanics**:
- Every active server rack produces **Heat (BTUs)** and consumes **Power (kW)**.
- If **Cooling Capacity < Heat Output**, servers suffer **Thermal Throttling (-50% idle speed)**.
- If **Power Grid < Consumption**, the data center suffers **Blackout Shutdowns**.

### Upgradeable Facilities:
1. **Cooling Tech**:
   - Level 1: Axial Case Fans (500 BTU)
   - Level 2: Custom Loop Liquid Cooling (2,500 BTU)
   - Level 3: Dielectric Immersion Tanks (15,000 BTU)
   - Level 4: Cryogenic Liquid Nitrogen Chillers (100,000 BTU)
2. **Power Grid**:
   - Level 1: Residential 120V Circuit (2 kW)
   - Level 2: Industrial 480V Dedicated Transformer (15 kW)
   - Level 3: Rooftop Solar Megapack (80 kW)
   - Level 4: Modular SMR Micro-Nuclear Reactor (500 kW)

---

## 7. COMPONENT 5: AI MODEL TRAINING WORKLOAD CONTRACTS

Instead of boring passive waiting, players can commit their accumulated compute to **AI Training Workloads** (similar to refinery runs in Oil Pump and model benchmarks in AI Lab):

| Workload Contract | Required Compute | Training Duration | Payout Reward | Success Bonus |
| :--- | :--- | :--- | :--- | :--- |
| **Speech-To-Text AI** | `2,000 $NEURON` | `45 Minutes` | `3,200 $NEURON` (+60%) | Common Neural Crate |
| **Vision Transformer** | `10,000 $NEURON` | `3 Hours` | `18,000 $NEURON` (+80%) | Rare Neural Crate |
| **Multimodal LLM V3** | `50,000 $NEURON` | `8 Hours` | `105,000 $NEURON` (+110%)| Epic Crate + 1 Spin |
| **Autonomous AGI Core**| `250,000 $NEURON` | `24 Hours` | `600,000 $NEURON` (+140%)| Legendary Crate + 0.1 TON |

*Mechanics:*
- Player stakes the required raw compute.
- A live progress percentage and animated neural training simulation appears on the dashboard.
- Upon completion, the player clicks **[DEPLOY MODEL]** to claim their massive return + bonus crate!

---

## 8. COMPONENT 6: MONETIZATION, STARS/TON STORE & REAL EARNINGS

How both players and the platform generate real financial value:

### 8.1 The Telegram Stars / TON Store
1. **Autonomous Auto-Sync Bot (7 Days)** — `50 Telegram Stars / 0.5 TON`:
   - Runs in the cloud 24/7.
   - Automatically harvests the storage buffer every time it fills up, ensuring zero lost compute!
2. **Permanent 2x Neural Accelerator** — `150 Telegram Stars / 1.5 TON`:
   - Permanently doubles both tap power and idle generation rate across all racks.
3. **Instant 24h Time Skip** — `30 Telegram Stars / 0.3 TON`:
   - Instantly calculates and credits 24 hours of maximum passive yield.
4. **Golden Server Rack (Limited Edition NFT/Badge)** — `500 Telegram Stars / 5 TON`:
   - Generates daily TON dividends and exclusive golden aura in leaderboards.

### 8.2 Real Player Withdrawals
- Players convert high-tier model contract payouts and referral commissions into real TON withdrawals.
- Anti-cheat checks: Account must be at least 48h old, completed minimum 5 training workloads, and have at least 2 active referral nodes.

---

## 9. COMPONENT 7: SOCIAL, TEAM SUPERCLUSTERS & QUESTS

### 9.1 Neural Sub-Cluster (Affiliate System)
- Direct Referrals (Tier 1): You receive **10%** of all $NEURON harvested by your friend + 1 Free Lucky Spin.
- Indirect Referrals (Tier 2): You receive **3%** of all $NEURON harvested.
- Referral milestones grant permanent +500 TFLOPS boosts.

### 9.2 Daily Calibration Streak (7-Day Cycle)
- Day 1: +500 $NEURON + 1 Energy Refill
- Day 2: +1,500 $NEURON
- Day 3: +4,000 $NEURON + 1 Lucky Spin
- Day 4: +10,000 $NEURON
- Day 5: +25,000 $NEURON + 1 Lucky Spin
- Day 6: +60,000 $NEURON
- Day 7: +150,000 $NEURON + 3 Lucky Spins + Permanent +10% Speed Boost

---

## 10. FRONTEND ARCHITECTURE & UI/UX LAYOUT

### 5-Tab Navigation Bar:
1. **⚡ CORE (Tap & Main Dashboard)**:
   - Floating animated Synaptic Orb.
   - Real-time energy bar and tap counter.
   - 2 Free Boosters buttons: [Full Energy] and [Turbo Overclock].
   - Live passive yield indicator ($NEURON/hr) and [Harvest Buffer] button with capacity bar.
2. **🖥️ RACKS (Hardware Farm)**:
   - The 6 tiers of GPU/Quantum server racks.
   - Current Level, Upgrade Button with cost, and +Output/hr preview.
   - Facility gauges: Current Cooling (BTU) and Power (kW) status bars.
3. **🧪 LAB (Model Training Workloads)**:
   - 4 AI training contracts (Speech, Vision, LLM, AGI).
   - "Train Model" buttons with timer countdowns and [Deploy Model] claim cards.
4. **👥 NETWORK (Referrals & Team)**:
   - Personal invite link with 1-click copy.
   - Claimable referral dividend pool.
   - Leaderboard showing top compute farms globally.
5. **🏦 VAULT (Shop & Wallet)**:
   - TON Connect button.
   - Telegram Stars store (Auto-Sync Bot, 2x Permanent Boost, Time Skips).
   - TON / $NEURON withdrawal portal with progress indicator.

---

## 11. TYPESCRIPT DATA MODELS

```typescript
export interface UserState {
  id: string;
  telegram_id: number;
  username: string;
  first_name: string;
  balance: number;              // Current $NEURON tokens
  total_mined: number;          // Lifetime mined
  ton_balance: number;
  stars_balance: number;
  
  // Active Tap & Energy
  energy: number;
  max_energy: number;
  energy_recharge_rate: number; // e.g. +3/sec
  tap_power: number;            // e.g. 1 per tap
  
  // Daily Boosters
  daily_energy_refills: number; // Max 3
  daily_turbo_charges: number;  // Max 3
  last_booster_reset: string;
  is_turbo_active: boolean;
  turbo_time_remaining: number;
  
  // Idle Storage Buffer
  storage_buffer: number;       // Pending idle tokens in tank
  max_storage_hours: number;    // 3h, 6h, 12h, 24h
  last_harvest_time: string;
  
  // Hardware Racks (Tier 1 to 6)
  racks: Record<string, { level: number; count: number }>;
  
  // Cooling & Power Infrastructure
  cooling_level: number;
  power_level: number;
  
  // Active AI Training Workloads
  active_workloads: Array<{
    id: string;
    model_id: string;
    model_name: string;
    started_at: string;
    duration_seconds: number;
    reward_tokens: number;
    is_ready: boolean;
  }>;
  
  // Upgrades purchased
  has_auto_bot: boolean;
  has_2x_permanent: boolean;
  auto_bot_expires_at?: string;
  
  // Social
  referral_count: number;
  referral_earnings: number;
  streak_count: number;
  last_checkin_date: string;
}
```

---

## 12. DEVELOPER IMPLEMENTATION ROADMAP

1. **Verify Isolation**: Keep `d:\antigravity\HashBee` 100% untouched. All files in `d:\antigravity\NeuronFarm`.
2. **Data & Storage**: Implement `src/types/game.ts` and `src/services/storage.ts` with local state persistence.
3. **Core Game Loop Context**: Implement `src/context/GameContext.tsx` containing:
   - 100ms interval for Energy regeneration and Storage Buffer accumulation.
   - Tap handler with energy consumption and floating particle triggers.
   - Rack purchase & upgrade level logic (Cost = Base * 1.15^Level).
   - Harvest buffer handler.
   - Workload training timer and claim handler.
4. **UI Components**:
   - Interactive Central Orb with Canvas/SVG pulsing nodes.
   - Cyberpunk glassmorphism cards and neon accent gradients.
   - Audio & Telegram Haptics integration on all interactions.
5. **Build & Verify**:
   - Ensure `npm run build` outputs 0 errors.

---
**END OF SPECIFICATION — 100% AUTHENTIC OIL PUMP & AI LAB ARCHITECTURE.**
