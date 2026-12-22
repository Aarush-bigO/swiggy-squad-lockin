<div align="center">

# Swiggy Squad Lock-In

### Campus Group Dining, UPI Escrow & Voice-Powered Discovery Built for Swiggy Food for Thought 2.0

**One ecosystem inside Swiggy: Predict demand → Find by voice → Fit budget → Verify portions → Lock seats.**

[![Next.js 16](https://img.shields.io/badge/Next.js-16.5-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![SQLite WAL](https://img.shields.io/badge/SQLite_WAL-node%3Asqlite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://nodejs.org)
[![Swiggy MCP](https://img.shields.io/badge/Swiggy_MCP-15_JSON--RPC_Tools-FF5200?style=for-the-badge)](src/lib/squad-mcp-server.ts)
[![OAuth 2.1](https://img.shields.io/badge/OAuth_2.1-PKCE_Ready-1BA672?style=for-the-badge)](src/lib/swiggy-mcp-client.ts)
[![Demo Video](https://img.shields.io/badge/Walkthrough_Video-2m_43s-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/l_Gi0m9sHoQ)

<br />

> **Built for Swiggy Food for Thought Challenge 2.0 · Pilot Campus: IIIT Bhopal**  
> **Team Uday:** [Aarush Bharti](https://github.com/Aarush-bigO) · [Nishanth S](https://github.com/SNishanth2202) · [Vansh Parmar](https://github.com/vanshparmar1) · [Darshan](https://github.com/Darshanrt254)

<br />

<img src="docs/screenshots/desktop-home.png" alt="Swiggy Squad Lock-In Desktop Storefront" width="100%" />

</div>

---

## Live Links & Deliverables

| Deliverable | Details | Status | Link |
| :--- | :--- | :---: | :--- |
| **🎥 Prototype Walkthrough (2m 43s)** | End-to-end demo across all 5 features + MCP Inspector | 🟢 **Public** | **[https://youtu.be/l_Gi0m9sHoQ](https://youtu.be/l_Gi0m9sHoQ)** |
| **🎙️ Student Validation Interviews** | On-ground IIIT Bhopal video clips covering all 5 problems | 🟢 **Public** | **[Google Drive Folder](https://drive.google.com/drive/folders/1B-noUMv_Q6AkpuAG-YNjX8FzlIx7Pnbv?usp=sharing)** |
| **💻 Source Repository** | Full-stack Next.js 16 + SQLite WAL + MCP JSON-RPC 2.0 | 🟢 **Public** | **[https://github.com/Aarush-bigO/swiggy-squad-lockin](https://github.com/Aarush-bigO/swiggy-squad-lockin)** |
| **🔌 Local Squad MCP Endpoint** | `15` SQLite-backed JSON-RPC 2.0 tools | 🟢 **Active** | [`/api/mcp/squad`](./src/app/api/mcp/squad/route.ts) |

---

## Team Uday · IIIT Bhopal

| Member | GitHub | Focus |
| :--- | :--- | :--- |
| **Aarush Bharti** | [@Aarush-bigO](https://github.com/Aarush-bigO) | Product Architecture, Full-Stack App, SQLite WAL Engine, UI/UX & Pitch Deck |
| **Nishanth S** | [@SNishanth2202](https://github.com/SNishanth2202) | Official Swiggy MCP Client, OAuth 2.1 + PKCE Flow, 15-Tool JSON-RPC Server & Voice Agent |
| **Vansh Parmar** | [@vanshparmar1](https://github.com/vanshparmar1) | Mess-Skip Demand Research, Campus Validation & Product Strategy |
| **Darshan** | [@Darshanrt254](https://github.com/Darshanrt254) | Group Dining Dropout Insights, Surveys & Pitch Research |

---

## The Problem (Validated at IIIT Bhopal · `n = 112` Students)

College group dining breaks down in five predictable ways — validated via campus surveys and recorded student interviews:

1. **Plans Collapse Late (`24.5%` cancel / no-show):** Last-minute dropouts leave one organizer risking a ₹3,600 dinner bill or awkwardly chasing UPI splits on WhatsApp.
2. **Group Budgets Feel Risky (`1.8×` budget overrun):** Extras, drinks, and fees push a 6-friend dinner (`₹3,600`) well past the `₹2,000/mo` student comfort range.
3. **Mess Slumps Drive Recurring Demand:** Weak hostel menus (Tue–Thu) push entire wings to skip the mess at short notice.
4. **Ratings Hide Real Cost (`75%` miss portion truth):** Star ratings rarely tell students whether a dish actually feeds 2 or 3 people or what each person spent.
5. **Menus Take Too Long (`4 in 10` drop off):** Hungry students waste 15–20 minutes toggling filters instead of simply stating mood, budget, and time.

---

## End-to-End Mobile User Journey

<table>
  <tr>
    <td width="33%" align="center">
      <b>01 · Discover Home</b><br />
      <img src="docs/screenshots/01-home-mobile.png" alt="Discover Home Mobile" width="100%" /><br />
      <sub>Swiggy orange storefront, Bhopal GPS selector, voice search &amp; swipeable feature cards</sub>
    </td>
    <td width="33%" align="center">
      <b>02 · Mess-Skip Deals</b><br />
      <img src="docs/screenshots/02-mess-skip-mobile.png" alt="Mess-Skip Deals Mobile" width="100%" /><br />
      <sub>Live crowdsourced hostel poll (<code>74% Skipping</code>) unlocking Tue–Thu cafe drops</sub>
    </td>
    <td width="33%" align="center">
      <b>03 · Party Planner</b><br />
      <img src="docs/screenshots/03-party-planner-mobile.png" alt="Party Planner Mobile" width="100%" /><br />
      <sub>Constrained combo optimizer fitting headcount &amp; total budget (<code>99% FIT</code>)</sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <b>04 · Portion Truth</b><br />
      <img src="docs/screenshots/04-portion-truth-mobile.png" alt="Portion Truth Reviews Mobile" width="100%" /><br />
      <sub>Order-verified student reviews with serving sizes (<code>Serves 2.5</code>) &amp; real spend</sub>
    </td>
    <td width="33%" align="center">
      <b>05 · Squad Lock-In</b><br />
      <img src="docs/screenshots/05-squad-lockin-mobile.png" alt="Squad Lock-In UPI Pool Mobile" width="100%" /><br />
      <sub>6-seat UPI escrow pool, live lock simulation &amp; waitlist dropout swap</sub>
    </td>
    <td width="33%" align="center">
      <b>06 · Bill Auto-Deducted</b><br />
      <img src="docs/screenshots/06-bill-deducted-mobile.png" alt="Bill Auto-Deducted Mobile" width="100%" /><br />
      <sub><code>₹3,600 − ₹594 = ₹3,006</code> payable at Dineout Pay with zero staff math</sub>
    </td>
  </tr>
</table>

---

## System Architecture

```mermaid
flowchart TD
    U["Student / Host (Mobile & Desktop)"] --> UI["Next.js 16 App Router UI"]

    subgraph Views["5 Integrated Product Views"]
        V1["Home Storefront<br/>(23 Unique Bhopal Cafes)"]
        V2["Squad Lock-In<br/>(UPI Escrow & Table Pool)"]
        V3["Party Planner<br/>(Headcount + Budget Combos)"]
        V4["Mess-Skip Deals<br/>(Live Poll & Surge Drops)"]
        V5["Portion Truth<br/>(Verified Reviews & Guide)"]
    end

    UI --> Views
    Views --> API["Next.js API Layer (/api/*)"]
    UI --> VOICE["Voice AI Copilot Dock<br/>(Hinglish / English STT + TTS)"]
    VOICE --> API

    subgraph Data["Persistent Backend"]
        DB[("SQLite WAL Database<br/>data/squad-lockin.db")]
        SEED["Auto-Seeding Layer<br/>23 Cafes · 138 Dishes · 116 Reviews"]
        SEED --> DB
    end

    subgraph MCP["MCP Integration Layer"]
        SMCP["Local Squad MCP Server<br/>(/api/mcp/squad · 15 JSON-RPC Tools)"]
        OMCP["Official Swiggy MCP Client<br/>(Food · Dineout · Instamart)"]
        OAUTH["OAuth 2.1 + PKCE<br/>(/api/mcp/oauth & /callback)"]
        OMCP --> OAUTH
    end

    API --> DB
    API --> SMCP
    API --> OMCP
    SMCP --> DB
```

---

## Squad Lock-In Escrow Flow

```mermaid
sequenceDiagram
    participant Host as Host Student
    participant Friends as Squad (5 Friends)
    participant App as Squad Lock-In UI
    participant API as /api/squad + SQLite WAL
    participant Dineout as Dineout Pay / MCP

    Host->>App: Pick cafe, slot & 6 seats (₹99/person)
    App->>API: POST /api/squad (create lobby BPL-8PM-LOCK)
    API-->>App: Saved session + invite link

    Friends->>App: Each friend locks ₹99 via UPI
    App->>API: PATCH /api/squad (lock_next / lock_all)
    API-->>App: Pool reaches ₹594 (6/6 locked)

    API->>Dineout: Auto-confirm table reservation
    Dineout-->>App: Ref: SWG-DN-31642 (Confirmed)

    alt Friend cancels last minute
        App->>API: PATCH /api/squad (dropout_swap)
        API-->>App: Waitlist friend fills slot in 18s (₹0 cafe loss)
    end

    App->>Dineout: Settle ₹3,600 bill
    Dineout-->>Host: ₹594 auto-deducted → Pay remaining ₹3,006
```

---

## Core Features & API Matrix

| Feature | API Endpoint(s) | Backing Store / Protocol |
| :--- | :--- | :--- |
| **Bhopal Restaurant Directory** *(23 unique photos)* | `GET /api/restaurants` | SQLite (`restaurants`, `menu_items`) |
| **Squad Lock-In (UPI Escrow)** | `GET/POST/PATCH /api/squad` | SQLite (`squad_sessions`, `squad_members`) |
| **Party Budget Planner** | `POST /api/party-plan` | SQLite query + constrained combo optimizer |
| **Mess-Skip Weekday Deals** | `GET/POST /api/mess-poll` | SQLite (`mess_polls`) |
| **Portion Truth & Reviews** | `GET/POST/PUT/PATCH /api/reviews` | SQLite (`reviews`, `orders`) |
| **Cart & Food Orders** | `GET/POST /api/orders` | SQLite (`orders`) |
| **Voice AI + Speech Synthesis** | `POST /api/voice`, `POST /api/tts` | Intent router + TTS waterfall |
| **MCP Gateway & Inspector** | `POST /api/mcp`, `POST /api/mcp/squad` | JSON-RPC 2.0 (`15` local tools) + Official Swiggy MCP |
| **Swiggy OAuth 2.1 + PKCE** | `GET /api/mcp/oauth`, `GET /callback` | Official Swiggy auth bridge (`food`, `dineout`, `im`) |

> **Honest Integration Note:** Official Swiggy MCP endpoints (`https://mcp.swiggy.com/food`, `/dineout`, `/im`) are protected behind Swiggy OAuth 2.1 + PKCE (`HTTP 401`). When a user isn't signed in with Swiggy OAuth, the app seamlessly executes against the persistent local **SQLite WAL + 15-tool Squad MCP server** (`/api/mcp/squad`).

---

## Unit Economics (`*Illustrative Pilot Model`)

For a **6-friend dinner bill of `₹3,600`**:

| Stakeholder | Impact |
| :--- | :--- |
| **Students** | `6 × ₹99 = ₹594` pooled upfront → **100% deducted** (`₹3,006` left at table). Zero awkward bill chasing. |
| **Partner Cafes** | No-shows drop **`15% → 5%*`**, saving an estimated **`₹360/table*`** in lost covers. |
| **Swiggy** | Earns **`₹240–350/table*`** via standard **5–8% Dineout fee** + proposed booking fee, with **₹0 discount loss**. |

---

## Local SQLite Dataset Stats

Auto-seeded on first boot into `data/squad-lockin.db` (WAL mode, zero external setup):

- **23** Bhopal restaurants (MP Nagar, DB City Mall, 10 No. Market, Arera Colony, New Market, Kolar, Kerwa) — **23/23 unique SHA256 cafe photos**
- **138** menu items across all outlets
- **116** verified student & portion-truth reviews
- **15** live SQLite-backed JSON-RPC 2.0 MCP tools (`/api/mcp/squad`)

---

## Run Locally

> **Requirement:** Node.js **v22.5+** (recommended **v24 / v26**) for built-in `node:sqlite`.

```bash
git clone https://github.com/Aarush-bigO/swiggy-squad-lockin.git
cd swiggy-squad-lockin
npm install
npm run build && npm run start -- -p 3030
```

Open **`http://localhost:3030`** — the SQLite database auto-creates and seeds on first request.

For development mode:

```bash
npm run dev
```

*(Optional)* Voice Agent (Python / VideoSDK MCP bridge):

```bash
cd agent
pip install -r requirements.txt
python swiggy_mcp.py          # Optional OAuth login for official Swiggy MCP
python swiggy_voice_agent.py
```

---

## License

Built for **Swiggy Food for Thought Challenge 2.0** by **Team Uday (IIIT Bhopal)**. Educational & hackathon demonstration prototype.
