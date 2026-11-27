"""
CampusConnect Backend Application
=================================
Flask REST API connecting React Frontend, Python DSA Engine, and SQLite Storage.
All endpoints adhere to REST conventions with comprehensive error handling,
validation, CORS support, and automatic synchronization between persistent SQLite
and in-memory Data Structures (Graph, Trie, Hash Table, Heap, Queue, Stack).
"""

import os
import re
import secrets
import time
import json
from flask import Flask, request, jsonify, send_from_directory
from werkzeug.utils import secure_filename
from database import init_db, get_connection
from authentication import (
    hash_password, verify_password, create_session,
    revoke_session, require_auth, get_auth_token_from_request
)
import models
from dsa.bfs import find_shortest_path, get_connection_degree
from dsa.heap import merge_time_ordered_feeds

app = Flask(__name__, static_folder="../uploads")
app.config['SECRET_KEY'] = 'campusconnect-super-secret-academic-key'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16 MB max upload

FRONTEND_DIST = os.path.abspath(os.path.join(os.path.dirname(__file__), "../frontend/dist"))
UPLOADS_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../uploads"))
os.makedirs(UPLOADS_DIR, exist_ok=True)
ALLOWED_IMAGE_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}

# -------------------------------------------------------------
# CORS Middleware (Universal Cross-Origin Resource Sharing)
# -------------------------------------------------------------
@app.after_request
def add_cors_headers(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, X-Session-Token'
    return response


@app.route('/')
def serve_index():
    """Serves the production built React single-page app."""
    return send_from_directory(FRONTEND_DIST, 'index.html')


@app.route('/assets/<path:filename>')
def serve_assets(filename):
    """Serves compiled JS/CSS static assets with proper MIME types."""
    return send_from_directory(os.path.join(FRONTEND_DIST, 'assets'), filename)


@app.route('/uploads/<path:filename>')
def serve_uploaded_file(filename):
    """Serves user-uploaded profile and post images."""
    return send_from_directory(UPLOADS_DIR, filename)


@app.route('/api/upload', methods=['POST'])
@require_auth
def upload_image():
    """Uploads an image file directly from the user's device for profile or post photos."""
    if 'file' not in request.files:
        return jsonify({"error": "No image file provided."}), 400

    file = request.files['file']
    if not file or not file.filename:
        return jsonify({"error": "Please select an image file."}), 400

    safe_name = secure_filename(file.filename)
    if '.' not in safe_name:
        return jsonify({"error": "Invalid image file extension."}), 400

    ext = safe_name.rsplit('.', 1)[1].lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        return jsonify({"error": "Unsupported image format. Use PNG, JPG, JPEG, GIF, or WEBP."}), 400

    current_id = request.current_user["id"]
    unique_name = f"user_{current_id}_{secrets.token_hex(8)}.{ext}"
    save_path = os.path.join(UPLOADS_DIR, unique_name)
    file.save(save_path)

    return jsonify({
        "message": "Image uploaded successfully!",
        "url": f"/uploads/{unique_name}"
    }), 201


@app.route('/<path:path>')
def serve_static_fallback(path):
    """Serves other static files from frontend/dist or falls back to index.html for client routing."""
    if path.startswith('api/'):
        return jsonify({"error": "API route not found"}), 404

    target = os.path.join(FRONTEND_DIST, path)
    if os.path.exists(target) and os.path.isfile(target):
        return send_from_directory(FRONTEND_DIST, path)
    return send_from_directory(FRONTEND_DIST, 'index.html')


# =============================================================
# Helper Methods
# =============================================================
def get_user_connection_status(current_user_id: int, target_user_id: int) -> str:
    """
    Returns connection status between two students:
      - 'self': Same user
      - 'connected': 1st degree connected
      - 'pending_sent': Current user sent request
      - 'pending_received': Target user sent request to current user
      - 'none': Not connected
    """
    if current_user_id == target_user_id:
        return 'self'

    if models.NETWORK_GRAPH.has_edge(current_user_id, target_user_id):
        return 'connected'

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT sender_id, receiver_id FROM connection_requests
        WHERE status = 'pending' AND (
            (sender_id = ? AND receiver_id = ?) OR
            (sender_id = ? AND receiver_id = ?)
        )
    """, (current_user_id, target_user_id, target_user_id, current_user_id))
    row = cursor.fetchone()
    conn.close()

    if row:
        if row["sender_id"] == current_user_id:
            return 'pending_sent'
        else:
            return 'pending_received'

    return 'none'


def enrich_user_profile(user_dict: dict, current_user_id: Optional[int] = None) -> dict:
    """Enriches user dictionary with connection count, post count, and relationship info."""
    u_id = user_dict["id"]
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT COUNT(*) as post_count FROM posts WHERE user_id = ?", (u_id,))
    post_count = cursor.fetchone()["post_count"]
    conn.close()

    connections_count = models.NETWORK_GRAPH.get_degree(u_id)

    enriched = dict(user_dict)
    enriched["connections_count"] = connections_count
    enriched["posts_count"] = post_count

    if current_user_id and current_user_id != u_id:
        degree = get_connection_degree(models.NETWORK_GRAPH, current_user_id, u_id)
        mutual_ids = models.NETWORK_GRAPH.get_mutual_connections(current_user_id, u_id)
        enriched["connection_degree"] = degree
        enriched["mutual_count"] = len(mutual_ids)
        enriched["connection_status"] = get_user_connection_status(current_user_id, u_id)

        # Mutual friends preview
        mutual_users = []
        for m_id in list(mutual_ids)[:4]:
            m_user = models.USER_CACHE.get(m_id)
            if m_user:
                mutual_users.append({
                    "id": m_user["id"],
                    "full_name": m_user["full_name"],
                    "profile_picture": m_user["profile_picture"]
                })
        enriched["mutual_connections"] = mutual_users
    else:
        enriched["connection_degree"] = 0
        enriched["mutual_count"] = 0
        enriched["connection_status"] = 'self' if current_user_id == u_id else 'none'
        enriched["mutual_connections"] = []

    return enriched


# =============================================================
# 1. AUTHENTICATION ENDPOINTS
# =============================================================
@app.route('/api/auth/register', methods=['POST'])
def register():
    """
    Registers a new student.
    Enforces password hashing with PBKDF2/SHA-256 and salt.
    Prevents duplicate usernames and emails.
    """
    data = request.get_json() or {}
    full_name = (data.get('full_name') or '').strip()
    username = (data.get('username') or '').strip().lower()
    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''
    confirm_password = data.get('confirm_password') or ''
    university = (data.get('university') or 'University').strip()
    programme = (data.get('programme') or 'Computer Science').strip()
    academic_year = (data.get('academic_year') or '1st Year').strip()
    bio = (data.get('bio') or '').strip()
    skills = data.get('skills') or []

    # Validation
    if not full_name:
        return jsonify({"error": "Full name is required."}), 400
    if not username:
        return jsonify({"error": "Username is required."}), 400
    if len(username) < 3:
        return jsonify({"error": "Username must be at least 3 characters long."}), 400
    if email and not re.match(r'^[^@\s]+@gmail\.com$', email):
        return jsonify({"error": "Please enter a valid Gmail address (@gmail.com)."}), 400
    if not password:
        return jsonify({"error": "Password is required."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters long."}), 400
    if password != confirm_password:
        return jsonify({"error": "Passwords do not match."}), 400

    # Fast O(1) duplicate check via Hash Table
    if models.USER_CACHE.contains(f"user:{username}"):
        return jsonify({"error": "Username is already taken. Please choose another."}), 400
    if email and models.USER_CACHE.contains(f"email:{email}"):
        return jsonify({"error": "An account with this Gmail already exists. Please login instead."}), 400

    pwd_hash, salt = hash_password(password)
    profile_pic = f"https://api.dicebear.com/7.x/avataaars/svg?seed={username}"

    skills_str = json.dumps(skills) if isinstance(skills, list) else str(skills)

    conn = get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("""
            INSERT INTO users (username, email, password_hash, salt, full_name, university, programme, academic_year, bio, skills, profile_picture)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (username, email, pwd_hash, salt, full_name, university, programme, academic_year, bio, skills_str, profile_pic))
        new_id = cursor.lastrowid
        conn.commit()
    except Exception as e:
        conn.close()
        return jsonify({"error": f"Failed to register user: {str(e)}"}), 500

    # Fetch inserted user
    cursor.execute("SELECT * FROM users WHERE id = ?", (new_id,))
    row = cursor.fetchone()
    conn.close()

    user_dict = models.user_row_to_dict(row)
    # Synchronize into in-memory DSA engines (Trie, Graph, Hash Table)
    models.sync_new_user(user_dict)

    # Automatically create session
    token = create_session(user_dict)

    return jsonify({
        "message": "Registration successful!",
        "token": token,
        "user": enrich_user_profile(user_dict, new_id)
    }), 201


@app.route('/api/auth/login', methods=['POST'])
def login():
    """
    Authenticates user by username or Gmail and returns session token.
    """
    data = request.get_json() or {}
    identifier = (data.get('username') or data.get('email') or '').strip().lower()
    password = data.get('password') or ''

    if not identifier or not password:
        return jsonify({"error": "Username/Gmail and password are required."}), 400

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT * FROM users WHERE LOWER(username) = ? OR (email != '' AND LOWER(email) = ?)",
        (identifier, identifier)
    )
    row = cursor.fetchone()
    conn.close()

    if not row:
        return jsonify({"error": "Invalid credentials."}), 401

    if not verify_password(password, row["password_hash"], row["salt"]):
        return jsonify({"error": "Invalid credentials."}), 401

    user_dict = models.user_row_to_dict(row)
    token = create_session(user_dict)

    return jsonify({
        "message": "Login successful!",
        "token": token,
        "user": enrich_user_profile(user_dict, user_dict["id"])
    }), 200


@app.route('/api/auth/gmail', methods=['POST'])
def gmail_auth():
    """
    Sign in or Sign up using a Gmail address (@gmail.com).
    """
    data = request.get_json() or {}
    email = (data.get('email') or '').strip().lower()
    mode = (data.get('mode') or 'login').strip().lower()
    full_name = (data.get('full_name') or '').strip()
    university = (data.get('university') or 'Chanakya University').strip()
    programme = (data.get('programme') or 'Computer Science & Engineering').strip()
    academic_year = (data.get('academic_year') or '1st Year').strip()

    if not email or not re.match(r'^[^@\s]+@gmail\.com$', email):
        return jsonify({"error": "Please enter a valid Gmail address ending with @gmail.com."}), 400

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users WHERE LOWER(email) = ?", (email,))
    row = cursor.fetchone()

    if row:
        conn.close()
        user_dict = models.user_row_to_dict(row)
        token = create_session(user_dict)
        return jsonify({
            "message": "Signed in with Gmail!",
            "token": token,
            "user": enrich_user_profile(user_dict, user_dict["id"])
        }), 200

    # No existing account found for this Gmail
    if mode == 'login' and not full_name:
        conn.close()
        return jsonify({
            "error": "No account found for this Gmail. Please enter your Full Name to sign up with Gmail.",
            "needs_signup": True
        }), 404

    # Create a new account via Gmail
    local_part = email.split('@', 1)[0]
    if not full_name:
        full_name = ' '.join(part.capitalize() for part in re.split(r'[._-]+', local_part) if part) or local_part.capitalize()

    base_username = re.sub(r'[^a-z0-9_]', '_', local_part).strip('_') or 'student'
    if len(base_username) < 3:
        base_username = f"{base_username}_cc"

    candidate_username = base_username
    suffix = 1
    while models.USER_CACHE.contains(f"user:{candidate_username}"):
        candidate_username = f"{base_username}_{suffix}"
        suffix += 1

    pwd_hash, salt = hash_password(secrets.token_hex(16))
    profile_pic = f"https://api.dicebear.com/7.x/avataaars/svg?seed={candidate_username}"

    try:
        cursor.execute("""
            INSERT INTO users (username, email, password_hash, salt, full_name, university, programme, academic_year, bio, skills, profile_picture)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (candidate_username, email, pwd_hash, salt, full_name, university, programme, academic_year, '', '[]', profile_pic))
        new_id = cursor.lastrowid
        conn.commit()
    except Exception as e:
        conn.close()
        return jsonify({"error": f"Failed to sign up with Gmail: {str(e)}"}), 500

    cursor.execute("SELECT * FROM users WHERE id = ?", (new_id,))
    new_row = cursor.fetchone()
    conn.close()

    user_dict = models.user_row_to_dict(new_row)
    models.sync_new_user(user_dict)
    token = create_session(user_dict)

    return jsonify({
        "message": "Account created and signed in with Gmail!",
        "token": token,
        "user": enrich_user_profile(user_dict, new_id)
    }), 201


@app.route('/api/auth/logout', methods=['POST'])
@require_auth
def logout():
    """Invalidates the active session token in the custom Hash Table."""
    token = get_auth_token_from_request()
    revoke_session(token)
    return jsonify({"message": "Logged out successfully."}), 200


@app.route('/api/auth/me', methods=['GET'])
@require_auth
def get_me():
    """Returns the authenticated user's profile and network status."""
    current_user = request.current_user
    u_id = current_user["id"]
    cached_user = models.USER_CACHE.get(u_id) or current_user
    return jsonify({"user": enrich_user_profile(cached_user, u_id)})


@app.route('/api/auth/demo-users', methods=['GET'])
def get_demo_users():
    """Returns available demo accounts for one-click reviewer testing."""
    users = []
    for u_id in models.NETWORK_GRAPH.get_all_vertices():
        u = models.USER_CACHE.get(u_id)
        if u:
            users.append({
                "id": u["id"],
                "username": u["username"],
                "full_name": u["full_name"],
                "programme": u["programme"],
                "university": u["university"],
                "profile_picture": u["profile_picture"]
            })
    return jsonify({"users": users})


@app.route('/api/auth/switch-user/<int:user_id>', methods=['POST'])
def switch_user(user_id: int):
    """Demo helper: Instantly logs in as another student to test multi-user network interactions."""
    u = models.USER_CACHE.get(user_id)
    if not u:
        return jsonify({"error": "User not found."}), 404

    token = create_session(u)
    return jsonify({
        "message": f"Switched to {u['full_name']}",
        "token": token,
        "user": enrich_user_profile(u, user_id)
    })


# =============================================================
# 2. USER PROFILE ENDPOINTS
# =============================================================
@app.route('/api/users/<int:user_id>', methods=['GET'])
@require_auth
def get_user_profile(user_id: int):
    """Retrieves a student profile with network context relative to current user."""
    u = models.USER_CACHE.get(user_id)
    if not u:
        return jsonify({"error": "Student not found."}), 404

    current_id = request.current_user["id"]
    return jsonify({"user": enrich_user_profile(u, current_id)})


@app.route('/api/users/profile', methods=['PUT'])
@require_auth
def update_profile():
    """
    Updates the authenticated student's profile information.
    Synchronizes persistent SQLite, in-memory Hash Table, and Trie.
    """
    current_id = request.current_user["id"]
    data = request.get_json() or {}

    full_name = (data.get('full_name') or '').strip()
    university = (data.get('university') or '').strip()
    programme = (data.get('programme') or '').strip()
    academic_year = (data.get('academic_year') or '').strip()
    bio = (data.get('bio') or '').strip()
    skills = data.get('skills', [])
    projects = data.get('projects', [])
    profile_picture = (data.get('profile_picture') or '').strip()

    if not full_name:
        return jsonify({"error": "Full name cannot be empty."}), 400

    skills_str = json.dumps(skills) if isinstance(skills, list) else str(skills)
    projects_str = json.dumps(projects) if isinstance(projects, list) else str(projects)

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        UPDATE users SET 
            full_name = ?, university = ?, programme = ?, academic_year = ?,
            bio = ?, skills = ?, projects = ?, profile_picture = ?
        WHERE id = ?
    """, (full_name, university, programme, academic_year, bio, skills_str, projects_str, profile_picture, current_id))
    conn.commit()

    cursor.execute("SELECT * FROM users WHERE id = ?", (current_id,))
    row = cursor.fetchone()
    conn.close()

    updated_dict = models.user_row_to_dict(row)
    models.sync_user_update(updated_dict)

    return jsonify({
        "message": "Profile updated successfully!",
        "user": enrich_user_profile(updated_dict, current_id)
    })


@app.route('/api/users/<int:user_id>/posts', methods=['GET'])
@require_auth
def get_user_posts(user_id: int):
    """Retrieves all posts created by a specific user from in-memory post stream."""
    posts = models.USER_POST_STREAMS.get(user_id, [])
    current_id = request.current_user["id"]

    # Annotate if liked by current user
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT post_id FROM likes WHERE user_id = ?", (current_id,))
    my_likes = {r["post_id"] for r in cursor.fetchall()}
    conn.close()

    res = []
    for p in posts:
        p_copy = dict(p)
        p_copy["liked_by_me"] = p["id"] in my_likes
        res.append(p_copy)

    return jsonify({"posts": res})


# =============================================================
# 3. CONNECTION & NETWORKING ENDPOINTS (GRAPH & BFS)
# =============================================================
@app.route('/api/connections/request', methods=['POST'])
@require_auth
def send_connection_request():
    """
    Sends a connection request to another student.
    Validations:
      - Cannot send request to oneself.
      - Cannot send duplicate requests.
      - Cannot send if already connected.
    Records action in Undo Stack.
    """
    current_id = request.current_user["id"]
    data = request.get_json() or {}
    receiver_id = data.get('receiver_id')

    if not receiver_id:
        return jsonify({"error": "receiver_id is required."}), 400
    if receiver_id == current_id:
        return jsonify({"error": "You cannot connect with yourself."}), 400
    if not models.NETWORK_GRAPH.has_vertex(receiver_id):
        return jsonify({"error": "Student does not exist."}), 404

    # Check if already connected
    if models.NETWORK_GRAPH.has_edge(current_id, receiver_id):
        return jsonify({"error": "You are already connected with this student."}), 400

    conn = get_connection()
    cursor = conn.cursor()

    # Check for existing pending request in either direction
    cursor.execute("""
        SELECT id, sender_id, receiver_id, status FROM connection_requests
        WHERE status = 'pending' AND (
            (sender_id = ? AND receiver_id = ?) OR
            (sender_id = ? AND receiver_id = ?)
        )
    """, (current_id, receiver_id, receiver_id, current_id))
    existing = cursor.fetchone()

    if existing:
        conn.close()
        if existing["sender_id"] == current_id:
            return jsonify({"error": "Connection request already sent and pending."}), 400
        else:
            return jsonify({"error": "This student already sent you a request! Please accept it instead."}), 400

    # Insert connection request
    cursor.execute("""
        INSERT INTO connection_requests (sender_id, receiver_id, status)
        VALUES (?, ?, 'pending')
    """, (current_id, receiver_id))
    req_id = cursor.lastrowid

    # Queue notification for receiver
    sender_name = request.current_user["full_name"]
    cursor.execute("""
        INSERT INTO notifications (user_id, sender_id, type, message)
        VALUES (?, ?, 'connection_request', ?)
    """, (receiver_id, current_id, f"{sender_name} sent you a connection request."))
    conn.commit()
    conn.close()

    # Push to custom Undo Stack
    models.UNDO_MANAGER.record_action(
        user_id=current_id,
        action_type="SEND_REQUEST",
        payload={"request_id": req_id, "receiver_id": receiver_id},
        description=f"Sent connection request to student #{receiver_id}"
    )

    return jsonify({"message": "Connection request sent!", "request_id": req_id}), 201


@app.route('/api/connections/accept', methods=['POST'])
@require_auth
def accept_connection_request():
    """
    Accepts an incoming connection request.
    Adds an undirected edge to the in-memory Graph and persists to SQLite.
    Pushes action to Undo Stack.
    """
    current_id = request.current_user["id"]
    data = request.get_json() or {}
    req_id = data.get('request_id')
    sender_id = data.get('sender_id')

    conn = get_connection()
    cursor = conn.cursor()

    if req_id:
        cursor.execute("SELECT * FROM connection_requests WHERE id = ? AND receiver_id = ? AND status = 'pending'", (req_id, current_id))
    elif sender_id:
        cursor.execute("SELECT * FROM connection_requests WHERE sender_id = ? AND receiver_id = ? AND status = 'pending'", (sender_id, current_id))
    else:
        conn.close()
        return jsonify({"error": "request_id or sender_id is required."}), 400

    row = cursor.fetchone()
    if not row:
        conn.close()
        return jsonify({"error": "Pending connection request not found."}), 404

    request_id = row["id"]
    other_id = row["sender_id"]

    # Mark request as accepted
    cursor.execute("UPDATE connection_requests SET status = 'accepted' WHERE id = ?", (request_id,))

    # Insert into connections table (canonical order u1 < u2)
    u1, u2 = min(current_id, other_id), max(current_id, other_id)
    cursor.execute("""
        INSERT OR IGNORE INTO connections (user1_id, user2_id) VALUES (?, ?)
    """, (u1, u2))

    # Send notification to original sender
    my_name = request.current_user["full_name"]
    cursor.execute("""
        INSERT INTO notifications (user_id, sender_id, type, message)
        VALUES (?, ?, 'connection_accepted', ?)
    """, (other_id, current_id, f"{my_name} accepted your connection request!"))

    conn.commit()
    conn.close()

    # Synchronize undirected edge in Graph adjacency list
    models.sync_add_connection(current_id, other_id)

    # Push to custom Undo Stack
    models.UNDO_MANAGER.record_action(
        user_id=current_id,
        action_type="ACCEPT_REQUEST",
        payload={"request_id": request_id, "other_id": other_id},
        description=f"Accepted connection with student #{other_id}"
    )

    return jsonify({
        "message": "Connection accepted!",
        "new_connection_count": models.NETWORK_GRAPH.get_degree(current_id)
    }), 200


@app.route('/api/connections/reject', methods=['POST'])
@require_auth
def reject_connection_request():
    """Rejects incoming connection request without creating a graph edge."""
    current_id = request.current_user["id"]
    data = request.get_json() or {}
    req_id = data.get('request_id')
    sender_id = data.get('sender_id')

    conn = get_connection()
    cursor = conn.cursor()

    if req_id:
        cursor.execute("UPDATE connection_requests SET status = 'rejected' WHERE id = ? AND receiver_id = ?", (req_id, current_id))
    elif sender_id:
        cursor.execute("UPDATE connection_requests SET status = 'rejected' WHERE sender_id = ? AND receiver_id = ? AND status = 'pending'", (sender_id, current_id))
    else:
        conn.close()
        return jsonify({"error": "request_id or sender_id is required."}), 400

    conn.commit()
    conn.close()
    return jsonify({"message": "Connection request rejected."}), 200


@app.route('/api/connections/cancel', methods=['POST'])
@require_auth
def cancel_connection_request():
    """Allows user to cancel an outgoing pending request."""
    current_id = request.current_user["id"]
    data = request.get_json() or {}
    req_id = data.get('request_id')
    receiver_id = data.get('receiver_id')

    conn = get_connection()
    cursor = conn.cursor()

    if req_id:
        cursor.execute("UPDATE connection_requests SET status = 'cancelled' WHERE id = ? AND sender_id = ?", (req_id, current_id))
    elif receiver_id:
        cursor.execute("UPDATE connection_requests SET status = 'cancelled' WHERE sender_id = ? AND receiver_id = ? AND status = 'pending'", (current_id, receiver_id))
    else:
        conn.close()
        return jsonify({"error": "request_id or receiver_id is required."}), 400

    conn.commit()
    conn.close()
    return jsonify({"message": "Connection request cancelled."}), 200


@app.route('/api/connections/<int:other_user_id>', methods=['DELETE'])
@require_auth
def remove_connection(other_user_id: int):
    """
    Removes an existing connection.
    Removes edge from in-memory Graph adjacency list and deletes from SQLite.
    Pushes action to Undo Stack.
    """
    current_id = request.current_user["id"]

    if not models.NETWORK_GRAPH.has_edge(current_id, other_user_id):
        return jsonify({"error": "Connection does not exist."}), 404

    u1, u2 = min(current_id, other_user_id), max(current_id, other_user_id)
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM connections WHERE user1_id = ? AND user2_id = ?", (u1, u2))
    conn.commit()
    conn.close()

    # Synchronize Graph
    models.sync_remove_connection(current_id, other_user_id)

    # Push to custom Undo Stack
    models.UNDO_MANAGER.record_action(
        user_id=current_id,
        action_type="REMOVE_CONNECTION",
        payload={"other_id": other_user_id},
        description=f"Removed connection with student #{other_user_id}"
    )

    return jsonify({"message": "Connection removed successfully."}), 200


@app.route('/api/connections/my-network', methods=['GET'])
@require_auth
def get_my_network():
    """
    Returns all 1st-degree accepted connections for the current user,
    with mutual connections count and academic info.
    """
    current_id = request.current_user["id"]
    neighbor_ids = models.NETWORK_GRAPH.get_neighbors(current_id)

    connections = []
    for n_id in neighbor_ids:
        u = models.USER_CACHE.get(n_id)
        if u:
            connections.append(enrich_user_profile(u, current_id))

    return jsonify({
        "total_connections": len(connections),
        "connections": connections
    })


@app.route('/api/connections/pending', methods=['GET'])
@require_auth
def get_pending_requests():
    """Returns incoming and outgoing pending connection requests."""
    current_id = request.current_user["id"]
    conn = get_connection()
    cursor = conn.cursor()

    # Received requests
    cursor.execute("""
        SELECT cr.id as request_id, cr.created_at, cr.sender_id
        FROM connection_requests cr
        WHERE cr.receiver_id = ? AND cr.status = 'pending'
        ORDER BY cr.created_at DESC
    """, (current_id,))
    received_rows = cursor.fetchall()
    received = []
    for r in received_rows:
        sender_user = models.USER_CACHE.get(r["sender_id"])
        if sender_user:
            sender_enriched = enrich_user_profile(sender_user, current_id)
            sender_enriched["request_id"] = r["request_id"]
            sender_enriched["requested_at"] = r["created_at"]
            received.append(sender_enriched)

    # Sent requests
    cursor.execute("""
        SELECT cr.id as request_id, cr.created_at, cr.receiver_id
        FROM connection_requests cr
        WHERE cr.sender_id = ? AND cr.status = 'pending'
        ORDER BY cr.created_at DESC
    """, (current_id,))
    sent_rows = cursor.fetchall()
    sent = []
    for r in sent_rows:
        receiver_user = models.USER_CACHE.get(r["receiver_id"])
        if receiver_user:
            rec_enriched = enrich_user_profile(receiver_user, current_id)
            rec_enriched["request_id"] = r["request_id"]
            rec_enriched["requested_at"] = r["created_at"]
            sent.append(rec_enriched)

    conn.close()

    return jsonify({
        "received_count": len(received),
        "received": received,
        "sent_count": len(sent),
        "sent": sent
    })


@app.route('/api/connections/path', methods=['GET'])
@require_auth
def get_connection_path():
    """
    BFS Traversal: Computes the shortest chain of connections
    between current user and target user.
    Returns reconstructed path with full user profile cards,
    distance, degree label, and step-by-step queue logs.
    """
    current_id = request.current_user["id"]
    target_id_str = request.args.get('target_id')

    if not target_id_str:
        return jsonify({"error": "target_id query parameter is required."}), 400

    try:
        target_id = int(target_id_str)
    except ValueError:
        return jsonify({"error": "Invalid target_id format."}), 400

    if not models.NETWORK_GRAPH.has_vertex(target_id):
        return jsonify({"error": "Target student not found in network."}), 404

    bfs_result = find_shortest_path(models.NETWORK_GRAPH, current_id, target_id, record_steps=True)
    res_dict = bfs_result.to_dict()

    # Hydrate path IDs with user profile cards
    hydrated_path = []
    if res_dict["path"]:
        for uid in res_dict["path"]:
            u = models.USER_CACHE.get(uid)
            if u:
                hydrated_path.append(enrich_user_profile(u, current_id))

    res_dict["path_users"] = hydrated_path
    return jsonify(res_dict)


@app.route('/api/connections/recommendations', methods=['GET'])
@require_auth
def get_recommendations():
    """
    Intelligent Recommendation Engine (People You May Know):
    Combines Jaccard Graph Similarity, Skill Matching, and Academic Affinity.
    Ranks candidates using custom MaxHeap Priority Queue.
    """
    current_id = request.current_user["id"]
    limit = int(request.args.get('limit', 8))
    recs = models.get_recommendations_for_user(current_id, limit=limit)
    return jsonify({"recommendations": recs})


# =============================================================
# 4. POSTS & HOME FEED ENDPOINTS (HEAP-BASED MERGE)
# =============================================================
@app.route('/api/posts/feed', methods=['GET'])
@require_auth
def get_home_feed():
    """
    Heap-Based Feed Merging:
    Merges sorted post streams of all accepted connections + self
    using custom MaxHeap in O(M log k) time.
    """
    current_id = request.current_user["id"]
    limit = int(request.args.get('limit', 50))

    # Get user's own ID and all 1st-degree connection IDs
    connections = list(models.NETWORK_GRAPH.get_neighbors(current_id))
    author_ids = [current_id] + connections

    # Execute k-Way Heap Merge
    merged_posts = merge_time_ordered_feeds(models.USER_POST_STREAMS, author_ids, limit=limit)

    # Attach 'liked_by_me' status efficiently
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT post_id FROM likes WHERE user_id = ?", (current_id,))
    liked_post_ids = {r["post_id"] for r in cursor.fetchall()}
    conn.close()

    result = []
    for p in merged_posts:
        p_copy = dict(p)
        p_copy["liked_by_me"] = p["id"] in liked_post_ids
        # Attach connection degree relative to current user
        author_id = p["author"]["id"]
        if author_id == current_id:
            p_copy["author_degree"] = "You"
        else:
            p_copy["author_degree"] = "1st" if models.NETWORK_GRAPH.has_edge(current_id, author_id) else "2nd+"
        result.append(p_copy)

    return jsonify({
        "total_posts": len(result),
        "posts": result,
        "dsa_stats": {
            "merge_mechanism": "Max-Heap k-Way Stream Merge",
            "active_streams_k": len(author_ids),
            "time_complexity": f"O({len(result)} log {len(author_ids)})"
        }
    })


@app.route('/api/posts', methods=['POST'])
@require_auth
def create_post():
    """
    Creates a new technical post.
    Persists to SQLite and inserts into in-memory author stream for heap merging.
    Pushes action to Undo Stack.
    """
    current_user = request.current_user
    current_id = current_user["id"]
    data = request.get_json() or {}

    content = (data.get('content') or '').strip()
    image_url = (data.get('image_url') or '').strip()
    tags = (data.get('tags') or '').strip()

    if not content:
        return jsonify({"error": "Post content cannot be empty."}), 400

    now_epoch = int(time.time())

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO posts (user_id, content, image_url, tags, timestamp_score, created_at)
        VALUES (?, ?, ?, ?, ?, datetime(?, 'unixepoch'))
    """, (current_id, content, image_url, tags, now_epoch, now_epoch))
    post_id = cursor.lastrowid
    conn.commit()

    cursor.execute("""
        SELECT p.*, u.full_name, u.username, u.profile_picture, u.university, u.programme
        FROM posts p JOIN users u ON p.user_id = u.id WHERE p.id = ?
    """, (post_id,))
    row = cursor.fetchone()
    conn.close()

    post_dict = {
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
        "likes_count": 0,
        "comments_count": 0,
        "liked_by_me": False,
        "author_degree": "You"
    }

    # Add to in-memory stream for instant heap merging
    models.sync_add_post(post_dict)

    # Push to custom Undo Stack
    models.UNDO_MANAGER.record_action(
        user_id=current_id,
        action_type="CREATE_POST",
        payload={"post_id": post_id},
        description="Published a post"
    )

    return jsonify({"message": "Post published successfully!", "post": post_dict}), 201


@app.route('/api/posts/<int:post_id>', methods=['DELETE'])
@require_auth
def delete_post(post_id: int):
    """
    Deletes user's own post.
    Removes from SQLite and author stream.
    Pushes action to Undo Stack (with backup payload for restoration).
    """
    current_id = request.current_user["id"]

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM posts WHERE id = ? AND user_id = ?", (post_id, current_id))
    post_row = cursor.fetchone()

    if not post_row:
        conn.close()
        return jsonify({"error": "Post not found or unauthorized to delete."}), 404

    # Backup post data for undo stack
    backup = dict(post_row)
    cursor.execute("DELETE FROM posts WHERE id = ?", (post_id,))
    conn.commit()
    conn.close()

    # Synchronize in-memory post stream
    models.sync_delete_post(post_id, current_id)

    # Push to custom Undo Stack
    models.UNDO_MANAGER.record_action(
        user_id=current_id,
        action_type="DELETE_POST",
        payload={"backup": backup},
        description="Deleted a post"
    )

    return jsonify({"message": "Post deleted successfully."}), 200


@app.route('/api/posts/<int:post_id>/like', methods=['POST'])
@require_auth
def toggle_like(post_id: int):
    """Toggles like status for a post. Queues notification on like."""
    current_id = request.current_user["id"]

    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM likes WHERE user_id = ? AND post_id = ?", (current_id, post_id))
    existing = cursor.fetchone()

    if existing:
        cursor.execute("DELETE FROM likes WHERE user_id = ? AND post_id = ?", (current_id, post_id))
        liked = False
    else:
        cursor.execute("INSERT INTO likes (user_id, post_id) VALUES (?, ?)", (current_id, post_id))
        liked = True

        # Send notification to post author if not self
        cursor.execute("SELECT user_id FROM posts WHERE id = ?", (post_id,))
        p_row = cursor.fetchone()
        if p_row and p_row["user_id"] != current_id:
            author_id = p_row["user_id"]
            sender_name = request.current_user["full_name"]
            cursor.execute("""
                INSERT INTO notifications (user_id, sender_id, type, message)
                VALUES (?, ?, 'like', ?)
            """, (author_id, current_id, f"{sender_name} liked your post."))

    conn.commit()

    # Get updated count
    cursor.execute("SELECT COUNT(*) as count FROM likes WHERE post_id = ?", (post_id,))
    likes_count = cursor.fetchone()["count"]
    conn.close()

    # Update in-memory stream count if present
    for stream in models.USER_POST_STREAMS.values():
        for p in stream:
            if p["id"] == post_id:
                p["likes_count"] = likes_count
                break

    # Record in Undo Stack
    models.UNDO_MANAGER.record_action(
        user_id=current_id,
        action_type="TOGGLE_LIKE",
        payload={"post_id": post_id, "was_liked": liked},
        description="Liked post" if liked else "Unliked post"
    )

    return jsonify({"liked": liked, "likes_count": likes_count})


@app.route('/api/posts/<int:post_id>/comments', methods=['GET', 'POST'])
@require_auth
def handle_comments(post_id: int):
    """GET retrieves all comments; POST adds a new comment and queues notification."""
    current_id = request.current_user["id"]
    conn = get_connection()
    cursor = conn.cursor()

    if request.method == 'POST':
        data = request.get_json() or {}
        content = (data.get('content') or '').strip()
        if not content:
            conn.close()
            return jsonify({"error": "Comment cannot be empty."}), 400

        cursor.execute("""
            INSERT INTO comments (user_id, post_id, content) VALUES (?, ?, ?)
        """, (current_id, post_id, content))
        comment_id = cursor.lastrowid

        # Notify post author if not self
        cursor.execute("SELECT user_id FROM posts WHERE id = ?", (post_id,))
        p_row = cursor.fetchone()
        if p_row and p_row["user_id"] != current_id:
            author_id = p_row["user_id"]
            sender_name = request.current_user["full_name"]
            cursor.execute("""
                INSERT INTO notifications (user_id, sender_id, type, message)
                VALUES (?, ?, 'comment', ?)
            """, (author_id, current_id, f"{sender_name} commented on your post: \"{content[:40]}...\""))

        conn.commit()

        # Update in-memory comments count
        for stream in models.USER_POST_STREAMS.values():
            for p in stream:
                if p["id"] == post_id:
                    p["comments_count"] = p.get("comments_count", 0) + 1
                    break

    # Fetch all comments for post
    cursor.execute("""
        SELECT c.*, u.full_name, u.username, u.profile_picture, u.university, u.programme
        FROM comments c
        JOIN users u ON c.user_id = u.id
        WHERE c.post_id = ?
        ORDER BY c.created_at ASC
    """, (post_id,))
    rows = cursor.fetchall()
    conn.close()

    comments = [
        {
            "id": r["id"],
            "post_id": r["post_id"],
            "content": r["content"],
            "created_at": r["created_at"],
            "author": {
                "id": r["user_id"],
                "full_name": r["full_name"],
                "username": r["username"],
                "profile_picture": r["profile_picture"] or f"https://api.dicebear.com/7.x/avataaars/svg?seed={r['username']}",
                "university": r["university"],
                "programme": r["programme"]
            }
        }
        for r in rows
    ]

    return jsonify({"comments": comments, "comments_count": len(comments)})


# =============================================================
# 5. SEARCH ENDPOINTS (TRIE + HASH TABLE)
# =============================================================
@app.route('/api/search/suggestions', methods=['GET'])
@require_auth
def get_search_suggestions():
    """
    Trie Auto-suggest: Fast prefix-based live suggestions as user types.
    Time Complexity: O(L)
    """
    query = request.args.get('q', '').strip()
    if not query:
        return jsonify({"suggestions": []})

    suggestions = models.STUDENT_TRIE.get_suggestions(query, limit=8)
    return jsonify({"suggestions": suggestions})


@app.route('/api/search', methods=['GET'])
@require_auth
def search_students():
    """
    Search System:
    Combines custom Trie prefix matching and Hash Table O(1) user retrieval.
    Computes degree of connection and relationship status for each matched student.
    """
    query = request.args.get('q', '').strip()
    current_id = request.current_user["id"]

    if not query:
        return jsonify({"results": []})

    # 1. Check exact username in Hash Table
    matched_ids = set()
    exact_user_id = models.USER_CACHE.get(f"user:{query.lower()}")
    if exact_user_id:
        matched_ids.add(exact_user_id)

    # 2. Retrieve prefix matches from Trie
    trie_matches = models.STUDENT_TRIE.search_prefix(query, limit=20)
    for uid in trie_matches:
        matched_ids.add(uid)

    # 3. Retrieve profiles and enrich with connection degree and mutuals
    results = []
    for uid in matched_ids:
        u = models.USER_CACHE.get(uid)
        if u:
            results.append(enrich_user_profile(u, current_id))

    # Sort results: Direct connections first, then closer degrees, then by mutuals
    results.sort(key=lambda x: (
        0 if x["connection_status"] == 'connected' else (1 if x["connection_degree"] > 0 else 2),
        x["connection_degree"] if x["connection_degree"] > 0 else 99,
        -x.get("mutual_count", 0)
    ))

    return jsonify({
        "query": query,
        "results_count": len(results),
        "results": results,
        "dsa_stats": {
            "search_structure": "Prefix Trie + Custom Hash Table",
            "time_complexity": f"O({len(query)}) Trie prefix traversal + O(1) Hash Table lookup"
        }
    })


# =============================================================
# 6. NOTIFICATIONS ENDPOINTS (FIFO QUEUE)
# =============================================================
@app.route('/api/notifications', methods=['GET'])
@require_auth
def get_notifications():
    """Retrieves all notifications for the authenticated student."""
    current_id = request.current_user["id"]
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT n.*, u.full_name as sender_name, u.profile_picture as sender_picture
        FROM notifications n
        LEFT JOIN users u ON n.sender_id = u.id
        WHERE n.user_id = ?
        ORDER BY n.created_at DESC
        LIMIT 40
    """, (current_id,))
    rows = cursor.fetchall()
    conn.close()

    unread_count = sum(1 for r in rows if r["is_read"] == 0)

    notifs = [
        {
            "id": r["id"],
            "type": r["type"],
            "message": r["message"],
            "is_read": bool(r["is_read"]),
            "created_at": r["created_at"],
            "sender": {
                "id": r["sender_id"],
                "name": r["sender_name"],
                "profile_picture": r["sender_picture"]
            } if r["sender_id"] else None
        }
        for r in rows
    ]

    return jsonify({
        "unread_count": unread_count,
        "notifications": notifs
    })


@app.route('/api/notifications/<int:notif_id>/read', methods=['POST'])
@require_auth
def mark_notification_read(notif_id: int):
    """Marks a single notification as read."""
    current_id = request.current_user["id"]
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?", (notif_id, current_id))
    conn.commit()
    conn.close()
    return jsonify({"message": "Marked as read."})


@app.route('/api/notifications/read-all', methods=['POST'])
@require_auth
def mark_all_notifications_read():
    """Marks all notifications as read for current user."""
    current_id = request.current_user["id"]
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE notifications SET is_read = 1 WHERE user_id = ?", (current_id,))
    conn.commit()
    conn.close()
    return jsonify({"message": "All notifications marked as read."})


# =============================================================
# 7. UNDO MANAGER ENDPOINTS (LIFO STACK)
# =============================================================
@app.route('/api/undo/status', methods=['GET'])
@require_auth
def get_undo_status():
    """Checks if the user has an action available on their custom Undo Stack."""
    current_id = request.current_user["id"]
    can_undo = models.UNDO_MANAGER.can_undo(current_id)
    last_action = models.UNDO_MANAGER.peek_action(current_id)
    return jsonify({
        "can_undo": can_undo,
        "last_action": last_action.to_dict() if last_action else None
    })


@app.route('/api/undo', methods=['POST'])
@require_auth
def perform_undo():
    """
    Pops the top action from the user's custom LIFO Stack and executes
    the inverse operation.
    """
    current_id = request.current_user["id"]
    action = models.UNDO_MANAGER.pop_action(current_id)

    if not action:
        return jsonify({"error": "No actions available to undo."}), 400

    conn = get_connection()
    cursor = conn.cursor()
    message = ""

    if action.action_type == "SEND_REQUEST":
        req_id = action.payload["request_id"]
        cursor.execute("DELETE FROM connection_requests WHERE id = ?", (req_id,))
        conn.commit()
        message = "Undid connection request."

    elif action.action_type == "ACCEPT_REQUEST":
        other_id = action.payload["other_id"]
        u1, u2 = min(current_id, other_id), max(current_id, other_id)
        cursor.execute("DELETE FROM connections WHERE user1_id = ? AND user2_id = ?", (u1, u2))
        cursor.execute("UPDATE connection_requests SET status = 'pending' WHERE id = ?", (action.payload["request_id"],))
        conn.commit()
        models.sync_remove_connection(current_id, other_id)
        message = "Undid connection acceptance."

    elif action.action_type == "REMOVE_CONNECTION":
        other_id = action.payload["other_id"]
        u1, u2 = min(current_id, other_id), max(current_id, other_id)
        cursor.execute("INSERT OR IGNORE INTO connections (user1_id, user2_id) VALUES (?, ?)", (u1, u2))
        conn.commit()
        models.sync_add_connection(current_id, other_id)
        message = "Restored connection."

    elif action.action_type == "CREATE_POST":
        post_id = action.payload["post_id"]
        cursor.execute("DELETE FROM posts WHERE id = ?", (post_id,))
        conn.commit()
        models.sync_delete_post(post_id, current_id)
        message = "Undid post publication."

    elif action.action_type == "DELETE_POST":
        b = action.payload["backup"]
        cursor.execute("""
            INSERT INTO posts (id, user_id, content, image_url, tags, timestamp_score, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (b["id"], b["user_id"], b["content"], b["image_url"], b["tags"], b["timestamp_score"], b["created_at"]))
        conn.commit()
        # Restore into stream
        cursor.execute("""
            SELECT p.*, u.full_name, u.username, u.profile_picture, u.university, u.programme,
                   0 as likes_count, 0 as comments_count
            FROM posts p JOIN users u ON p.user_id = u.id WHERE p.id = ?
        """, (b["id"],))
        restored_row = cursor.fetchone()
        restored_dict = {
            "id": restored_row["id"],
            "user_id": restored_row["user_id"],
            "content": restored_row["content"],
            "image_url": restored_row["image_url"] or "",
            "tags": [t.strip() for t in (restored_row["tags"] or "").split(",") if t.strip()],
            "timestamp_score": restored_row["timestamp_score"],
            "created_at": restored_row["created_at"],
            "author": {
                "id": restored_row["user_id"],
                "full_name": restored_row["full_name"],
                "username": restored_row["username"],
                "profile_picture": restored_row["profile_picture"],
                "university": restored_row["university"],
                "programme": restored_row["programme"]
            },
            "likes_count": 0,
            "comments_count": 0
        }
        models.sync_add_post(restored_dict)
        message = "Restored deleted post."

    elif action.action_type == "TOGGLE_LIKE":
        post_id = action.payload["post_id"]
        was_liked = action.payload["was_liked"]
        if was_liked:
            cursor.execute("DELETE FROM likes WHERE user_id = ? AND post_id = ?", (current_id, post_id))
        else:
            cursor.execute("INSERT OR IGNORE INTO likes (user_id, post_id) VALUES (?, ?)", (current_id, post_id))
        conn.commit()
        message = "Undid like action."

    conn.close()
    return jsonify({"message": message, "undone_action": action.to_dict()})


# =============================================================
# 8. LIVE DSA INSPECTOR / TELEMETRY ENDPOINT
# =============================================================
@app.route('/api/dsa/inspect', methods=['GET'])
def get_dsa_inspection_data():
    """
    Live DSA Engine Inspector:
    Exposes real-time internal representations and metrics of all custom DSA structures
    for academic presentation and verification.
    """
    # Graph metrics
    all_vertices = models.NETWORK_GRAPH.get_all_vertices()
    v_count = len(all_vertices)
    e_count = models.NETWORK_GRAPH.num_edges()
    possible_edges = (v_count * (v_count - 1)) / 2 if v_count > 1 else 1
    density = round(e_count / possible_edges, 4) if possible_edges else 0

    return jsonify({
        "graph": {
            "description": "Undirected Graph using Adjacency List: dict[user_id, set[neighbor_ids]]",
            "vertices_count": v_count,
            "edges_count": e_count,
            "density": density,
            "adjacency_list": models.NETWORK_GRAPH.to_dict()
        },
        "hash_table": {
            "description": "Custom Hash Table with Polynomial Rolling Hash, Separate Chaining & Dynamic Rehashing",
            "stats": models.USER_CACHE.get_stats(),
            "indexed_keys_sample": models.USER_CACHE.keys()[:10]
        },
        "trie": {
            "description": "Custom Prefix Tree for O(L) multi-token student search and auto-complete",
            "stats": models.STUDENT_TRIE.get_stats()
        },
        "heap": {
            "description": "Custom Max-Heap Priority Queue for k-way chronological feed merging",
            "active_streams_count": len(models.USER_POST_STREAMS),
            "total_cached_posts": sum(len(s) for s in models.USER_POST_STREAMS.values())
        },
        "stack": {
            "description": "Custom LIFO Stack powering per-user undo managers and action rollback"
        },
        "queue": {
            "description": "Custom Singly-Linked FIFO Queue powering BFS traversal and notification delivery"
        }
    })


# =============================================================
# Application Startup & Initialization
# =============================================================
with app.app_context():
    init_db()
    models.reconstruct_dsa_from_db()

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5500))
    print(f"CampusConnect Backend Server listening on http://127.0.0.1:{port}")
    app.run(host='0.0.0.0', port=port, debug=False)
