"""
Graph Data Structure Implementation (Undirected Graph via Adjacency List)
=========================================================================
Academic Context:
A Graph G = (V, E) consists of a set of vertices V (students) and edges E (accepted connections).
In CampusConnect:
  - Each registered user is a vertex (node).
  - Each accepted bidirectional connection is an undirected edge.
  - An Adjacency List is used exclusively (Adjacency Matrix is strictly avoided for O(V+E) space efficiency).

Key Features:
  - Dynamic vertex and edge manipulation.
  - O(1) neighbor lookups and edge validations using set-backed adjacency lists.
  - Mutual connection extraction via set intersections: N(u) ∩ N(v).
  - Jaccard Similarity calculation for the recommendation engine:
      J(u, v) = |N(u) ∩ N(v)| / |N(u) ∪ N(v)|

Time Complexity:
  - Add Vertex:          O(1)
  - Remove Vertex:       O(deg(V))
  - Add Edge:            O(1)
  - Remove Edge:         O(1)
  - Has Edge:            O(1)
  - Get Neighbors:       O(1) reference / O(deg(V)) copy
  - Get Degree:          O(1)
  - Mutual Connections:  O(min(deg(u), deg(v)))
  - Jaccard Similarity:  O(deg(u) + deg(v))

Space Complexity:
  - O(V + E) where V is total users and E is total connections.
"""

from typing import Dict, Set, List, Tuple, Any, Optional


class Graph:
    """
    Undirected Graph represented using an Adjacency List.
    Adjacency mapping: vertex_id -> set of neighbor_ids.
    Using sets provides O(1) membership checks and O(1) edge additions/removals
    while strictly preserving adjacency list semantics.
    """

    def __init__(self):
        # Maps vertex_id -> Set[neighbor_id]
        self._adj: Dict[int, Set[int]] = {}
        self._edge_count: int = 0

    def add_vertex(self, vertex: int) -> bool:
        """
        Adds a new vertex to the graph if not already present.
        Time Complexity: O(1)
        """
        if vertex not in self._adj:
            self._adj[vertex] = set()
            return True
        return False

    def remove_vertex(self, vertex: int) -> bool:
        """
        Removes a vertex and all incident edges from the graph.
        Time Complexity: O(deg(vertex))
        """
        if vertex not in self._adj:
            return False

        # Remove this vertex from all its neighbors' adjacency lists
        neighbors = list(self._adj[vertex])
        for neighbor in neighbors:
            self._adj[neighbor].discard(vertex)
            self._edge_count -= 1

        del self._adj[vertex]
        return True

    def add_edge(self, u: int, v: int) -> bool:
        """
        Adds an undirected edge between vertices u and v.
        Ensures both vertices exist in the graph.
        Time Complexity: O(1)
        """
        if u == v:
            # No self-loops allowed in student networking
            return False

        self.add_vertex(u)
        self.add_vertex(v)

        if v in self._adj[u]:
            return False  # Edge already exists

        self._adj[u].add(v)
        self._adj[v].add(u)
        self._edge_count += 1
        return True

    def remove_edge(self, u: int, v: int) -> bool:
        """
        Removes the undirected edge between vertices u and v.
        Time Complexity: O(1)
        """
        if u not in self._adj or v not in self._adj:
            return False

        if v in self._adj[u]:
            self._adj[u].discard(v)
            self._adj[v].discard(u)
            self._edge_count -= 1
            return True

        return False

    def has_edge(self, u: int, v: int) -> bool:
        """
        Checks if an edge exists between u and v.
        Time Complexity: O(1)
        """
        if u in self._adj and v in self._adj[u]:
            return True
        return False

    def has_vertex(self, vertex: int) -> bool:
        """Checks if a vertex exists in the graph."""
        return vertex in self._adj

    def get_neighbors(self, vertex: int) -> Set[int]:
        """
        Returns a copy of the set of neighbors for the given vertex.
        Time Complexity: O(deg(vertex))
        """
        if vertex in self._adj:
            return set(self._adj[vertex])
        return set()

    def get_degree(self, vertex: int) -> int:
        """
        Returns the degree (number of connections) of the given vertex.
        Time Complexity: O(1)
        """
        if vertex in self._adj:
            return len(self._adj[vertex])
        return 0

    def get_all_vertices(self) -> List[int]:
        """Returns all vertex IDs in the graph."""
        return list(self._adj.keys())

    def get_all_edges(self) -> List[Tuple[int, int]]:
        """
        Returns all unique undirected edges as (u, v) where u < v.
        Time Complexity: O(V + E)
        """
        edges = []
        for u, neighbors in self._adj.items():
            for v in neighbors:
                if u < v:
                    edges.append((u, v))
        return edges

    def get_mutual_connections(self, u: int, v: int) -> Set[int]:
        """
        Returns the set of common neighbors between u and v: N(u) ∩ N(v).
        Time Complexity: O(min(deg(u), deg(v)))
        """
        if u not in self._adj or v not in self._adj:
            return set()
        return self._adj[u].intersection(self._adj[v])

    def jaccard_similarity(self, u: int, v: int) -> float:
        """
        Calculates Jaccard Similarity between two users:
          J(u, v) = |N(u) ∩ N(v)| / |N(u) ∪ N(v)|

        Measures neighborhood overlap.
        If both users have 0 connections, returns 0.0.
        Returns a float in [0.0, 1.0].
        Time Complexity: O(deg(u) + deg(v))
        """
        if u not in self._adj or v not in self._adj:
            return 0.0

        n_u = self._adj[u]
        n_v = self._adj[v]

        union_size = len(n_u.union(n_v))
        if union_size == 0:
            return 0.0

        intersection_size = len(n_u.intersection(n_v))
        return intersection_size / union_size

    def num_vertices(self) -> int:
        """Returns total number of vertices."""
        return len(self._adj)

    def num_edges(self) -> int:
        """Returns total number of undirected edges."""
        return self._edge_count

    def to_dict(self) -> Dict[int, List[int]]:
        """
        Serializes the adjacency list to a standard Python dictionary
        mapping user_id -> sorted list of neighbor user_ids.
        Used for DSA inspect panel and JSON serialization.
        """
        return {u: sorted(list(neighbors)) for u, neighbors in self._adj.items()}

    def clear(self) -> None:
        """Empties the graph."""
        self._adj.clear()
        self._edge_count = 0

    def __repr__(self) -> str:
        return f"Graph(V={self.num_vertices()}, E={self.num_edges()})"
