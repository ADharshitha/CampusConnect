"""
Realistic Seed Data Generator for CampusConnect
===============================================
Seeds at least 12 interconnected university students, accepted connections,
pending requests, technical posts, likes, comments, and notifications.
Password for all demo accounts is 'password123'.
"""

import time
import json
from database import init_db, get_connection
from authentication import hash_password

STUDENTS_DATA = [
    {
        "username": "arjun_mehta",
        "full_name": "Arjun Mehta",
        "university": "Stanford University",
        "programme": "Computer Science & Engineering",
        "academic_year": "3rd Year",
        "bio": "Passionate about Distributed Systems, Graph Theory, and High-Performance Backend Architecture. Building next-gen campus networks.",
        "skills": ["Python", "C++", "Distributed Systems", "Graph Algorithms", "Docker", "PostgreSQL"],
        "projects": [
            {"title": "CampusConnect Engine", "description": "Graph-based social networking engine using Adjacency Lists and BFS.", "link": "https://github.com/campusconnect/engine"},
            {"title": "Raft Consensus Visualizer", "description": "Interactive web simulation of leader election in distributed state machines.", "link": "https://github.com/arjun/raft-vis"}
        ],
        "profile_picture": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80"
    },
    {
        "username": "priya_patel",
        "full_name": "Priya Patel",
        "university": "Stanford University",
        "programme": "Computer Science & Engineering",
        "academic_year": "3rd Year",
        "bio": "AI & Deep Learning Researcher. Interested in Graph Neural Networks, Large Language Models, and algorithmic fairness.",
        "skills": ["Python", "PyTorch", "Graph Neural Networks", "Transformers", "React", "FastAPI"],
        "projects": [
            {"title": "GNN Molecular Property Predictor", "description": "Graph convolutional networks for chemical compound property forecasting.", "link": "https://github.com/priya/gnn-molecules"},
            {"title": "EduChatbot", "description": "Retrieval-Augmented Generation tutor for undergraduate algorithms coursework.", "link": "https://github.com/priya/educhat"}
        ],
        "profile_picture": "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&auto=format&fit=crop&q=80"
    },
    {
        "username": "rahul_sharma",
        "full_name": "Rahul Sharma",
        "university": "UC Berkeley",
        "programme": "Electrical Engineering & Computer Science",
        "academic_year": "4th Year",
        "bio": "Full-stack engineer and competitive programmer. Candidate Master on Codeforces. Loves building snappy web experiences.",
        "skills": ["TypeScript", "React", "Node.js", "C++", "Competitive Programming", "Tailwind CSS"],
        "projects": [
            {"title": "AlgoBench", "description": "Online code execution engine benchmarking asymptotic time and memory consumption.", "link": "https://github.com/rahul/algobench"},
            {"title": "DevPort", "description": "Automated portfolio generator for university computer science graduates.", "link": "https://github.com/rahul/devport"}
        ],
        "profile_picture": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80"
    },
    {
        "username": "ananya_deshmukh",
        "full_name": "Ananya Deshmukh",
        "university": "UC Berkeley",
        "programme": "Data Science",
        "academic_year": "2nd Year",
        "bio": "Data Scientist exploring spatial network analysis and recommendation algorithms. Curious learner and open source contributor.",
        "skills": ["Python", "Data Science", "Pandas", "Scikit-Learn", "SQL", "Tableau"],
        "projects": [
            {"title": "Urban Transit Flow Analyzer", "description": "Network centrality and bottleneck detection in metropolitan transit graphs.", "link": "https://github.com/ananya/transit-net"}
        ],
        "profile_picture": "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&auto=format&fit=crop&q=80"
    },
    {
        "username": "rohan_verma",
        "full_name": "Rohan Verma",
        "university": "MIT",
        "programme": "Artificial Intelligence & Robotics",
        "academic_year": "4th Year",
        "bio": "Robotics perception researcher working on SLAM, path planning (A*, Dijkstra) and autonomous micro-aerial vehicles.",
        "skills": ["C++", "ROS2", "Robotics", "Path Planning", "Computer Vision", "Linux"],
        "projects": [
            {"title": "Autonomous Drone Path Planner", "description": "Real-time 3D trajectory generation using minimum jerk splines.", "link": "https://github.com/rohan/drone-nav"}
        ],
        "profile_picture": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80"
    },
    {
        "username": "sanya_kapoor",
        "full_name": "Sanya Kapoor",
        "university": "MIT",
        "programme": "Computer Science & Engineering",
        "academic_year": "3rd Year",
        "bio": "Cloud Native DevSecOps enthusiast. Kubernetes community organizer. Passionate about microservices architecture.",
        "skills": ["Go", "Kubernetes", "Cloud Computing", "AWS", "Docker", "DevOps"],
        "projects": [
            {"title": "KubeAutoScaler", "description": "Custom Kubernetes horizontal pod autoscaler based on predictive traffic queues.", "link": "https://github.com/sanya/kube-scaler"}
        ],
        "profile_picture": "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&auto=format&fit=crop&q=80"
    },
    {
        "username": "aditya_rao",
        "full_name": "Aditya Rao",
        "university": "CMU",
        "programme": "Software Engineering",
        "academic_year": "2nd Year",
        "bio": "Building reliable distributed databases. Rust hacker and low-level systems optimizer.",
        "skills": ["Rust", "C", "Database Internals", "B-Trees", "LSM-Trees", "Linux Kernel"],
        "projects": [
            {"title": "MiniKV Storage Engine", "description": "Embedded key-value storage engine using Log-Structured Merge-Trees.", "link": "https://github.com/aditya/minikv"}
        ],
        "profile_picture": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&auto=format&fit=crop&q=80"
    },
    {
        "username": "meera_nair",
        "full_name": "Meera Nair",
        "university": "CMU",
        "programme": "Human-Computer Interaction",
        "academic_year": "3rd Year",
        "bio": "UI/UX Designer and frontend developer. Crafting accessible, delightful digital products with empathy.",
        "skills": ["UI/UX Design", "Figma", "React", "Design Systems", "CSS3", "User Research"],
        "projects": [
            {"title": "Accessible Design System", "description": "WCAG AAA compliant component library built with Tailwind and React.", "link": "https://github.com/meera/accessible-ui"}
        ],
        "profile_picture": "https://images.unsplash.com/photo-1534751516642-a171edd2521d?w=400&auto=format&fit=crop&q=80"
    },
    {
        "username": "vikram_singh",
        "full_name": "Vikram Singh",
        "university": "IIT Bombay",
        "programme": "Computer Science & Engineering",
        "academic_year": "4th Year",
        "bio": "Cryptographic protocols, zero-knowledge proofs, and secure multiparty computation.",
        "skills": ["Cryptography", "Python", "Rust", "Zero Knowledge Proofs", "Mathematics"],
        "projects": [
            {"title": "ZK-Identity Verifier", "description": "Privacy-preserving identity authentication for campus examinations.", "link": "https://github.com/vikram/zk-id"}
        ],
        "profile_picture": "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&auto=format&fit=crop&q=80"
    },
    {
        "username": "tanvi_joshi",
        "full_name": "Tanvi Joshi",
        "university": "IIT Bombay",
        "programme": "Computer Science & Engineering",
        "academic_year": "1st Year",
        "bio": "Freshman enthusiastic about coding contests, web fundamentals, and open source development.",
        "skills": ["Python", "JavaScript", "HTML5", "Git", "Algorithms"],
        "projects": [
            {"title": "Campus Event Tracker", "description": "Real-time calendar tracking departmental club hackathons and workshops.", "link": "https://github.com/tanvi/event-tracker"}
        ],
        "profile_picture": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80"
    },
    {
        "username": "kavita_reddy",
        "full_name": "Kavita Reddy",
        "university": "Cambridge University",
        "programme": "Information Engineering",
        "academic_year": "3rd Year",
        "bio": "Natural Language Processing, Information Retrieval, and Knowledge Graphs.",
        "skills": ["Python", "NLP", "Information Retrieval", "Knowledge Graphs", "Elasticsearch"],
        "projects": [
            {"title": "Academic Citation Graph", "description": "PageRank-based ranking and clustering of peer-reviewed computer science literature.", "link": "https://github.com/kavita/citation-graph"}
        ],
        "profile_picture": "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&auto=format&fit=crop&q=80"
    },
    {
        "username": "siddharth_sen",
        "full_name": "Siddharth Sen",
        "university": "Cambridge University",
        "programme": "Mathematics & Computer Science",
        "academic_year": "2nd Year",
        "bio": "Theoretical computer science, randomized algorithms, and graph coloring problems.",
        "skills": ["Discrete Math", "Python", "Combinatorics", "Algorithms", "LaTeX"],
        "projects": [
            {"title": "Graph Coloring Solver", "description": "Exact and heuristic solvers for chromatic index computation.", "link": "https://github.com/siddharth/graph-color"}
        ],
        "profile_picture": "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=400&auto=format&fit=crop&q=80"
    }
]

# Undirected Graph Edges (Connections):
# 1 (Arjun) <-> 2 (Priya)
# 1 (Arjun) <-> 3 (Rahul)
# 2 (Priya) <-> 3 (Rahul)   -> Arjun, Priya, Rahul form a 3-clique with high mutuals
# 3 (Rahul) <-> 4 (Ananya)  -> Arjun to Ananya is 2nd degree via Rahul
# 4 (Ananya) <-> 5 (Rohan)
# 5 (Rohan) <-> 6 (Sanya)
# 6 (Sanya) <-> 7 (Aditya)  -> Arjun to Aditya is 4th degree!
# 7 (Aditya) <-> 8 (Meera)
# 9 (Vikram) <-> 10 (Tanvi) -> Separate cluster
# 11 (Kavita) <-> 12 (Siddharth) -> Separate cluster
CONNECTION_PAIRS = [
    ("arjun_mehta", "priya_patel"),
    ("arjun_mehta", "rahul_sharma"),
    ("priya_patel", "rahul_sharma"),
    ("rahul_sharma", "ananya_deshmukh"),
    ("ananya_deshmukh", "rohan_verma"),
    ("rohan_verma", "sanya_kapoor"),
    ("sanya_kapoor", "aditya_rao"),
    ("aditya_rao", "meera_nair"),
    ("priya_patel", "sanya_kapoor"),
    ("vikram_singh", "tanvi_joshi"),
    ("kavita_reddy", "siddharth_sen"),
    ("arjun_mehta", "kavita_reddy")
]

PENDING_REQUESTS = [
    ("rohan_verma", "arjun_mehta"),
    ("tanvi_joshi", "arjun_mehta"),
    ("arjun_mehta", "meera_nair"),
    ("ananya_deshmukh", "priya_patel")
]

SAMPLE_POSTS = [
    {
        "username": "arjun_mehta",
        "content": "Excited to unveil CampusConnect! 🚀 Designed an undirected graph engine using adjacency lists and BFS for shortest path discovery. Real social graphs scale elegantly when you structure relationships around pure graph theory. What are your favorite graph algorithms?",
        "tags": "GraphTheory, DSA, Algorithms, Python",
        "image_url": "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80",
        "time_offset": 3600 * 2
    },
    {
        "username": "priya_patel",
        "content": "Deep diving into Graph Neural Networks (GNNs) today! Message passing between adjacent vertices in social graphs allows embeddings to capture both local neighbor features and broader community clusters. Amazing synergy between DSA and modern Deep Learning! 🧠✨",
        "tags": "AI, GNN, MachineLearning, GraphTheory",
        "image_url": "https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=800&auto=format&fit=crop&q=80",
        "time_offset": 3600 * 5
    },
    {
        "username": "rahul_sharma",
        "content": "Why Trie data structures are superior for search bars: Instead of scanning every string in O(N * M), a Trie navigates prefix branches in O(L) where L is prefix length! Implemented live suggestions on CampusConnect with zero lag. Clean, fast, and deterministic.",
        "tags": "DataStructures, Trie, Search, WebDev",
        "image_url": "",
        "time_offset": 3600 * 8
    },
    {
        "username": "ananya_deshmukh",
        "content": "Analyzing student collaboration networks using Jaccard Similarity index: |N(A) ∩ N(B)| / |N(A) ∪ N(B)|. It's fascinating how high neighborhood overlap accurately predicts shared academic interests and technical synergy!",
        "tags": "DataScience, Recommendations, Analytics",
        "image_url": "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80",
        "time_offset": 3600 * 12
    },
    {
        "username": "sanya_kapoor",
        "content": "Just deployed our university hackathon microservices to Kubernetes! Used custom Prometheus metrics to trigger horizontal pod autoscaling before peak submission traffic. Zero downtime achieved! ☁️☸️",
        "tags": "DevOps, Kubernetes, Cloud, Microservices",
        "image_url": "",
        "time_offset": 3600 * 18
    },
    {
        "username": "aditya_rao",
        "content": "Rebuilt our key-value cache engine in Rust with memory-mapped files and a custom Log-Structured Merge (LSM) tree. P99 write latencies dropped under 400 microseconds! Systems programming never gets boring.",
        "tags": "Rust, DatabaseInternals, Performance",
        "image_url": "https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80",
        "time_offset": 3600 * 24
    }
]


def seed_database():
    """Initializes tables and seeds test dataset."""
    init_db()
    conn = get_connection()
    cursor = conn.cursor()

    # Clear existing data
    cursor.execute("DELETE FROM undo_logs")
    cursor.execute("DELETE FROM notifications")
    cursor.execute("DELETE FROM comments")
    cursor.execute("DELETE FROM likes")
    cursor.execute("DELETE FROM posts")
    cursor.execute("DELETE FROM connections")
    cursor.execute("DELETE FROM connection_requests")
    cursor.execute("DELETE FROM users")
    try:
        cursor.execute("DELETE FROM sqlite_sequence")
    except Exception:
        pass

    default_hash, default_salt = hash_password("password123")
    base_time = int(time.time())

    print("[Seeder] Inserting 12 comprehensive student profiles...")
    username_to_id = {}
    for student in STUDENTS_DATA:
        student_email = student.get("email") or f"{student['username']}@gmail.com"
        cursor.execute("""
            INSERT INTO users (username, email, password_hash, salt, full_name, university, programme, academic_year, bio, skills, projects, profile_picture)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            student["username"],
            student_email,
            default_hash,
            default_salt,
            student["full_name"],
            student["university"],
            student["programme"],
            student["academic_year"],
            student["bio"],
            ", ".join(student["skills"]),
            json.dumps(student["projects"]),
            student["profile_picture"]
        ))
        username_to_id[student["username"]] = cursor.lastrowid

    print("[Seeder] Creating interconnected social network graph edges...")
    for u1_name, u2_name in CONNECTION_PAIRS:
        u1 = username_to_id[u1_name]
        u2 = username_to_id[u2_name]
        a, b = min(u1, u2), max(u1, u2)
        cursor.execute("INSERT INTO connections (user1_id, user2_id) VALUES (?, ?)", (a, b))

    print("[Seeder] Inserting pending connection requests...")
    for sender_name, receiver_name in PENDING_REQUESTS:
        sender_id = username_to_id[sender_name]
        receiver_id = username_to_id[receiver_name]
        cursor.execute("""
            INSERT INTO connection_requests (sender_id, receiver_id, status)
            VALUES (?, ?, 'pending')
        """, (sender_id, receiver_id))

    print("[Seeder] Publishing technical posts into the feed...")
    post_ids = []
    for post in SAMPLE_POSTS:
        uid = username_to_id[post["username"]]
        post_timestamp_score = base_time - post["time_offset"]
        cursor.execute("""
            INSERT INTO posts (user_id, content, image_url, tags, timestamp_score, created_at)
            VALUES (?, ?, ?, ?, ?, datetime(?, 'unixepoch'))
        """, (
            uid,
            post["content"],
            post["image_url"],
            post["tags"],
            post_timestamp_score,
            post_timestamp_score
        ))
        post_ids.append(cursor.lastrowid)

    # Add sample likes using dynamic IDs
    arjun_id = username_to_id["arjun_mehta"]
    priya_id = username_to_id["priya_patel"]
    rahul_id = username_to_id["rahul_sharma"]
    ananya_id = username_to_id["ananya_deshmukh"]

    if len(post_ids) >= 3:
        cursor.execute("INSERT INTO likes (user_id, post_id) VALUES (?, ?)", (priya_id, post_ids[0]))
        cursor.execute("INSERT INTO likes (user_id, post_id) VALUES (?, ?)", (rahul_id, post_ids[0]))
        cursor.execute("INSERT INTO likes (user_id, post_id) VALUES (?, ?)", (ananya_id, post_ids[0]))
        cursor.execute("INSERT INTO likes (user_id, post_id) VALUES (?, ?)", (arjun_id, post_ids[1]))
        cursor.execute("INSERT INTO likes (user_id, post_id) VALUES (?, ?)", (rahul_id, post_ids[1]))
        cursor.execute("INSERT INTO likes (user_id, post_id) VALUES (?, ?)", (arjun_id, post_ids[2]))

        # Add sample comments
        cursor.execute("""
            INSERT INTO comments (user_id, post_id, content) VALUES 
            (?, ?, 'Incredible work on the graph engine! The visual path finder is super intuitive.'),
            (?, ?, 'Adjacency list is definitely the optimal choice for social networks given graph sparsity!'),
            (?, ?, 'Great explanation Priya! GNNs with message passing are revolutionizing link prediction.')
        """, (priya_id, post_ids[0], rahul_id, post_ids[0], arjun_id, post_ids[1]))

    # Add initial notifications
    rohan_id = username_to_id["rohan_verma"]
    tanvi_id = username_to_id["tanvi_joshi"]
    cursor.execute("""
        INSERT INTO notifications (user_id, sender_id, type, message, is_read) VALUES
        (?, ?, 'connection_request', 'Rohan Verma sent you a connection request.', 0),
        (?, ?, 'connection_request', 'Tanvi Joshi sent you a connection request.', 0),
        (?, ?, 'like', 'Priya Patel liked your post on CampusConnect Graph Engine.', 0),
        (?, ?, 'comment', 'Priya Patel commented on your post: "Incredible work on the graph engine!"', 0)
    """, (arjun_id, rohan_id, arjun_id, tanvi_id, arjun_id, priya_id, arjun_id, priya_id))

    conn.commit()
    conn.close()
    print("[Seeder] Database seeding successfully completed with 12 students, 12 graph edges, posts, likes, comments & notifications!")


if __name__ == "__main__":
    seed_database()
