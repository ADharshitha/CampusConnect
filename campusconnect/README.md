# CampusConnect
### A Professional Networking Platform for University Students
**"Connect. Collaborate. Create."**

Inspired by the design, user experience, and functionality of LinkedIn, **CampusConnect** is a fully functional, modern university-level professional networking application demonstrating the practical application of core Data Structures and Algorithms (DSA) within a production web architecture.

---

## 🏛️ System Architecture

```
┌────────────────────────────────────────────────────────┐
│                   React 18 Frontend                    │
│      (Tailwind CSS, Lucide Icons, Vite, Modular UI)    │
└───────────────────────────▲────────────────────────────┘
                            │ HTTP / REST APIs
┌───────────────────────────▼────────────────────────────┐
│                  Flask REST API (Python)               │
│     (Token Auth, CORS, PBKDF2/SHA-256 Hashing, Endpoints)│
└───────────────────────────▲────────────────────────────┘
                            │ State Sync
┌───────────────────────────▼────────────────────────────┐
│              Python Core DSA Engine (In-Memory)        │
│  ├── Graph G(V,E) (Adjacency List)                     │
│  ├── BFS Traversal (Shortest Path & Degree Analysis)   │
│  ├── Prefix Trie (Instant Name & Username Auto-Suggest)│
│  ├── Custom Hash Table (Separate Chaining & Rehashing) │
│  ├── Max-Heap (k-Way Chronological Feed Stream Merge)  │
│  ├── Singly-Linked Queue (FIFO Notifications & BFS)    │
│  ├── LIFO Stack (Action Undo & Rollback Engine)        │
│  └── Jaccard Similarity (Recommendation Engine)        │
└───────────────────────────▲────────────────────────────┘
                            │ Startup Hydration & Real-Time Sync
┌───────────────────────────▼────────────────────────────┐
│                 SQLite Database Persistence            │
│  (Users, Connections, Requests, Posts, Likes, Comments)│
└────────────────────────────────────────────────────────┘
```

---

## 🧠 Data Structures and Algorithms (DSA) Engine

Every major feature in CampusConnect is powered by an independent, zero-dependency, pure Python data structure implementation located in `backend/dsa/`.

### 1. Undirected Graph $G(V, E)$ via Adjacency List (`backend/dsa/graph.py`)
- **Academic Context:** In professional social networks, relationships are symmetric and sparse. An Adjacency Matrix would waste $O(V^2)$ memory for sparse campus graphs. An **Adjacency List** ($O(V + E)$) is strictly employed.
- **Internal Structure:** `dict[int, set[int]]` mapping each `user_id` to its set of adjacent neighbor IDs.
- **Operations & Asymptotics:**
  - `add_vertex(u)`: $O(1)$ Time, $O(1)$ Space
  - `add_edge(u, v)`: Adds symmetric undirected edge ($u \in adj[v], v \in adj[u]$) in $O(1)$ Time
  - `remove_edge(u, v)`: $O(1)$ Time
  - `get_mutual_connections(u, v)`: Computes set intersection $N(u) \cap N(v)$ in $O(\min(\deg(u), \deg(v)))$ Time
  - `jaccard_similarity(u, v)`: $O(\deg(u) + \deg(v))$ Time

### 2. Breadth-First Search (BFS) Traversal (`backend/dsa/bfs.py`)
- **Academic Context:** BFS systematically explores vertices level-by-level using a FIFO queue. For unweighted graphs, BFS guarantees discovery of the shortest connection path without heuristic distortion.
- **Applications:**
  - Shortest connection path between any two students (e.g. `You ➔ Rahul ➔ Priya ➔ Arjun`).
  - Degrees of separation calculation:
    - **1st Degree:** Direct connection (Distance 1)
    - **2nd Degree:** Mutual connection (Distance 2)
    - **3rd Degree:** 3 hops away (Distance 3)
    - **Out of Network:** Distance $> 3$ or disconnected component
  - Educational step-by-step queue execution trace logging for the **Path Finder** visualizer.
- **Complexity:** $O(V + E)$ Time, $O(V)$ Space.

### 3. Prefix Trie (`backend/dsa/trie.py`)
- **Academic Context:** Standard substring queries require scanning all $N$ names ($O(N \cdot M)$). A Trie branches character-by-character, enabling $O(L)$ prefix lookup where $L$ is the prefix query length.
- **Multi-Token Indexing:** Each student is indexed by:
  - Full Name (e.g. `"Rahul Sharma"`)
  - First Name (`"Rahul"`)
  - Last Name (`"Sharma"`)
  - Username (`"rahul_s"`)
- **Complexity:** Insert: $O(L)$, Search Prefix: $O(L + K)$ where $K$ is the number of descendant matches.

### 4. Custom Hash Table (`backend/dsa/hash_table.py`)
- **Academic Context:** Maps arbitrary string keys to user records with $O(1)$ average lookup.
- **Collision Resolution:** Separate chaining with singly-linked `HashEntry` nodes.
- **Polynomial Rolling Hash:**
  $$\text{hash}(s) = \left(\sum_{i=0}^{L-1} s[i] \cdot 31^i\right) \pmod{\text{capacity}}$$
- **Dynamic Rehashing:** Automatically doubles capacity and re-indexes all entries when the load factor $\alpha = \frac{N}{\text{capacity}} \ge 0.75$.
- **Complexity:** Insert, Search, Delete: $O(1)$ Average, $O(N)$ Worst Case. Space: $O(N + M)$.

### 5. Binary Max-Heap & $k$-Way Feed Merging (`backend/dsa/heap.py`)
- **Academic Context:** Rather than running an expensive database query sorting all global posts on every feed refresh, each connection maintains a pre-sorted stream of their own posts.
- **Multi-Way ($k$-Way) Merge:** A custom Max-Heap initialized with the head of each author's stream merges $k$ connection streams into a single unified chronological feed.
- **Complexity:**
  - Build Heap: $O(k)$
  - Extract $M$ feed posts: $O(M \log k)$ Time, where $k$ is number of connections and $M$ is feed limit.

### 6. Singly-Linked FIFO Queue (`backend/dsa/queue.py`)
- **Academic Context:** First-In-First-Out linear structure with distinct `head` (front) and `tail` (rear) pointers.
- **Applications:**
  - BFS vertex frontier queue.
  - Notification dispatch and pending requests ordering.
- **Complexity:** Enqueue: $O(1)$, Dequeue: $O(1)$, Peek: $O(1)$. Space: $O(N)$.

### 7. Custom LIFO Stack & Undo Engine (`backend/dsa/stack.py`)
- **Academic Context:** Last-In-First-Out linear structure with a `top` pointer.
- **Applications:**
  - Action Undo System (`UndoManager`): Whenever a user sends a connection request, publishes a post, deletes a post, or toggles a like, an invertible action payload is pushed to their stack.
  - Clicking "Undo" pops the stack and executes the inverse rollback operation in $O(1)$ time.
- **Complexity:** Push: $O(1)$, Pop: $O(1)$, Peek: $O(1)$. Space: $O(N)$.

### 8. Intelligent Recommendations (Jaccard Similarity + Multi-Factor Scoring)
- **Mathematical Formula:**
  $$J(A, B) = \frac{|N(A) \cap N(B)|}{|N(A) \cup N(B)|}$$
- **Scoring Function:**
  $$\text{Score} = 0.50 \cdot J(A, B) + 0.30 \cdot \text{SkillSim}(A, B) + 0.20 \cdot \text{ProgrammeBonus} + 0.10 \cdot \min(\text{mutuals}, 5)$$
- Top candidates are extracted using our custom Max-Heap priority queue.

---

## 📊 Summary of Asymptotic Complexities

| Data Structure / Algorithm | Module | Key Operations | Time Complexity | Space Complexity |
|---|---|---|---|---|
| **Undirected Graph** | `dsa/graph.py` | Add Edge / Remove Edge | $O(1)$ | $O(V + E)$ |
| **Mutual Connections** | `dsa/graph.py` | Neighborhood Set Intersection | $O(\min(\deg(u), \deg(v)))$ | $O(\min(\deg(u), \deg(v)))$ |
| **Breadth-First Search** | `dsa/bfs.py` | Shortest Path & Degrees | $O(V + E)$ | $O(V)$ |
| **Prefix Trie** | `dsa/trie.py` | Insert / Prefix Match | $O(L)$ / $O(L + K)$ | $O(\Sigma \cdot L \cdot N)$ |
| **Custom Hash Table** | `dsa/hash_table.py` | Get / Put / Remove | $O(1)$ Average | $O(N + M)$ |
| **Max-Heap** | `dsa/heap.py` | Push / Pop / Peek | $O(\log N)$ / $O(1)$ | $O(N)$ |
| **$k$-Way Feed Merge** | `dsa/heap.py` | Merging $k$ user streams | $O(M \log k)$ | $O(k)$ |
| **FIFO Queue** | `dsa/queue.py` | Enqueue / Dequeue | $O(1)$ | $O(N)$ |
| **LIFO Stack (Undo)** | `dsa/stack.py` | Push / Pop / Peek | $O(1)$ | $O(N)$ |

---

## 🚀 Installation and Setup

### Prerequisites
- Python 3.9+
- Node.js 18+ and npm

### 1. Backend Setup & Run
```bash
cd backend

# (Optional) Create virtual environment
python -m venv venv
# On Windows: venv\Scripts\activate
# On Unix: source venv/bin/activate

# Install requirements
pip install -r requirements.txt

# Seed realistic database (12 students, graph edges, posts, comments)
python seed_data.py

# Run Flask REST API
python app.py
```
The backend server starts on `http://127.0.0.1:5000`.

### 2. Frontend Setup & Run
```bash
cd frontend

# Install dependencies
npm install

# Start development server with hot-reload
npm run dev
```
The React frontend starts on `http://localhost:3000`.

*(Alternatively, because the frontend production bundle is built into `frontend/dist`, running `python backend/app.py` directly serves the complete app on `http://127.0.0.1:5000` without needing a second terminal!)*

---

## 🧪 Testing and Verification

Run the automated test suites:

### DSA Unit Tests:
```bash
python backend/tests/test_dsa.py
```
*Validates FIFO queue ordering, LIFO stack rollback, custom hash table dynamic rehashing, graph adjacency operations, mutual connections, Jaccard similarity, BFS shortest path, Trie multi-token search, and Max-Heap invariant.*

### API Integration Tests:
```bash
python backend/tests/test_api.py
```
*Validates user authentication, $k$-way heap feed generation, Trie live student search, BFS path tracing, recommendation ranking, and undo functionality.*

---

## 👥 Demo Accounts (Pre-Seeded)

All demo accounts share the password: **`password123`**

| Student Name | Username | University | Programme / Branch | Connections |
|---|---|---|---|---|
| **Arjun Mehta** | `arjun_mehta` | Stanford University | Computer Science & Eng | 4 |
| **Priya Patel** | `priya_patel` | Stanford University | Computer Science & Eng | 3 |
| **Rahul Sharma** | `rahul_sharma` | UC Berkeley | EECS | 3 |
| **Ananya Deshmukh** | `ananya_deshmukh` | UC Berkeley | Data Science | 2 |
| **Rohan Verma** | `rohan_verma` | MIT | AI & Robotics | 2 |
| **Sanya Kapoor** | `sanya_kapoor` | MIT | Computer Science & Eng | 3 |
| **Aditya Rao** | `aditya_rao` | CMU | Software Engineering | 2 |
| **Meera Nair** | `meera_nair` | CMU | Human-Computer Interaction | 1 |
| **Vikram Singh** | `vikram_singh` | IIT Bombay | Computer Science & Eng | 1 |
| **Tanvi Joshi** | `tanvi_joshi` | IIT Bombay | Computer Science & Eng | 1 |
| **Kavita Reddy** | `kavita_reddy` | Cambridge University | Information Engineering | 2 |
| **Siddharth Sen** | `siddharth_sen` | Cambridge University | Math & Computer Science | 1 |

*Note: Use the **"Switch Demo Student"** button inside the profile menu or demo login buttons to instantly switch between accounts and test multi-student graph interactions!*

---

## 🔍 Interactive DSA Telemetry Inspector
Click the **"DSA Engine"** pill in the top navigation bar at any time to open the live inspector modal. It provides real-time inspection of:
1. Live Graph adjacency list dictionary and density metrics.
2. BFS shortest path state and queue traces.
3. Trie node branching and character index.
4. Hash Table bucket allocations, load factor, and collision counters.
5. Max-Heap post stream pointers.
6. LIFO Stack undo history.
