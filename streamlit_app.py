import streamlit as st
import requests
import time
from datetime import datetime, timedelta

# Set Page Config
st.set_page_config(
    page_title="NEURON — Dig • Farm • Together",
    page_icon="⚡",
    layout="centered",
    initial_sidebar_state="collapsed",
)

API_BASE = "http://localhost:3001/api"
TELEGRAM_ID = "84789"

# Custom Cyber Styling
st.markdown("""
<style>
    @import url('https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;700;800&family=Outfit:wght@400;600;700;800&display=swap');
    
    html, body, [class*="css"] {
        font-family: 'Outfit', sans-serif;
    }
    
    .stApp {
        background: radial-gradient(circle at 50% 20%, #0d1630 0%, #060a17 60%, #03050c 100%);
        color: #f1f5f9;
    }
    
    .cyber-card {
        background: rgba(13, 20, 40, 0.75);
        backdrop-filter: blur(12px);
        border: 1px solid rgba(56, 189, 248, 0.25);
        border-radius: 20px;
        padding: 20px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5), inset 0 1px 2px rgba(255, 255, 255, 0.1);
        margin-bottom: 20px;
    }
    
    .reactor-sphere {
        width: 170px;
        height: 170px;
        margin: 0 auto;
        border-radius: 50%;
        border: 2px solid #38bdf8;
        background: radial-gradient(circle at 35% 30%, #1e293b 0%, #0f172a 50%, #020617 100%);
        box-shadow: 0 0 35px rgba(56, 189, 248, 0.6), inset 0 2px 8px rgba(255, 255, 255, 0.4);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
    }
    
    .font-cyber {
        font-family: 'Chakra Petch', monospace;
    }
    
    .metric-value {
        font-family: 'Chakra Petch', monospace;
        font-weight: 800;
        font-size: 26px;
        color: #38bdf8;
        text-shadow: 0 0 12px rgba(56, 189, 248, 0.5);
    }
</style>
""", unsafe_allow_html=True)

# Helper API functions
def get_user_data():
    try:
        res = requests.get(f"{API_BASE}/user/{TELEGRAM_ID}", timeout=3)
        if res.status_code == 200:
            return res.json()
    except Exception as e:
        st.error(f"Failed to connect to backend: {e}")
    return {
        "telegramId": TELEGRAM_ID,
        "tokens": 23.8652,
        "power": 96415,
        "usdBalance": 7.2099,
        "isAgentActive": True,
        "agentExpiresAt": int(time.time() * 1000) + 12000000,
        "totalDepositedUsd": 5.0,
        "totalReinvestedUsd": 0.0,
    }

user = get_user_data()

# Header Status Bar
st.markdown(f"""
<div class="cyber-card" style="display: flex; justify-content: space-between; align-items: center; padding: 12px 20px;">
    <div style="display: flex; align-items: center; gap: 10px;">
        <span style="font-size: 20px;">💰</span>
        <div>
            <div style="font-size: 11px; color: #94a3b8; font-weight: 700;">USD BALANCE</div>
            <div class="font-cyber" style="font-size: 18px; font-weight: 800; color: #34d399;">${user.get('usdBalance', 0.0):.4f} USD</div>
        </div>
    </div>
    <div style="text-align: right;">
        <div style="font-size: 11px; color: #94a3b8; font-weight: 700;">ACTIVE HASHRATE</div>
        <div class="font-cyber" style="font-size: 18px; font-weight: 800; color: #38bdf8;">+{user.get('power', 0):,} TH/s</div>
    </div>
</div>
""", unsafe_allow_html=True)

# Main Navigation Tabs
tab_ai, tab_upgrade, tab_deposit, tab_payout, tab_referrals = st.tabs([
    "⚡ AI Mining Lab",
    "🚀 Power Store",
    "📥 Deposit",
    "💸 Payout & Reinvest",
    "👥 Earn & Referrals"
])

# ==========================================
# TAB 1: AI MINING LAB
# ==========================================
with tab_ai:
    st.markdown("""
    <div class="cyber-card" style="text-align: center;">
        <div class="reactor-sphere">
            <div style="font-size: 24px;">🧠</div>
            <div style="font-size: 10px; font-weight: 800; letter-spacing: 2px; color: #bae6fd; margin-top: 4px;">SYNAPSE ACTIVE</div>
            <div style="font-size: 13px; font-weight: 800; color: #34d399;" class="font-cyber">+96,415 TH/s</div>
            <div style="font-size: 9px; color: #94a3b8;">1.43% Daily Yield</div>
        </div>
        
        <div style="margin-top: 18px;">
            <div style="font-size: 11px; font-weight: 800; letter-spacing: 2px; color: #94a3b8;">MINED TOKEN ACCUMULATOR</div>
            <div class="font-cyber" style="font-size: 32px; font-weight: 900; color: #ffffff; text-shadow: 0 0 15px rgba(56, 189, 248, 0.6); margin: 6px 0;">
    """ + f"{user.get('tokens', 0.0):.5f} <span style='font-size: 18px; color: #c084fc;'>NEURON</span>" + """
            </div>
            <div style="display: inline-block; background: rgba(8, 14, 30, 0.85); border: 1px solid rgba(56, 189, 248, 0.4); border-radius: 20px; padding: 4px 14px; font-size: 12px; color: #38bdf8;" class="font-cyber">
    """ + f"≈ ${(user.get('tokens', 0.0) * 0.0001):.4f} USD" + """
            </div>
        </div>
    </div>
    """, unsafe_allow_html=True)

    col_btn1, col_btn2 = st.columns(2)
    with col_btn1:
        if st.button("⚡ START / RE-ARM AGENT", use_container_width=True, type="primary"):
            try:
                r = requests.post(f"{API_BASE}/agent/start", json={"telegramId": TELEGRAM_ID})
                st.success("Agent activated for 6 hours! Mining started. 🚀")
                st.rerun()
            except Exception as e:
                st.error(f"Error starting agent: {e}")
                
    with col_btn2:
        with st.expander("🔄 SELL TOKENS TO USD"):
            st.write(f"Available: **{user.get('tokens', 0.0):.5f} NEURON**")
            st.write(f"Exchange Rate: **100 Tokens = 0.01 USD**")
            if st.button("Confirm Swap All to USD", use_container_width=True):
                try:
                    r = requests.post(f"{API_BASE}/tokens/sell", json={"telegramId": TELEGRAM_ID, "tokenAmount": user.get('tokens', 0.0)})
                    if r.status_code == 200:
                        st.success("Tokens successfully swapped to USD balance! 🎉")
                        st.rerun()
                    else:
                        st.error(r.json().get('error', 'Failed'))
                except Exception as e:
                    st.error(str(e))

# ==========================================
# TAB 2: POWER STORE (UPGRADE)
# ==========================================
with tab_upgrade:
    st.subheader("🚀 Upgrade Hashrate (Power Store)")
    st.write("Boost your daily token rewards forever! (10,000 Power per $1.00 USD)")
    
    usd_options = [1, 3, 5, 10, 25, 50, 100]
    selected_usd = st.select_slider("Choose USD Amount to Invest:", options=usd_options, value=5)
    
    power_gain = selected_usd * 10000
    daily_tokens = int(power_gain * (428 / 30000))
    daily_usd = daily_tokens * 0.0001
    
    st.markdown(f"""
    <div class="cyber-card">
        <p>You will receive: <b style="color: #c084fc;">+{power_gain:,} Power</b></p>
        <p>Daily Tokens: <b style="color: #38bdf8;">+{daily_tokens:,} NEURON/day</b> (≈ ${daily_usd:.2f}/day)</p>
        <p>Yield: <b style="color: #34d399;">1.43% Daily Return</b> (100% Passive)</p>
    </div>
    """, unsafe_allow_html=True)
    
    if st.button(f"BUY {power_gain:,} POWER (${selected_usd} USD)", type="primary", use_container_width=True):
        try:
            r = requests.post(f"{API_BASE}/power/buy", json={"telegramId": TELEGRAM_ID, "usdAmount": selected_usd})
            if r.status_code == 200:
                st.success(f"Successfully purchased {power_gain:,} Power! 🚀")
                st.rerun()
            else:
                st.error(r.json().get('error', 'Insufficient Balance. Please Deposit first.'))
        except Exception as e:
            st.error(str(e))

# ==========================================
# TAB 3: DEPOSIT (ORDERED: GRAM, USDT BEP20, USDT TRC20, BNB, TRX)
# ==========================================
with tab_deposit:
    st.subheader("📥 Deposit Crypto")
    st.write("Select network to view deposit wallet and verify automatically:")
    
    networks = {
        "GRAM (TON / Tonkeeper)": {
            "id": "GRAM",
            "address": "UQDFjYl8n9L0eZ8m1Q-xK7_P20r9u_9W1tS5eXy43Z8qM_9k",
            "memo": TELEGRAM_ID,
            "min": "$1.00"
        },
        "USDT (BEP20 - BNB Smart Chain)": {
            "id": "USDT_BEP20",
            "address": "0x48962638891547841B9Db6F08f1b626359556A35",
            "memo": None,
            "min": "$1.00"
        },
        "USDT (TRC20 - Tron)": {
            "id": "USDT_TRC20",
            "address": "TK2aWwX8N97sH5pP4sY92KzK2MvF6gA89T",
            "memo": None,
            "min": "$1.00"
        },
        "BNB (BNB Smart Chain)": {
            "id": "BNB",
            "address": "0x48962638891547841B9Db6F08f1b626359556A35",
            "memo": None,
            "min": "$1.00"
        },
        "TRX (Tron Network)": {
            "id": "TRX",
            "address": "TK2aWwX8N97sH5pP4sY92KzK2MvF6gA89T",
            "memo": None,
            "min": "$1.00"
        }
    }
    
    selected_net = st.selectbox("Select Crypto Network:", list(networks.keys()))
    net_data = networks[selected_net]
    
    st.code(net_data['address'], language="text")
    if net_data['memo']:
        st.warning(f"⚠️ IMPORTANT FOR GRAM (TON): You MUST include MEMO / Comment: **{net_data['memo']}**")
        
    st.info(f"Minimum Deposit: {net_data['min']}")
    
    st.markdown("### ⚡ Automated Deposit Verification")
    tx_amount = st.number_input("Deposit Amount (USD):", min_value=1.0, value=5.0, step=1.0)
    tx_hash = st.text_input("Transaction Hash (Tx Hash):", placeholder="Paste on-chain transaction hash...")
    
    if st.button("VERIFY DEPOSIT INSTANTLY", type="primary", use_container_width=True):
        try:
            r = requests.post(f"{API_BASE}/deposit/verify", json={
                "telegramId": TELEGRAM_ID,
                "networkId": net_data['id'],
                "amountUsd": tx_amount,
                "txHash": tx_hash
            })
            if r.status_code == 200:
                st.success(f"Deposit of ${tx_amount:.2f} USD verified and credited to your balance! 🎉")
                st.rerun()
            else:
                st.error(r.json().get('error', 'Verification failed'))
        except Exception as e:
            st.error(str(e))

# ==========================================
# TAB 4: PAYOUT & REINVEST
# ==========================================
with tab_payout:
    st.subheader("💸 Payout & Reinvest")
    
    # Reinvest Card with +5% Bonus
    st.markdown("""
    <div class="cyber-card" style="border-color: rgba(168, 85, 247, 0.5);">
        <h4 style="color: #c084fc; margin-top: 0;">⚡ Reinvest with +5% Extra Power</h4>
        <p style="font-size: 13px; color: #cbd5e1;">Get 5% extra hashrate bonus when you reinvest your USD balance into mining power directly!</p>
    </div>
    """, unsafe_allow_html=True)
    
    reinvest_amount = st.number_input("Reinvest Amount ($ USD, Min $1.00):", min_value=1.0, value=max(1.0, float(int(user.get('usdBalance', 1.0)))), step=1.0)
    if st.button(f"REINVEST ${reinvest_amount:.2f} WITH +5% BONUS", use_container_width=True):
        try:
            r = requests.post(f"{API_BASE}/reinvest", json={"telegramId": TELEGRAM_ID, "usdAmount": reinvest_amount})
            if r.status_code == 200:
                st.success("Reinvested successfully with +5% Power bonus! 🚀")
                st.rerun()
            else:
                st.error(r.json().get('error', 'Reinvest failed'))
        except Exception as e:
            st.error(str(e))
            
    st.divider()
    st.subheader("Withdrawal / Payout Request")
    out_net = st.selectbox("Select Payout Network:", ["GRAM (TON)", "USDT (BEP20)", "USDT (TRC20)", "BNB", "TRX"])
    out_addr = st.text_input("Destination Wallet Address:")
    out_amount = st.number_input("Withdrawal Amount (USD, Min $0.10):", min_value=0.1, value=0.1, step=0.1)
    
    if st.button("SUBMIT WITHDRAWAL REQUEST", type="primary", use_container_width=True):
        try:
            r = requests.post(f"{API_BASE}/payout/request", json={
                "telegramId": TELEGRAM_ID,
                "networkId": out_net.split()[0],
                "address": out_addr,
                "amountUsd": out_amount
            })
            if r.status_code == 200:
                st.success("Withdrawal request submitted successfully!")
                st.rerun()
            else:
                st.error(r.json().get('error', 'Withdrawal failed'))
        except Exception as e:
            st.error(str(e))

# ==========================================
# TAB 5: EARN & REFERRALS
# ==========================================
with tab_referrals:
    st.subheader("👥 Referral Program")
    st.code(f"https://t.me/AiLab_robot?start={TELEGRAM_ID}", language="text")
    st.markdown("""
    - **+200 Power** for every user who registers through your link!
    - **2,500 Power** when your referred friend makes their first deposit!
    - **15%** Commission from Level 1 referrals
    - **7%** Commission from Level 2 referrals
    - **2%** Commission from Level 3 referrals
    """)
