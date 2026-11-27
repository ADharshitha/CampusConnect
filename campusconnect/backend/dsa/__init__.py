"""
CampusConnect Core DSA (Data Structures & Algorithms) Module
============================================================
Exclusively provides academic-grade, custom implementations of:
  - Graph (Undirected Adjacency List)
  - Breadth-First Search (BFS) & Degree Computation
  - Trie (Prefix Tree for student search & suggestions)
  - Custom Hash Table (Separate Chaining with Dynamic Rehashing)
  - MaxHeap (Priority Queue & k-Way Feed Merging)
  - Queue (Singly-Linked FIFO Queue)
  - Stack (LIFO Stack & Undo Action Manager)
"""

from .graph import Graph
from .bfs import find_shortest_path, get_connection_degree, compute_network_degrees, BFSResult
from .trie import Trie, TrieNode
from .hash_table import CustomHashTable
from .heap import MaxHeap, merge_time_ordered_feeds, rank_recommendations
from .queue import Queue
from .stack import Stack, UndoManager, UndoAction

__all__ = [
    "Graph",
    "find_shortest_path",
    "get_connection_degree",
    "compute_network_degrees",
    "BFSResult",
    "Trie",
    "TrieNode",
    "CustomHashTable",
    "MaxHeap",
    "merge_time_ordered_feeds",
    "rank_recommendations",
    "Queue",
    "Stack",
    "UndoManager",
    "UndoAction"
]
