"""
Authentication & Security Module for CampusConnect
==================================================
Implements secure salted password hashing using Python's native `hashlib.pbkdf2_hmac`
and session token management using our custom Hash Table data structure.
"""

import hashlib
import os
import secrets
from functools import wraps
from typing import Tuple, Optional, Dict, Any
from flask import request, jsonify
from dsa.hash_table import CustomHashTable

# In-memory session store backed by our custom Hash Table: token -> user_dict
SESSION_TABLE = CustomHashTable(capacity=64)


def hash_password(password: str, salt: Optional[str] = None) -> Tuple[str, str]:
    """
    Derives a cryptographically secure password hash using PBKDF2 with SHA-256
    and 100,000 iterations.

    Args:
        password: Raw user plaintext password.
        salt: Hex string salt. If None, generates a 16-byte random salt.

    Returns:
        (hash_hex, salt_hex)
    """
    if not salt:
        salt_bytes = os.urandom(16)
        salt = salt_bytes.hex()
    else:
        salt_bytes = bytes.fromhex(salt)

    derived = hashlib.pbkdf2_hmac(
        'sha256',
        password.encode('utf-8'),
        salt_bytes,
        iterations=100000
    )
    return derived.hex(), salt


def verify_password(password: str, stored_hash: str, salt: str) -> bool:
    """Verifies a password against the stored hash and salt."""
    computed_hash, _ = hash_password(password, salt)
    return secrets.compare_digest(computed_hash, stored_hash)


def create_session(user_data: Dict[str, Any]) -> str:
    """
    Generates a secure session token and caches the user in our custom Hash Table.
    """
    token = secrets.token_hex(32)
    SESSION_TABLE.put(token, user_data)
    return token


def get_current_user_from_token(token: str) -> Optional[Dict[str, Any]]:
    """Retrieves session user from our custom Hash Table in O(1) average time."""
    if not token:
        return None
    return SESSION_TABLE.get(token)


def revoke_session(token: str) -> bool:
    """Removes the session from the custom Hash Table upon logout."""
    if not token:
        return False
    return SESSION_TABLE.remove(token)


def get_auth_token_from_request() -> Optional[str]:
    """Extracts bearer token from Authorization header or custom header."""
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header.split(" ", 1)[1].strip()
    # Check alternate X-Session-Token header
    return request.headers.get("X-Session-Token")


def require_auth(f):
    """Flask endpoint decorator to enforce authentication."""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        token = get_auth_token_from_request()
        if not token:
            return jsonify({"error": "Authentication required. Missing token."}), 401

        user = get_current_user_from_token(token)
        if not user:
            return jsonify({"error": "Invalid or expired session token."}), 401

        # Attach user to request context
        request.current_user = user
        return f(*args, **kwargs)
    return decorated_function
