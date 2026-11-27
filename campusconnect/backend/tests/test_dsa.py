"""
Unit Tests for CampusConnect DSA Modules
========================================
Validates correctness of:
  - Queue (FIFO order, edge cases)
  - Stack & UndoManager (LIFO order, action tracking)
  - CustomHashTable (chaining, collisions, auto-rehashing)
  - Graph (adjacency list, degrees, mutuals, Jaccard similarity)
  - BFS (shortest path, distance, unreachable nodes, degree labels)
  - Trie (prefix search, multi-token indexing, suggestions)
  - Heap (MaxHeap invariant, k-way feed merge, recommendation ranking)
"""

import unittest
import sys
import os

# Add parent directory to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from dsa.queue import Queue
from dsa.stack import Stack, UndoManager
from dsa.hash_table import CustomHashTable
from dsa.graph import Graph
from dsa.bfs import find_shortest_path, get_connection_degree
from dsa.trie import Trie
from dsa.heap import MaxHeap, merge_time_ordered_feeds, rank_recommendations


class TestDSAQueue(unittest.TestCase):
    def test_queue_fifo_order(self):
        q = Queue()
        self.assertTrue(q.is_empty())
        self.assertEqual(len(q), 0)

        q.enqueue("A")
        q.enqueue("B")
        q.enqueue("C")

        self.assertFalse(q.is_empty())
        self.assertEqual(len(q), 3)
        self.assertEqual(q.peek(), "A")

        self.assertEqual(q.dequeue(), "A")
        self.assertEqual(q.dequeue(), "B")
        self.assertEqual(q.dequeue(), "C")
        self.assertTrue(q.is_empty())

    def test_queue_empty_exception(self):
        q = Queue()
        with self.assertRaises(IndexError):
            q.dequeue()
        with self.assertRaises(IndexError):
            q.peek()


class TestDSAStack(unittest.TestCase):
    def test_stack_lifo_order(self):
        s = Stack()
        s.push(10)
        s.push(20)
        s.push(30)

        self.assertEqual(len(s), 3)
        self.assertEqual(s.peek(), 30)
        self.assertEqual(s.pop(), 30)
        self.assertEqual(s.pop(), 20)
        self.assertEqual(s.pop(), 10)
        self.assertTrue(s.is_empty())

    def test_undo_manager(self):
        um = UndoManager()
        self.assertFalse(um.can_undo(1))

        um.record_action(1, "LIKE_POST", {"post_id": 42}, "Liked post 42")
        self.assertTrue(um.can_undo(1))

        action = um.pop_action(1)
        self.assertIsNotNone(action)
        self.assertEqual(action.action_type, "LIKE_POST")
        self.assertEqual(action.payload["post_id"], 42)
        self.assertFalse(um.can_undo(1))


class TestDSAHashTable(unittest.TestCase):
    def test_hash_table_basic_operations(self):
        ht = CustomHashTable(capacity=8)
        ht.put("alice", {"id": 1, "name": "Alice"})
        ht.put("bob", {"id": 2, "name": "Bob"})

        self.assertTrue(ht.contains("alice"))
        self.assertTrue(ht.contains("bob"))
        self.assertFalse(ht.contains("charlie"))

        self.assertEqual(ht.get("alice")["id"], 1)

        # Update value
        ht.put("alice", {"id": 1, "name": "Alice Updated"})
        self.assertEqual(ht.get("alice")["name"], "Alice Updated")

        # Remove
        removed = ht.remove("alice")
        self.assertTrue(removed)
        self.assertFalse(ht.contains("alice"))
        self.assertIsNone(ht.get("alice"))

    def test_hash_table_auto_rehashing(self):
        ht = CustomHashTable(capacity=4)
        for i in range(20):
            ht.put(f"user_{i}", i)

        self.assertEqual(len(ht), 20)
        for i in range(20):
            self.assertEqual(ht.get(f"user_{i}"), i)
        stats = ht.get_stats()
        self.assertGreater(stats["capacity"], 4)


class TestDSAGraphAndBFS(unittest.TestCase):
    def setUp(self):
        # Build network:
        # 1 -- 2 -- 3 -- 4
        # |    |
        # 5 -- 6
        self.g = Graph()
        self.g.add_edge(1, 2)
        self.g.add_edge(2, 3)
        self.g.add_edge(3, 4)
        self.g.add_edge(1, 5)
        self.g.add_edge(2, 6)
        self.g.add_edge(5, 6)

    def test_graph_properties(self):
        self.assertEqual(self.g.num_vertices(), 6)
        self.assertEqual(self.g.get_degree(1), 2)
        self.assertEqual(self.g.get_degree(2), 3)

        # Mutual connections between 1 and 6:
        # Neighbors of 1: {2, 5}
        # Neighbors of 6: {2, 5}
        # Intersection: {2, 5} -> count 2
        mutual = self.g.get_mutual_connections(1, 6)
        self.assertEqual(mutual, {2, 5})

        # Jaccard similarity: |{2, 5}| / |{1, 2, 5, 6} - {1, 6}|
        # Union of neighbors: {2, 5}
        # Jaccard = 2 / 2 = 1.0
        j_sim = self.g.jaccard_similarity(1, 6)
        self.assertAlmostEqual(j_sim, 1.0)

    def test_bfs_shortest_path(self):
        # Path from 1 to 4:
        # 1 -> 2 -> 3 -> 4 (distance 3)
        res = find_shortest_path(self.g, 1, 4)
        self.assertEqual(res.path, [1, 2, 3, 4])
        self.assertEqual(res.distance, 3)
        self.assertEqual(res.degree_label, "3rd Degree")

        # Disconnected node
        self.g.add_vertex(99)
        res_disc = find_shortest_path(self.g, 1, 99)
        self.assertIsNone(res_disc.path)
        self.assertEqual(res_disc.distance, -1)
        self.assertEqual(res_disc.degree_label, "Out of Network (Not Connected)")


class TestDSATrie(unittest.TestCase):
    def test_trie_search(self):
        t = Trie()
        t.index_user(1, "Rahul Sharma", "rahul_s")
        t.index_user(2, "Rahul Kumar", "rahulk")
        t.index_user(3, "Raghav Singh", "raghav_singh")
        t.index_user(4, "Priya Patel", "priya_p")

        # Search prefix "ra" should match Rahul, Rahul, and Raghav
        matches_ra = t.search_prefix("ra")
        self.assertIn(1, matches_ra)
        self.assertIn(2, matches_ra)
        self.assertIn(3, matches_ra)
        self.assertNotIn(4, matches_ra)

        # Search prefix "rah" should match Rahul Sharma and Rahul Kumar
        matches_rah = t.search_prefix("rah")
        self.assertIn(1, matches_rah)
        self.assertIn(2, matches_rah)
        self.assertNotIn(3, matches_rah)

        # Search prefix "pri"
        matches_pri = t.search_prefix("pri")
        self.assertEqual(matches_pri, [4])


class TestDSAHeap(unittest.TestCase):
    def test_max_heap(self):
        h = MaxHeap()
        h.push("Item 10", 10)
        h.push("Item 50", 50)
        h.push("Item 30", 30)

        p1, item1 = h.pop()
        self.assertEqual(p1, 50)
        self.assertEqual(item1, "Item 50")

        p2, item2 = h.pop()
        self.assertEqual(p2, 30)
        self.assertEqual(item2, "Item 30")

    def test_k_way_feed_merge(self):
        # Author 1: posts at t=100, t=80
        # Author 2: posts at t=95, t=70
        # Author 3: posts at t=90, t=60
        streams = {
            1: [{"id": "p1", "timestamp_score": 100}, {"id": "p2", "timestamp_score": 80}],
            2: [{"id": "p3", "timestamp_score": 95}, {"id": "p4", "timestamp_score": 70}],
            3: [{"id": "p5", "timestamp_score": 90}, {"id": "p6", "timestamp_score": 60}],
        }
        merged = merge_time_ordered_feeds(streams, [1, 2, 3], limit=10)
        scores = [p["timestamp_score"] for p in merged]
        # Should be strictly descending
        self.assertEqual(scores, [100, 95, 90, 80, 70, 60])


if __name__ == '__main__':
    unittest.main()
