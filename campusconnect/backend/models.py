"""
Domain Models and In-Memory DSA Engine Synchronization
======================================================
Coordinates persistent storage (SQLite) with the active in-memory
Data Structures and Algorithms engine:
  - Undirected Graph (Adjacency List)
  - Prefix Trie (Student Name & Username Search)
  - Custom Hash Table (User Record Caching & Username Lookup)
  - Max-Heap Post Streams (Chronological k-way Feed Merging)
  - Custom FIFO Queue (Notification Delivery & Pending Requests)
  - Custom Stack (Per-user Action Undo System)
"""

import json
import time
from typing import Dict, List, Any, Optional, Set
from database import get_connection
from dsa.graph import Graph
from dsa.trie import Trie
from dsa.hash_table import CustomHashTable
from dsa.heap import MaxHeap, merge_time_ordered_feeds, rank_recommendations
from dsa.queue import Queue
from dsa.stack import Stack, UndoManager
from dsa.bfs import find_shortest_path, get_connection_degree, compute_network_degrees, BFSResult

# ==========================================
# Core In-Memory DSA State Engines
# ==========================================
NETWORK_GRAPH = Graph()
STUDENT_TRIE = Trie()
# User cache maps both user_id (int) -> user_dict and username (str) -> user_id
USER_CACHE = CustomHashTable(capacity=128)
# Maps user_id -> sorted List[post_dict] (newest first)
USER_POST_STREAMS: Dict[int, List[Dict[str, Any]]] = {}
# Per-user pending notification queues
NOTIFICATION_QUEUES: Dict[int, Queue] = {}
# Global Undo Manager backed by custom LIFO Stack
UNDO_MANAGER = UndoManager()


def parse_json_safely(val: Any, default: Any = None) -> Any:
    """Parses JSON string safely, returning default if invalid or empty."""
    if not val:
        return default if default is not None else []
    if isinstance(val, (dict, list)):
        return val
    try:
        return json.loads(val)
    except Exception:
        return default if default is not None else []


def user_row_to_dict(row) -> Dict[str, Any]:
    """Converts a sqlite3.Row user to an API-friendly dictionary."""
    skills_raw = row["skills"] or ""
    # Support comma-separated or JSON list for skills
    if skills_raw.startswith("["):
        skills_list = parse_json_safely(skills_raw, [])
    else:
        skills_list = [s.strip() for s in skills_raw.split(",") if s.strip()]

    projects_list = parse_json_safely(row["projects"], [])

    return {
        "id": row["id"],
        "username": row["username"],
        "email": row["email"] if "email" in row.keys() and row["email"] else "",
        "full_name": row["full_name"],
        "university": row["university"],
        "programme": row["programme"],
        "academic_year": row["academic_year"],
        "bio": row["bio"] or "",
        "skills": skills_list,
        "projects": projects_list,
        "profile_picture": row["profile_picture"] or f"https://api.dicebear.com/7.x/avataaars/svg?seed={row['username']}",
        "created_at": row["created_at"]
    }


def reconstruct_dsa_from_db() -> None:
    """
    Called at server startup to hydrate all in-memory Python data structures
    from the persistent SQLite database.
    """
    global NETWORK_GRAPH, STUDENT_TRIE, USER_CACHE, USER_POST_STREAMS, NOTIFICATION_QUEUES, UNDO_MANAGER

    print("[DSA Engine] Starting in-memory reconstruction from SQLite...")
    start_time = time.time()

    NETWORK_GRAPH.clear()
    STUDENT_TRIE.clear()
    USER_POST_STREAMS.clear()
    NOTIFICATION_QUEUES.clear()

    conn = get_connection()
    cursor = conn.cursor()

    # 1. Load all Users into Hash Table and Trie, and add vertices to Graph
    cursor.execute("SELECT * FROM users")
    user_rows = cursor.fetchall()
    for row in user_rows:
        user_dict = user_row_to_dict(row)
        u_id = user_dict["id"]
        username = user_dict["username"]

        # Cache in CustomHashTable
        USER_CACHE.put(u_id, user_dict)
        USER_CACHE.put(f"user:{username}", u_id)
        if user_dict.get("email"):
            USER_CACHE.put(f"email:{user_dict['email'].lower()}", u_id)

        # Index in Custom Trie
        STUDENT_TRIE.index_user(u_id, user_dict["full_name"], username)

        # Add Vertex to Graph
        NETWORK_GRAPH.add_vertex(u_id)

        # Initialize empty post stream and notification queue
        USER_POST_STREAMS[u_id] = []
        NOTIFICATION_QUEUES[u_id] = Queue()

    print(f"[DSA Engine] Indexed {len(user_rows)} users into Hash Table, Trie, and Graph vertices.")

    # 2. Load all Connections into Graph Adjacency List
    cursor.execute("SELECT user1_id, user2_id FROM connections")
    conn_rows = cursor.fetchall()
    for row in conn_rows:
        NETWORK_GRAPH.add_edge(row["user1_id"], row["user2_id"])

    print(f"[DSA Engine] Loaded {len(conn_rows)} connections into Graph (E={NETWORK_GRAPH.num_edges()}).")

    # 3. Load all Posts into chronological user post streams for k-way heap merging
    cursor.execute("""
        SELECT p.*, u.full_name, u.username, u.profile_picture, u.university, u.programme,
               (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as likes_count,
               (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comments_count
        FROM posts p
        JOIN users u ON p.user_id = u.id
        ORDER BY p.timestamp_score DESC
    """)
    post_rows = cursor.fetchall()
    for row in post_rows:
        p_dict = {
            "id": row["id"],
            "user_id": row["user_id"],
            "content": row["content"],
            "image_url": row["image_url"] or "",
            "tags": [t.strip() for t in (row["tags"] or "").split(",") if t.strip()],
            "timestamp_score": row["timestamp_score"],
            "created_at": row["created_at"],
            "author": {
                "id": row["user_id"],
                "full_name": row["full_name"],
                "username": row["username"],
                "profile_picture": row["profile_picture"] or f"https://api.dicebear.com/7.x/avataaars/svg?seed={row['username']}",
                "university": row["university"],
                "programme": row["programme"]
            },
            "likes_count": row["likes_count"],
            "comments_count": row["comments_count"]
        }
        u_id = row["user_id"]
        if u_id not in USER_POST_STREAMS:
            USER_POST_STREAMS[u_id] = []
        USER_POST_STREAMS[u_id].append(p_dict)

    # 4. Load unread notifications into notification queues
    cursor.execute("SELECT * FROM notifications WHERE is_read = 0 ORDER BY created_at ASC")
    notif_rows = cursor.fetchall()
    for row in notif_rows:
        u_id = row["user_id"]
        if u_id in NOTIFICATION_QUEUES:
            NOTIFICATION_QUEUES[u_id].enqueue(dict(row))

    conn.close()
    elapsed = (time.time() - start_time) * 1000
    print(f"[DSA Engine] In-memory reconstruction complete in {elapsed:.2f}ms.")


def sync_new_user(user_dict: Dict[str, Any]) -> None:
    """Updates in-memory data structures after a new student signs up."""
    u_id = user_dict["id"]
    username = user_dict["username"]
    USER_CACHE.put(u_id, user_dict)
    USER_CACHE.put(f"user:{username}", u_id)
    if user_dict.get("email"):
        USER_CACHE.put(f"email:{user_dict['email'].lower()}", u_id)
    STUDENT_TRIE.index_user(u_id, user_dict["full_name"], username)
    NETWORK_GRAPH.add_vertex(u_id)
    USER_POST_STREAMS[u_id] = []
    NOTIFICATION_QUEUES[u_id] = Queue()


def sync_user_update(user_dict: Dict[str, Any]) -> None:
    """Updates in-memory data structures when a student edits their profile."""
    u_id = user_dict["id"]
    USER_CACHE.put(u_id, user_dict)
    if user_dict.get("email"):
        USER_CACHE.put(f"email:{user_dict['email'].lower()}", u_id)
    STUDENT_TRIE.index_user(u_id, user_dict["full_name"], user_dict["username"])
    for post in USER_POST_STREAMS.get(u_id, []):
        if "author" in post:
            post["author"]["full_name"] = user_dict["full_name"]
            post["author"]["profile_picture"] = user_dict["profile_picture"]
            post["author"]["university"] = user_dict["university"]
            post["author"]["programme"] = user_dict["programme"]


def sync_add_connection(u: int, v: int) -> None:
    """Synchronizes accepted connection into the Graph adjacency list."""
    NETWORK_GRAPH.add_edge(u, v)


def sync_remove_connection(u: int, v: int) -> None:
    """Synchronizes removed connection from the Graph adjacency list."""
    NETWORK_GRAPH.remove_edge(u, v)


def sync_add_post(post_dict: Dict[str, Any]) -> None:
    """Inserts a new post at the top of the author's sorted post stream."""
    u_id = post_dict["user_id"]
    if u_id not in USER_POST_STREAMS:
        USER_POST_STREAMS[u_id] = []
    USER_POST_STREAMS[u_id].insert(0, post_dict)


def sync_delete_post(post_id: int, user_id: int) -> None:
    """Removes a deleted post from the author's stream."""
    if user_id in USER_POST_STREAMS:
        USER_POST_STREAMS[user_id] = [p for p in USER_POST_STREAMS[user_id] if p["id"] != post_id]


def get_recommendations_for_user(current_user_id: int, limit: int = 8) -> List[Dict[str, Any]]:
    """
    Intelligent Recommendation System (People You May Know):
      1. Candidate Generation: Students not yet connected and not pending.
      2. Scoring Engine:
         - Graph Jaccard Similarity: J(A, B) = |N(A) ∩ N(B)| / |N(A) ∪ N(B)|
         - Skill Overlap (Set Jaccard)
         - Academic Programme Match (+0.25 bonus)
      3. Priority Queue Ranking: Uses custom MaxHeap to extract top candidates.
    """
    current_user = USER_CACHE.get(current_user_id)
    if not current_user:
        return []

    # Get user's existing connections and pending request recipients
    existing_connections = NETWORK_GRAPH.get_neighbors(current_user_id)

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT receiver_id FROM connection_requests 
        WHERE sender_id = ? AND status = 'pending'
    """, (current_user_id,))
    pending_sent = {row["receiver_id"] for row in cursor.fetchall()}

    cursor.execute("""
        SELECT sender_id FROM connection_requests 
        WHERE receiver_id = ? AND status = 'pending'
    """, (current_user_id,))
    pending_received = {row["sender_id"] for row in cursor.fetchall()}
    conn.close()

    excluded = existing_connections.union(pending_sent).union(pending_received).union({current_user_id})

    user_skills = set(s.lower() for s in current_user.get("skills", []))
    user_programme = (current_user.get("programme") or "").lower()

    candidates = []
    for other_id in NETWORK_GRAPH.get_all_vertices():
        if other_id in excluded:
            continue

        other_user = USER_CACHE.get(other_id)
        if not other_user:
            continue

        # 1. Graph Jaccard Similarity
        jaccard_sim = NETWORK_GRAPH.jaccard_similarity(current_user_id, other_id)
        mutual_ids = NETWORK_GRAPH.get_mutual_connections(current_user_id, other_id)
        mutual_count = len(mutual_ids)

        # 2. Skill Jaccard Similarity
        other_skills = set(s.lower() for s in other_user.get("skills", []))
        if user_skills or other_skills:
            skill_union = user_skills.union(other_skills)
            skill_intersection = user_skills.intersection(other_skills)
            skill_sim = len(skill_intersection) / len(skill_union) if skill_union else 0.0
        else:
            skill_sim = 0.0

        # 3. Programme & University Affinity
        programme_match = 1.0 if (other_user.get("programme") or "").lower() == user_programme else 0.0

        # Composite Recommendation Score (0.0 - 1.0+)
        # Emphasizes mutual connections heavily, followed by skills and academic branch
        score = (0.50 * jaccard_sim) + (0.30 * skill_sim) + (0.20 * programme_match)
        if mutual_count > 0:
            score += 0.1 * min(mutual_count, 5)

        # Reason formulation
        reasons = []
        if mutual_count > 0:
            mutual_names = [USER_CACHE.get(m)["full_name"].split()[0] for m in list(mutual_ids)[:2] if USER_CACHE.get(m)]
            if len(mutual_names) == 1:
                reasons.append(f"{mutual_count} mutual connection ({mutual_names[0]})")
            else:
                reasons.append(f"{mutual_count} mutual connections including {', '.join(mutual_names)}")
        if programme_match > 0:
            reasons.append(f"Also studying {other_user.get('programme')}")
        if skill_sim > 0.1:
            common_skills = list(user_skills.intersection(other_skills))[:2]
            reasons.append(f"Shared skills: {', '.join(common_skills)}")

        if not reasons:
            reasons.append(f"Student at {other_user.get('university')}")

        # Mutual user objects for UI preview
        mutual_users_preview = []
        for m_id in list(mutual_ids)[:3]:
            m_user = USER_CACHE.get(m_id)
            if m_user:
                mutual_users_preview.append({
                    "id": m_user["id"],
                    "full_name": m_user["full_name"],
                    "profile_picture": m_user["profile_picture"]
                })

        candidates.append({
            "user": other_user,
            "score": round(score, 3),
            "jaccard_similarity": round(jaccard_sim, 3),
            "mutual_count": mutual_count,
            "mutual_preview": mutual_users_preview,
            "reason": " • ".join(reasons)
        })

    # Rank using custom MaxHeap
    return rank_recommendations(candidates, top_k=limit)
