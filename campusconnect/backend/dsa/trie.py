"""
Trie (Prefix Tree) Data Structure Implementation for Instant Student Search
============================================================================
Academic Context:
A Trie is an efficient tree-like data structure used for locating specific keys
from within a set. In social platforms like LinkedIn, fast prefix-based search
and autocomplete are crucial for student lookup.

In CampusConnect, this custom Trie powers:
  1. Instant auto-suggest as students type names or usernames in the global search bar.
  2. Multi-token name indexing (first name, last name, full name, username).
  3. Prefix-based candidate retrieval in O(L) time where L is prefix length.

Time Complexity:
  - Insert:        O(L) where L is the string length.
  - Search Prefix: O(L + K) where L is prefix length and K is the number of descendant matches.
  - Delete Key:    O(L)

Space Complexity:
  - O(Σ * L * N) where Σ is the alphabet size (character branch fanout) and N is total indexed names.
"""

from typing import Dict, Set, List, Optional, Any, Tuple


class TrieNode:
    """Represents an individual node in the prefix tree."""
    def __init__(self):
        # Maps single character to child TrieNode
        self.children: Dict[str, 'TrieNode'] = {}
        # True if this node represents the end of a valid word
        self.is_end_of_word: bool = False
        # Set of user IDs associated with words ending or passing through this node
        self.user_ids: Set[int] = set()
        # Exact matching words terminating at this node
        self.exact_words: Set[str] = set()


class Trie:
    """
    Academic-grade Trie implementation for student search and suggestions.
    Supports multi-token student indexing and fast subtree retrieval.
    """

    def __init__(self):
        self.root = TrieNode()
        self._total_words: int = 0

    @staticmethod
    def _normalize(text: str) -> str:
        """Sanitizes and lowercases text for uniform prefix matching."""
        if not text:
            return ""
        return "".join(c.lower() for c in text.strip() if c.isalnum() or c in (" ", "_", "-"))

    def insert(self, word: str, user_id: int) -> None:
        """
        Inserts a word and associates it with a user_id.
        Time Complexity: O(L)
        """
        clean_word = self._normalize(word)
        if not clean_word:
            return

        curr = self.root
        curr.user_ids.add(user_id)

        for char in clean_word:
            if char not in curr.children:
                curr.children[char] = TrieNode()
            curr = curr.children[char]
            curr.user_ids.add(user_id)

        if not curr.is_end_of_word:
            curr.is_end_of_word = True
            self._total_words += 1

        curr.exact_words.add(clean_word)

    def index_user(self, user_id: int, full_name: str, username: str) -> None:
        """
        Helper method to index all search aliases for a student:
          - Full name: "Rahul Sharma"
          - First name: "Rahul"
          - Last name: "Sharma"
          - Username: "rahul99"
        """
        # Index full name
        self.insert(full_name, user_id)
        # Index individual name tokens
        tokens = full_name.split()
        for token in tokens:
            self.insert(token, user_id)
        # Index username
        self.insert(username, user_id)

    def search_prefix(self, prefix: str, limit: int = 15) -> List[int]:
        """
        Traverses to the prefix node and collects all matching user IDs.
        Time Complexity: O(L + K)
        Returns:
            List of matching unique user IDs.
        """
        clean_prefix = self._normalize(prefix)
        if not clean_prefix:
            return []

        curr = self.root
        for char in clean_prefix:
            if char not in curr.children:
                return []  # Prefix does not exist in Trie
            curr = curr.children[char]

        # The node curr now holds all user IDs that match this prefix
        return list(curr.user_ids)[:limit]

    def get_suggestions(self, prefix: str, limit: int = 10) -> List[Dict[str, Any]]:
        """
        Returns structured search suggestion records for the given prefix,
        including matching words and matched user IDs.
        """
        clean_prefix = self._normalize(prefix)
        if not clean_prefix:
            return []

        curr = self.root
        for char in clean_prefix:
            if char not in curr.children:
                return []
            curr = curr.children[char]

        # Collect suggestions by traversing subtree (DFS)
        suggestions: List[str] = []

        def _dfs(node: TrieNode, current_str: str):
            if len(suggestions) >= limit:
                return
            if node.is_end_of_word:
                for word in node.exact_words:
                    if word not in suggestions:
                        suggestions.append(word)
                        if len(suggestions) >= limit:
                            return
            # Traverse sorted children for deterministic suggestions
            for c in sorted(node.children.keys()):
                _dfs(node.children[c], current_str + c)

        _dfs(curr, clean_prefix)

        return [
            {
                "query": prefix,
                "suggestion": sugg,
                "user_ids": list(curr.user_ids)[:limit]
            }
            for sugg in suggestions
        ]

    def clear(self) -> None:
        """Resets the Trie."""
        self.root = TrieNode()
        self._total_words = 0

    def total_words(self) -> int:
        return self._total_words

    def get_stats(self) -> Dict[str, Any]:
        """Telemetry method for the DSA Inspect panel."""
        node_count = 0
        queue = [self.root]
        while queue:
            curr = queue.pop(0)
            node_count += 1
            queue.extend(curr.children.values())

        return {
            "total_nodes": node_count,
            "total_indexed_words": self._total_words,
            "root_branches": list(self.root.children.keys())
        }
